import { addCalendarMonths, calendarMonthEnd, daysUntilDate } from './dashboard-calendar.js';

// Sổ công ty — what the company must hold, what must be closed each month, and
// the order for setting up a new company. Lists are working checklists written
// 01/2027, not legal advice; each rule-based line names its basis.

export const PAPER_GROUPS = {
  legal: 'Pháp nhân', tax: 'Thuế & hóa đơn', food: 'An toàn thực phẩm & sản phẩm',
  brand: 'Thương hiệu', people: 'Lao động', contract: 'Hợp đồng nền', other: 'Khác',
};
export const PAPER_STATUS = { unknown: 'Chưa kiểm', missing: 'Chưa có', doing: 'Đang làm', have: 'Đã có', na: 'Không cần' };

export const PAPER_TEMPLATES = [
  ['business-registration', 'legal', 'Giấy chứng nhận đăng ký doanh nghiệp', 'Bản mới nhất của từng công ty. Kiểm tra địa chỉ, người đại diện và ngành nghề còn đúng.'],
  ['charter', 'legal', 'Điều lệ công ty', 'Bản đã ký. Cần khi mở tài khoản, gọi vốn, thêm cổ đông.'],
  ['shareholder-register', 'legal', 'Sổ đăng ký cổ đông / thành viên', 'Ai giữ bao nhiêu, góp khi nào, chứng từ góp vốn kèm theo.'],
  ['premises', 'legal', 'Giấy tờ nhà xưởng & cửa hàng', 'Hợp đồng thuê hoặc giấy quyền sử dụng của xưởng và cửa hàng.'],
  ['digital-signature', 'tax', 'Chữ ký số', 'Hết hạn là không nộp được tờ khai. Ghi ngày hết hạn.'],
  ['e-invoice', 'tax', 'Đăng ký hóa đơn điện tử', 'Thông báo chấp nhận của cơ quan thuế và hợp đồng nhà cung cấp.'],
  ['tax-method', 'tax', 'Kỳ khai thuế GTGT (tháng hay quý)', 'Hỏi kế toán đang khai theo tháng hay quý, rồi bật đúng hạn ở Tổng quan.'],
  ['food-facility', 'food', 'Giấy chứng nhận cơ sở đủ điều kiện ATTP — xưởng', 'Hiện theo Nghị định 15/2018. Nếu thuộc diện miễn, lưu giấy tờ chứng minh.'],
  ['product-declaration', 'food', 'Bản tự công bố sản phẩm', 'Theo từng sản phẩm đóng gói sẵn. Nghị định 15/2018 đang được áp dụng; luật ATTP mới dự kiến trình 5/2027.'],
  ['lab-results', 'food', 'Phiếu kiểm nghiệm', 'Phiếu còn hạn cho từng sản phẩm đã công bố. Ghi hạn để kiểm lại.'],
  ['label-check', 'food', 'Nhãn sản phẩm đúng pháp nhân', 'Tên công ty sản xuất, công ty chịu trách nhiệm và địa chỉ phải khớp giấy đăng ký.'],
  ['food-health-training', 'food', 'Sức khỏe & kiến thức ATTP của người làm trực tiếp', 'Danh sách người làm trà, đóng gói và ngày kiểm tra gần nhất.'],
  ['trademark', 'brand', 'Đăng ký nhãn hiệu Hoàng Long / House of Hoang Long', 'Số đơn hoặc văn bằng và người đứng tên. Văn bằng có hạn 10 năm.'],
  ['barcode', 'brand', 'Mã số mã vạch GS1', 'Nếu bán vào siêu thị hoặc sàn có yêu cầu. Có phí duy trì.'],
  ['domain', 'brand', 'Tên miền & tài khoản quan trọng', 'Ai đứng tên hoanglongtra.com, trang Facebook và tài khoản app.'],
  ['labour-contracts', 'people', 'Hợp đồng lao động', 'Mỗi người làm thường xuyên một bản đã ký.'],
  ['insurance-file', 'people', 'Hồ sơ tham gia BHXH', 'Mã đơn vị và danh sách người đang tham gia.'],
  ['production-contract', 'contract', 'Hợp đồng giữa công ty sản xuất & công ty bán hàng', 'Giá, chất lượng, hóa đơn, ai chịu trách nhiệm sản phẩm.'],
  ['partner-contracts', 'contract', 'Hợp đồng đối tác & phân phối đã ký', 'Bản ký của từng đối tác đang chạy, có phụ lục hoa hồng.'],
].map(([seed_key, grp, title, hint]) => ({ seed_key, grp, title, hint }));

