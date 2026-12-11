import { retailPublicClient } from "@/lib/retail-catalog-server";
import { RETAIL_PRODUCT_FIELDS, RETAIL_VARIANT_FIELDS } from "@/lib/retail-catalog";

// Public shop catalogue served from our own domain and cached at Vercel's edge.
// Visitors' browsers no longer need to reach *.supabase.co (ad blockers, office
// firewalls and ISP DNS blocks break that), and repeat visits skip the database.
// Prices and stock are re-checked server-side when an order is placed.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE = "public, max-age=0, s-maxage=60, stale-while-revalidate=600";

export async function GET() {
  try {
    const db = retailPublicClient();
    const [products, variants, vendors, curated] = await Promise.all([
      db.from("catalog_products").select(RETAIL_PRODUCT_FIELDS).eq("available", true).order("id"),
      db.from("catalog_variants").select(RETAIL_VARIANT_FIELDS),
      db.rpc("list_public_vendors"),
      db.rpc("list_public_curated_teas"),
    ]);
    if (products.error || variants.error) throw new Error("catalog_unavailable");
    return Response.json({
      ok: true,
      products: products.data || [],
      variants: variants.data || [],
      vendors: vendors.error ? null : vendors.data || [],
      curated: curated.error ? null : curated.data || [],
    }, { headers: { "Cache-Control": CACHE, "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=600", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return Response.json({ ok: false, error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
