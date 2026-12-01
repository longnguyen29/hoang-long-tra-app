import { normalizeContact } from './trade-pipeline.js';

export const CUSTOMER_CATEGORIES = [
  { id: 'milk_tea_shop', label: 'Quán trà sữa', hint: 'Khoảng 5 kg/tháng' },
  { id: 'chain', label: 'Chuỗi cửa hàng', hint: 'Khoảng 20–50 kg/tháng' },
  { id: 'distributor', label: 'Nhà phân phối', hint: 'Khoảng 200–500 kg/tháng' },
  { id: 'partner', label: 'Đối tác lớn', hint: 'Khoảng 1 tấn/tháng' },
  { id: 'other', label: 'Khác', hint: '' },
];

// Resolve ownership once for the directory, customer detail, and morning queue.
export function customerOrderIndex(opportunities, orders, quotes, partners, links = []) {
  const contacts = new Map();
  for (const customer of opportunities) {
    const key = normalizeContact(customer.contact || '');
    if (key) contacts.set(key, contacts.has(key) ? null : customer.id);
  }
  const quoteOwners = new Map(quotes.map(row => [row.id, row.opportunity_id]));
  const partnerOwners = new Map(partners.map(row => [row.id, row.opportunity_id]));
  const overrides = new Map(links.map(row => [row.order_id, row.opportunity_id]));
  const byCustomer = new Map(opportunities.map(row => [row.id, []]));
  const activeOrders = orders.filter(order => !order.deleted_at && !['cancelled','canceled','deleted'].includes(order.status));
  const byId = new Map(activeOrders.map(order => [order.id, order]));
  const owners = new Map();
  function resolveOwner(order) {
    const chain = [];
    let owner;
    while (order) {
      if (owners.has(order)) { owner = owners.get(order); break; }
      owners.set(order, null); // A circular source chain stays unresolved.
      chain.push(order);
      if (overrides.has(order.id)) { owner = overrides.get(order.id); break; }
      if (order.quote_id || order.partner_account_id) {
        const quote = quoteOwners.get(order.quote_id);
        const partner = partnerOwners.get(order.partner_account_id);
        if (!quote || !partner || quote === partner) owner = quote || partner;
        break;
      }
      const contact = normalizeContact(order.contact || '');
      const source = order.reorder_of_order_id && byId.get(order.reorder_of_order_id);
      if (!source || !contact || contact !== normalizeContact(source.contact || '')) {
        owner = contacts.get(contact);
        break;
      }
      order = source;
    }
    for (const item of chain) owners.set(item, owner);
    return owner;
  }
  for (const order of activeOrders) byCustomer.get(resolveOwner(order))?.push(order);
  return { byCustomer, contacts };
}

export function customerOrderSummary(opportunity, opportunities, orders, quotes, partners, links = []) {
  const index = customerOrderIndex(opportunities, orders, quotes, partners, links);
  return summarizeCustomerOrders(index.byCustomer.get(opportunity.id) || []);
}

export function summarizeCustomerOrders(matches) {
  const dated = matches.map(o => Date.parse(o.ts)).filter(Number.isFinite).sort((a,b) => b-a);
  const amounts = matches.map(o => o.estimated_total).filter(v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)));
  return { orderIds: matches.map(o => o.id), count: matches.length, lastOrder: dated.length ? new Date(dated[0]).toISOString() : null,
    total: amounts.length === matches.length && matches.length ? amounts.reduce((sum, v) => sum + Number(v), 0) : null };
}

// A ranking hint only: a person must explicitly choose the record to link.
export function customerMatchRank(group, opportunity) {
  const contact = normalizeContact(group.contact || '');
  if (contact && contact === normalizeContact(opportunity.contact || '')) return 2;
  const words = text => new Set(String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length >= 3 && !['quan','shop','cafe','tea','tra','cong','ty','cua','hang'].includes(x)));
  const a = words(group.name), b = words(opportunity.business_name);
  const shared = [...a].filter(word => b.has(word));
  return shared.length >= 2 || (shared.length === 1 && a.size === 1 && b.size === 1) ? 1 : 0;
}
