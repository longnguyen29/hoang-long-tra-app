// Shape the factory_archive() payload (old quan-ly kv collections) for display.
const list = (data, key) => (Array.isArray(data?.[key]?.items) ? data[key].items : []);

export function factorySections(data = {}) {
  const sortDate = rows => [...rows].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const stamps = Object.values(data).map(entry => entry?.updated_at).filter(Boolean).sort();
  return {
    machines: list(data, "hl-machines"),
    process: list(data, "hl-process-map"),
    logs: sortDate(list(data, "hl-production-logs")),
    km117: { items: list(data, "hl-stock-items"), movements: sortDate(list(data, "hl-stock-movements")) },
    socSon: { items: list(data, "hl-ssc-stock-items"), movements: sortDate(list(data, "hl-ssc-stock-movements")) },
    expenses: sortDate(list(data, "hl-expenses")),
    wood: sortDate(list(data, "hl-wood")),
    goals: list(data, "hl-goals"),
    workers: list(data, "hl-workers"),
    farmers: list(data, "hl-farmers"),
    purchases: list(data, "hl-purchases"),
    lastUpdated: stamps.at(-1) || null,
  };
}

export function movementBalance(movements) {
  return movements.reduce((sum, m) => sum + (m.type === "Xuất" ? -1 : 1) * (Number(m.qty) || 0), 0);
}
