// Both fields are non-null. Historical orders can have only one marked complete.
export function readBlockedOrders(client, limit = 8) {
  return client.from("orders").select("id,customer_name,health_note", { count: "exact" })
    .eq("health", "blocked").neq("stage", "completed").neq("status", "completed")
    .order("health_changed_at").order("id").limit(limit);
}
