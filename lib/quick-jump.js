// Vietnamese-insensitive matching: "cong no" finds "Công nợ".
export function foldVietnamese(value) {
  return String(value || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
}

export function rankQuickJump(items, query) {
  const q = foldVietnamese(query);
  if (!q) return items;
  const words = q.split(/\s+/);
  return items
    .map(item => {
      const label = foldVietnamese(item.label);
      const hay = `${label} ${foldVietnamese(item.area)} ${foldVietnamese(item.description)}`;
      if (!words.every(word => hay.includes(word))) return null;
      return { item, score: label.startsWith(q) ? 0 : label.includes(q) ? 1 : 2 };
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score)
    .map(entry => entry.item);
}