export const MONTH_CHECKS = [
  { key: 'expenses', title: 'Phân loại hết khoản chi', href: '/admin/operations/expenses', auto: 'expenses' },
  { key: 'receivables', title: 'Xem công nợ quá hạn', href: '/admin/operations?tab=finance&dues=overdue', auto: 'receivables' },
  { key: 'bank', title: 'Đối chiếu sao kê ngân hàng với đơn đã thu', href: '/admin/operations?tab=finance' },
  { key: 'invoices', title: 'Đủ hóa đơn bán ra và mua vào', href: '/admin/orders' },
  { key: 'payroll', title: 'Trả lương và bảo hiểm', href: '/admin/operations/expenses' },
  { key: 'books', title: 'Xuất sổ kế toán', href: '/admin/operations/accounting' },
  { key: 'accountant', title: 'Gửi sổ và chứng từ cho kế toán', href: '/admin/operations/accounting' },
];

export const SETUP_STEPS = [
  ['decide', 'path', 'Chốt: dùng lại công ty cũ hay lập mới', 'Trước khi chốt, nhờ kế toán tra công ty cũ còn nợ tờ khai, nợ thuế hoặc hóa đơn treo không.'],
  ['decide', 'owners', 'Chốt cổ đông và tỷ lệ', 'Công ty cổ phần cần ít nhất 3 cổ đông. Ai giữ từ 25% trở lên phải kê khai là chủ sở hữu hưởng lợi.'],
  ['decide', 'capital', 'Chốt vốn điều lệ và phần góp thật của từng người', 'Phải góp đủ trong 90 ngày. Lời hứa mang đơn hàng về không phải là vốn góp; nên ghi bằng hợp đồng hoa hồng hoặc điều kiện nhận cổ phần sau.'],
  ['decide', 'agreement', 'Ký thỏa thuận cổ đông', 'Ai quyết gì, khi nào được nhận cổ phần, rút ra thì mua lại giá nào. Nên có luật sư đọc.'],
  ['decide', 'lines', 'Chốt tên, trụ sở và ngành nghề', 'Đánh dấu riêng ngành có điều kiện (ví dụ lữ hành, sản phẩm sức khỏe): đăng ký được chưa có nghĩa là được làm ngay.'],
  ['register', 'dossier', 'Ký bộ hồ sơ', 'Giấy đề nghị, điều lệ, danh sách cổ đông sáng lập, thông tin chủ sở hữu hưởng lợi, giấy tờ cá nhân.'],
  ['register', 'submit', 'Nộp hồ sơ và nhận giấy chứng nhận', 'Nộp trên Cổng thông tin quốc gia về đăng ký doanh nghiệp; thường 3 ngày làm việc khi hồ sơ hợp lệ.'],
  ['open', 'bank', 'Mở tài khoản công ty', 'Từ ngày này, tiền công ty và tiền nhà đi hai đường riêng.'],
  ['open', 'signature', 'Mua chữ ký số, đăng ký thuế điện tử', 'Lưu ngày hết hạn vào mục Giấy tờ.'],
  ['open', 'invoice', 'Đăng ký hóa đơn điện tử', 'Xong trước khi bán đơn đầu tiên.'],
  ['open', 'accountant', 'Giao kế toán, chốt kỳ khai thuế', 'Chọn tháng hay quý rồi bật nhắc hạn. Lệ phí môn bài đã bỏ từ 01/01/2026.'],
  ['sell', 'contribute', 'Góp đủ vốn qua tài khoản công ty', 'Hạn 90 ngày từ ngày cấp giấy chứng nhận. Lưu chứng từ và ghi sổ cổ đông.'],
  ['sell', 'food', 'Hoàn tất giấy tờ an toàn thực phẩm', 'Cơ sở, kiểm nghiệm và tự công bố cho từng sản phẩm đóng gói.'],
  ['sell', 'production', 'Ký hợp đồng với công ty sản xuất', 'Rồi đổi nhãn theo pháp nhân mới.'],
  ['sell', 'transfer', 'Chuyển nhãn hiệu, tên miền và hợp đồng đối tác', 'Việc nào đang đứng tên cá nhân hoặc công ty cũ thì chuyển bằng văn bản.'],
  ['sell', 'app', 'Cập nhật pháp nhân trong app', 'Bên bán, mã số thuế và tài khoản nhận tiền trên hợp đồng, hóa đơn, mã QR.'],
].map(([phase, key, title, hint]) => ({ phase, key, title, hint }));
export const SETUP_PHASES = { decide: '1. Quyết định', register: '2. Đăng ký', open: '3. Mở cửa', sell: '4. Đủ điều kiện bán' };

