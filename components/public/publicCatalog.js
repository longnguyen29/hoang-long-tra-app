'use client';

import { createClient } from '@/lib/supabase/client';
import { RETAIL_PRODUCT_FIELDS, RETAIL_VARIANT_FIELDS } from '@/lib/retail-catalog';

// One shared request per page view for the shop catalogue and curated teas.
// First choice: our own cached endpoint. Fallback: the old direct Supabase reads,
// so the shop still works if the endpoint itself has a problem.
let pending = null;

async function viaApi() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('/api/public-catalog', { signal: controller.signal });
    const data = await response.json();
    if (!response.ok || data?.ok !== true || !Array.isArray(data.products) || !Array.isArray(data.variants)) throw new Error('catalog_unavailable');
    return data;
  } finally { clearTimeout(timer); }
}

async function viaSupabase() {
  const db = createClient();
  const [products, variants, vendors, curated] = await Promise.all([
    db.from('catalog_products').select(RETAIL_PRODUCT_FIELDS).eq('available', true).order('id'),
    db.from('catalog_variants').select(RETAIL_VARIANT_FIELDS),
    db.rpc('list_public_vendors'),
    db.rpc('list_public_curated_teas'),
  ]);
  if (products.error || variants.error) throw new Error('catalog_unavailable');
  return { ok: true, products: products.data || [], variants: variants.data || [],
    vendors: vendors.error ? null : vendors.data || [], curated: curated.error ? null : curated.data || [] };
}

export function loadPublicCatalog() {
  if (!pending) {
    pending = viaApi().catch(() => viaSupabase()).catch(error => { pending = null; throw error; });
    // Let a later visit to the shop pick up fresh prices and stock.
    pending.then(() => setTimeout(() => { pending = null; }, 60000), () => {});
  }
  return pending;
}
