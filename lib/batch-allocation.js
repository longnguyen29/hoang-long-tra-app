export function remainingBatchKg(batch) {
  const remaining = Number(batch?.available_kg || 0) - Number(batch?.reserved_kg || 0);
  return Math.max(0, Math.round(remaining * 100) / 100);
}

export function canReserveBatch(batch) {
  return ["released", "held"].includes(batch?.status) && remainingBatchKg(batch) > 0;
}

export function newBatchAllocation(batch) {
  return { batch_id: batch?.id || "", product_id: batch?.product_id || "", order_id: "", quantity_kg: "" };
}
