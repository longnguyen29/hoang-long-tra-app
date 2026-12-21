// The four signature teas shown as block cards on the home page.
// Copy only restates what the catalogue name and existing site copy already say
// (flavour cue in the name, tea type, listed pack sizes) — no tasting claims.
// Photos are the catalogue product photos (catalog_products.photo_url / photo_position).
const PHOTOS = "https://wwhrnbgvlfccriudvhqy.supabase.co/storage/v1/object/public/images/products/";

export const SIGNATURE_TEAS = [
  {
    id: "hong-tra-shan-khoi",
    no: "01",
    name: "Hồng Trà Shan Khói",
    type: "Hồng trà",
    note: "Hương khói · Trà sữa đậm vị",
    packs: "200g · 500g · 20kg",
    photo: PHOTOS + "1785942941265-vyskap.jpeg",
    position: "52% 53%",
    accent: "oklch(78% 0.02 70)",
  },
  {
    id: "hong-tra-shan-mat",
    no: "02",
    name: "Hồng Trà Shan Mật",
    type: "Hồng trà",
    note: "Hương mật · Trà sữa, trà lạnh",
    photo: PHOTOS + "1785943187459-1t3t2d.jpeg",
    position: "55% 70%",
    accent: "oklch(80% 0.13 75)",
  },
  {
    id: "luc-tra-shan-moc",
    no: "03",
    name: "Lục Trà Shan Mộc",
    type: "Lục trà",
    note: "Nền trà Shan Tuyết mộc",
    photo: PHOTOS + "1785943270156-xhrfra.jpeg",
    position: "50% 50%",
    accent: "oklch(82% 0.12 125)",
  },
  {
    id: "luc-tra-ngoc-lan",
    no: "04",
    name: "Lục Trà Hoa Ngọc Lan",
    type: "Trà ướp hương",
    note: "Ướp hương hoa ngọc lan",
    photo: PHOTOS + "1785943357725-mdkoxi.jpeg",
    position: "51% 57%",
    accent: "oklch(93% 0.05 90)",
  },
];
