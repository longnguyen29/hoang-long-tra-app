// Province-level names follow Resolution 202/2025/QH15. Names (not unit
// classifications) remain stable when a province is promoted to a city.
// Old administrative addresses are accepted in the manual path, never silently
// converted to a guessed ward. No external address service receives buyer data.
export const VIETNAM_PROVINCES = Object.freeze([
  "An Giang", "Bắc Ninh", "Cà Mau", "Cần Thơ", "Cao Bằng", "Đà Nẵng",
  "Đắk Lắk", "Điện Biên", "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Nội",
  "Hà Tĩnh", "Hải Phòng", "Hồ Chí Minh", "Huế", "Hưng Yên", "Khánh Hòa",
  "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
  "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
  "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Vĩnh Long",
]);

export function formatRetailAddress({ street, ward, province, legacy } = {}) {
  const clean = value => typeof value === "string" ? value.trim() : "";
  const parts = [clean(street), clean(ward), clean(province)];
  if (parts.some(value => !value) || !VIETNAM_PROVINCES.includes(parts[2])) return "";
  const old = clean(legacy);
  const result = parts.join(", ") + (old ? " (Địa chỉ cũ: " + old + ")" : "");
  return result.length <= 1000 ? result : "";
}