const nextMonthEnd = (today, months) => {
  for (let i = 0; i < 24; i += 1) {
    const end = calendarMonthEnd(addCalendarMonths(`${today.slice(0, 7)}-01`, i));
    if (months.includes(Number(end.slice(5, 7))) && end >= today) return end;
  }
  return null;
};

// Statutory patterns offered for confirmation; nothing is armed until a manager taps.
// Basis: NĐ 252/2026 Điều 10 (thuế); Luật BHXH 2024 Điều 34 (bảo hiểm).
export function deadlineOptions(category, today) {
  if (category === 'tax') {
    const day = `${today.slice(0, 7)}-20`;
    return [
      { id: 'quarter', label: 'Khai theo quý', first_due_on: nextMonthEnd(today, [1, 4, 7, 10]), repeat_months: 3, due_rule: 'month_end' },
      { id: 'month', label: 'Khai theo tháng', first_due_on: day >= today ? day : addCalendarMonths(day, 1), repeat_months: 1, due_rule: 'day_of_month' },
    ];
  }
  if (category === 'annual') return [{ id: 'year', label: 'Hằng năm', first_due_on: nextMonthEnd(today, [3]), repeat_months: 12, due_rule: 'month_end' }];
  if (category === 'insurance') return [{ id: 'month', label: 'Hằng tháng', first_due_on: nextMonthEnd(today, [1,2,3,4,5,6,7,8,9,10,11,12]), repeat_months: 1, due_rule: 'month_end' }];
  return [];
}

export function previousMonth(today) {
  return addCalendarMonths(`${today.slice(0, 7)}-01`, -1).slice(0, 7);
}

export function mergePapers(rows = []) {
  const bySeed = new Map(rows.filter(row => row.seed_key).map(row => [row.seed_key, row]));
  return [
    ...PAPER_TEMPLATES.map(template => ({ status: 'unknown', files: [], lead_days: 60, ...template, ...(bySeed.get(template.seed_key) || {}), hint: template.hint })),
    ...rows.filter(row => !row.seed_key || !PAPER_TEMPLATES.some(item => item.seed_key === row.seed_key)),
  ];
}

export function paperState(paper, today) {
  if (paper.status !== 'have' || !paper.expires_on) return paper.status;
  const left = daysUntilDate(paper.expires_on, today);
  return left < 0 ? 'expired' : left <= Number(paper.lead_days ?? 60) ? 'expiring' : 'have';
}

export function monthClose({ month, checks = [], expenses = [], overdue = 0 }) {
  const saved = new Map(checks.filter(row => row.scope === `month:${month}`).map(row => [row.key, row]));
  const unsorted = expenses.filter(row => row.status === 'unsorted' && String(row.incurred_on).startsWith(month)).length;
  const items = MONTH_CHECKS.map(item => {
    const pending = item.auto === 'expenses' ? unsorted : item.auto === 'receivables' ? overdue : 0;
    const ticked = ['done', 'na'].includes(saved.get(item.key)?.status);
    // An unsorted expense is a fact: it cannot be ticked away.
    const done = item.auto === 'expenses' ? pending === 0 : ticked || (item.auto === 'receivables' && pending === 0);
    const detail = item.auto === 'expenses' && pending ? `${pending} khoản chưa phân loại`
      : item.auto === 'receivables' && pending ? `${pending} khoản quá hạn` : '';
    return { ...item, done, detail, locked: item.auto === 'expenses' || (item.auto === 'receivables' && pending === 0) };
  });
  return { month, items, done: items.filter(item => item.done).length, total: items.length };
}

export function setupProgress(checks = []) {
  const saved = new Map(checks.filter(row => row.scope === 'setup').map(row => [row.key, row]));
  const steps = SETUP_STEPS.map(step => ({ ...step, status: saved.get(step.key)?.status || 'todo', note: saved.get(step.key)?.note || '' }));
  return {
    steps, started: steps.some(step => step.status !== 'todo'),
    done: steps.filter(step => ['done', 'na'].includes(step.status)).length,
    next: steps.find(step => !['done', 'na'].includes(step.status)) || null,
  };
}

const shortDate = key => `${Number(key.slice(8, 10))}/${Number(key.slice(5, 7))}/${key.slice(0, 4)}`;

/** One verdict for the owner. `calm` is only ever claimed when nothing is due
 *  AND the deadlines and papers have actually been checked. */
export function buildCompanyDesk({ papers = [], checks = [], obligations = [], plans = [], expenses = [], overdue = 0, today }) {
  const merged = mergePapers(papers);
  const month = monthClose({ month: previousMonth(today), checks, expenses, overdue });
  const setup = setupProgress(checks);
  const now = [];
  const soon = [];

  for (const plan of plans.filter(row => row.kind === 'obligation' && row.status === 'pending' && row.event_on)) {
    const left = daysUntilDate(plan.event_on, today);
    if (left > 45) continue;
    (left <= 14 ? now : soon).push({
      id: `plan-${plan.id}`, planId: plan.id, title: plan.title, on: plan.event_on,
      detail: left < 0 ? `Quá hạn ${-left} ngày` : left === 0 ? 'Hạn hôm nay' : `Hạn ${shortDate(plan.event_on)} · còn ${left} ngày`,
    });
  }
  for (const paper of merged) {
    const state = paperState(paper, today);
    const key = paper.id || paper.seed_key;
    if (state === 'expired' || state === 'expiring') {
      (state === 'expired' ? now : soon).push({ id: `paper-${key}`, paperKey: key, title: paper.title, on: paper.expires_on,
        detail: `${state === 'expired' ? 'Đã hết hạn' : 'Hết hạn'} ${shortDate(paper.expires_on)}` });
    } else if (paper.next_on && !['have', 'na'].includes(paper.status) && daysUntilDate(paper.next_on, today) <= 7) {
      (paper.next_on <= today ? now : soon).push({ id: `paper-${key}`, paperKey: key, title: paper.title, on: paper.next_on,
        detail: paper.next_action || `Làm tiếp ngày ${shortDate(paper.next_on)}` });
    }
  }
  const unarmed = obligations.filter(row => row.active && deadlineOptions(row.category, today).length && (!row.deadline_confirmed || !row.first_due_on));
  if (month.done < month.total) {
    (Number(today.slice(8, 10)) > 10 ? now : soon).push({ id: 'month', tab: 'month', on: `${today.slice(0, 7)}-10`,
      title: `Khóa sổ tháng ${Number(month.month.slice(5))}`, detail: `Xong ${month.done}/${month.total} việc · nên xong trước ngày 10` });
  }
  const byDate = (a, b) => String(a.on).localeCompare(String(b.on));
  now.sort(byDate); soon.sort(byDate);

  const unknown = merged.filter(paper => paper.status === 'unknown').length;
  const missing = merged.filter(paper => paper.status === 'missing' || paper.status === 'doing').length;
  const verdict = now.length ? 'act' : unarmed.length || unknown ? 'unsure' : 'calm';
  return { verdict, now, soon, unarmed, unknown, missing, papers: merged, month, setup };
}

export function deskHeadline(desk) {
  if (desk.verdict === 'act') return `${desk.now.length} việc cần làm ngay`;
  if (desk.verdict === 'unsure') return 'Chưa đủ thông tin để yên tâm';
  return 'Giấy tờ công ty đang ổn';
}
