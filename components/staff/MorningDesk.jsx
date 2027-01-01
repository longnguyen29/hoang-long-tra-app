"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  CalendarDays,
  ChevronRight,
  Circle,
  FlaskConical,
  Leaf,
  PencilLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Sparkles,
  X,
  ClipboardCheck,
  Receipt,
  UserPlus,
  WalletCards,
} from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { buildJourneyQueue, customerOrderHref, journeyWorkHref, relativeDueLabel } from "@/lib/customer-journey";
import { readReceivables, isOverdueReceivable } from "@/lib/receivable-worklist";
import { readBlockedOrders } from "@/lib/blocked-orders";
import { houseDateKey } from "@/lib/dashboard-calendar";
import { dashboardTextError, FOCUS_TITLE_LIMIT } from "@/lib/dashboard-task-input";
import { STAFF_APPS as APPS, STAFF_APP_LIST as APP_LIST } from "./staff-navigation";
import DashboardPlanner from "./DashboardPlanner";
import BusinessCycleMap from "./BusinessCycleMap";
import CompanyPulse from "./CompanyPulse";
import SampleFollowups from "./SampleFollowups";
import OrderJourneyMap from "./OrderJourneyMap";
import RecentStaffActivity from "./RecentStaffActivity";
import styles from "./MorningDesk.module.css";
import { useStaffFeatures } from "./StaffFeatures";

const MODES = [
  ["owner", "Chủ doanh nghiệp"],
  ["sales", "Phát triển đối tác"],
  ["operations", "Vận hành"],
];

const KIND_LABEL = { decision: "Quyết định", policy: "Quy tắc", learning: "Bài học" };
const MODE_DEFAULT_APP = { owner: "operations", sales: "pipeline", operations: "orders" };

const money = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const dayLabel = (locale) =>
  new Intl.DateTimeFormat(locale === "en" ? "en-US" : "vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

const relativeUpdate = (value, locale) => {
  if (!value) return locale === "en" ? "No previous session" : "Chưa có phiên trước";
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return locale === "en" ? "Latest session" : "Phiên gần nhất";
  const minutes = Math.max(1, Math.round((Date.now() - time) / 60000));
  if (minutes < 60) return locale === "en" ? `${minutes} minutes ago` : `${minutes} phút trước`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return locale === "en" ? `${hours} hours ago` : `${hours} giờ trước`;
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "vi-VN").format(new Date(time));
};

function buildExceptions(snapshot, mode) {
  const queue = snapshot?.queue || {};
  const budget = snapshot?.budget || {};
  const actions = snapshot?.operations?.today_actions || {};
  const reorders = snapshot?.operations?.reorders || [];
  const stock = snapshot?.operations?.stock || [];
  const radar = snapshot?.radar || [];
  const journeyQueue = snapshot?.journey_queue || [];
  const items = [];
  const add = (condition, item) => condition && items.push(item);

  add(budget.has_active_period === false, {
    id: "budget-period-missing",
    title: "Chưa có kỳ ngân sách đang hoạt động",
    detail: "Tạo một kỳ để phân bổ tiền trước khi ghi cam kết hoặc thanh toán.",
    appKey: "operations",
    href: "/admin/operations/budget",
    level: "attention",
    rank: mode === "owner" ? 1 : 5,
  });
  add(Number(budget.pending_count) > 0, {
    id: "budget-approvals",
    title: `${budget.pending_count} khoản ngân sách đang chờ duyệt`,
    detail: `${money(budget.pending)} chưa trở thành phần ngân sách được phép chi.`,
    appKey: "operations",
    href: "/admin/operations/budget",
    level: "attention",
    rank: mode === "owner" ? 1.5 : 5,
  });
  add(Number(budget.risk_count) > 0, {
    id: "budget-risk",
    title: `${budget.risk_count} khoản phân bổ đã dùng từ 80%`,
    detail: "Rà lại cam kết còn mở trước khi duyệt thêm hoặc tạo khoản chi mới.",
    appKey: "operations",
    href: "/admin/operations/budget",
    level: "critical",
    rank: mode === "owner" ? 2 : 4,
  });

  add(snapshot?.overdue_count > 0, {
    id: "overdue-invoices",
    title: `${snapshot?.overdue_count} khoản phải thu đã quá hạn`,
    detail: "Ưu tiên xác nhận tình trạng thanh toán và ngày thu dự kiến.",
    appKey: "operations",
    href: "/admin/operations?tab=finance&dues=overdue",
    level: "critical",
    rank: mode === "owner" ? 1 : 3,
  });
  const blocked = snapshot?.blocked_orders || [];
  for (const order of blocked) items.push({
    id: `blocked-order-${order.id}`,
    title: `Gỡ vướng · ${order.customer_name || order.id}`,
    detail: order.health_note?.trim() || `Mở đơn ${order.id} để kiểm tra nguyên nhân.`,
    appKey: "orders",
    href: customerOrderHref(order.id),
    level: "critical",
    rank: mode === "operations" ? 1 : 2,
  });
  const blockedIds = new Set(blocked.map(order => order.id));
  journeyQueue.filter(action => action.kind !== "order-risk" || (snapshot.blocked_count != null && !blockedIds.has(action.sourceId))).slice(0, 4).forEach((action) => items.push({
    id: `journey-${action.key}-${action.opportunity.id}`,
    title: `${action.opportunity.business_name}: ${action.title}`,
    detail: [action.detail || "Cần xử lý bước tiếp theo", relativeDueLabel(action.dueAt)].filter((value, index, values) => values.indexOf(value) === index).join(" · "),
    appKey: "pipeline",
    href: journeyWorkHref(action),
    level: action.priority === 1 ? "critical" : action.priority === 2 ? "attention" : "normal",
    rank: mode === "sales" ? .5 + (action.priority / 10) : 3.5 + (action.priority / 10),
  }));
  add(snapshot?.can_open_pipeline && !journeyQueue.length && Number(queue.pipeline_due) > 0, {
    id: "pipeline-due",
    title: `${queue.pipeline_due} cơ hội đã đến hạn theo đuổi`,
    detail: "Liên hệ hoặc đặt lại hành động tiếp theo để pipeline không đứng yên.",
    appKey: "pipeline",
    href: "/admin/pipeline",
    level: "attention",
    rank: mode === "sales" ? 1 : 4,
  });
  add(snapshot?.can_open_pipeline && Number(actions.quotes_expiring) > 0, {
    id: "quotes-expiring",
    title: `${actions.quotes_expiring} báo giá sắp hết hạn`,
    detail: "Xác nhận phản hồi của khách trước khi báo giá mất hiệu lực.",
    appKey: "pipeline",
    href: "/admin/pipeline",
    level: "attention",
    rank: mode === "sales" ? 2 : 5,
  });
  add(Number(actions.price_reviews) > 0, {
    id: "price-reviews",
    title: `${actions.price_reviews} bảng giá cần rà soát`,
    detail: "Kiểm tra hiệu lực và điều kiện giá riêng của đối tác định kỳ.",
    appKey: "pipeline",
    href: "/admin/pipeline",
    level: "attention",
    rank: 5,
  });
  add(Number(queue.orders_unread) > 0, {
    id: "orders-unread",
    title: `${queue.orders_unread} đơn mới chưa đọc`,
    detail: "Xác nhận đơn và chuyển bước xử lý đầu tiên.",
    appKey: "orders",
    href: "/admin/orders",
    level: "normal",
    rank: mode === "operations" ? 2 : 6,
  });
  add(Number(queue.messages_unread) > 0, {
    id: "messages-unread",
    title: `${queue.messages_unread} cuộc trò chuyện chưa đọc`,
    detail: "Đọc phản hồi mới trước khi tiếp tục bán hàng hoặc giao nhận.",
    appKey: "orders",
    href: "/admin/orders#messages",
    level: "normal",
    rank: mode === "sales" ? 3 : 7,
  });
  add(Number(queue.samples_waiting) > 0, {
    id: "samples-waiting",
    title: `${queue.samples_waiting} yêu cầu mẫu đang chờ`,
    detail: "Kiểm tra người nhận và ghi nhận lúc bàn giao cho đơn vị vận chuyển.",
    appKey: "orders",
    href: "/admin/orders#packing-samples",
    level: "normal",
    rank: mode === "sales" ? 4 : 8,
  });

  add(radar.length > 0, {
    id: "recipe-radar-candidates",
    title: `${radar.length} ý tưởng menu mới đáng thử`,
    detail: radar.slice(0, 3).map((item) => `${item.name} · ${item.score_total}/100`).join(" · "),
    appKey: "recipes",
    href: "/admin/recipes?view=radar",
    level: "normal",
    rank: mode === "owner" ? 4.5 : mode === "sales" ? 5 : 8,
  });

  const dueReorders = reorders.filter((item) => Number(item.days_due) >= 0);
  add(dueReorders.length > 0, {
    id: "reorders-due",
    title: `${dueReorders.length} đối tác đã đến nhịp đặt lại`,
    detail: dueReorders
      .slice(0, 2)
      .map((item) => item.business_name)
      .filter(Boolean)
      .join(" · "),
    appKey: "operations",
    href: "/admin/operations",
    level: "normal",
    rank: mode === "sales" ? 2.5 : 7,
  });

  const stockRisks = stock.filter((item) => {
    const monthlyDemand = Number(item.demand_90d || 0) / 3;
    return monthlyDemand > 0 && Number(item.available || 0) < monthlyDemand;
  });
  add(stockRisks.length > 0, {
    id: "stock-risk",
    title: `${stockRisks.length} mặt hàng dưới nhu cầu một tháng`,
    detail: "Đối chiếu hàng thực dụng với đơn đang giữ trước khi nhận thêm cam kết.",
    appKey: "operations",
    href: "/admin/operations",
    level: "attention",
    rank: mode === "operations" ? 2 : 6,
  });

  return items.sort((a, b) => a.rank - b.rank).slice(0, 8);
}

function buildMetrics(snapshot, mode) {
  const queue = snapshot?.queue || {};
  const budget = snapshot?.budget || {};
  const kpis = snapshot?.operations?.kpis || {};
  const reorders = snapshot?.operations?.reorders || [];
  const reorderDue = reorders.filter((item) => Number(item.days_due) >= 0).length;

  if (mode === "sales") {
    return [
      ["Đến hạn theo đuổi", queue.pipeline_due || 0, "cơ hội"],
      ["Báo giá đang chờ", kpis.quotes_waiting || 0, "báo giá"],
      ["Đến nhịp đặt lại", reorderDue, "đối tác"],
      ["Tin chưa đọc", queue.messages_unread || 0, "cuộc trò chuyện"],
    ];
  }
  if (mode === "operations") {
    return [
      ["Đơn đang mở", queue.orders_open || 0, "đơn"],
      ["Đơn bị chặn", snapshot?.blocked_count ?? "—", "đơn"],
      ["Công nợ quá hạn", snapshot?.overdue_count ?? "—", "khoản"],
      ["Ngân sách khả dụng", money(Math.max(0, Number(budget.allocated || 0) - Number(budget.committed || 0))), "đã duyệt, chưa cam kết"],
    ];
  }
  return [
    ["Doanh thu 30 ngày", money(kpis.revenue_30d), `${kpis.orders_30d || 0} đơn`],
    ["Tiền phải thu", money(kpis.receivable_open), `${money(kpis.receivable_overdue)} quá hạn`],
    ["Ngân sách khả dụng", money(Math.max(0, Number(budget.allocated || 0) - Number(budget.committed || 0))), "đã duyệt, chưa cam kết"],
    ["Pipeline đến hạn", queue.pipeline_due || 0, "cơ hội"],
  ];
}

// Collapsed section that only mounts (and loads data for) its content once opened.
function LazyPanel({ title, note, children }) {
  const [opened, setOpened] = useState(false);
  return <details className={styles.panel} onToggle={(event) => { if (event.currentTarget.open) setOpened(true); }}>
    <summary><span><b>{title}</b>{note && <small>{note}</small>}</span><ChevronRight aria-hidden="true"/></summary>
    {opened && <div className={styles.panelBody}>{children}</div>}
  </details>;
}

export default function MorningDesk({ supabase, email, role, onLogout }) {
  const { partnerNetworkEnabled, allowedModules } = useStaffFeatures();
  const canOpenOperations = allowedModules === null || allowedModules.includes("operations");
  const canOpenPipeline = allowedModules === null || allowedModules.includes("pipeline");
  const [cycleRevision,setCycleRevision]=useState(0);
  const router = useRouter();
  const { locale } = useLocale();
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState({});
  const [showAllExceptions, setShowAllExceptions] = useState(false);
  const [activityExtras, setActivityExtras] = useState({ loading: true });
  const [saving, setSaving] = useState(false);
  const [moving, setMoving] = useState("");
  const [error, setError] = useState("");
  const [editingSlot, setEditingSlot] = useState(1);
  const [editingFocus, setEditingFocus] = useState(false);
  const [dataIncomplete, setDataIncomplete] = useState(false);
  const [focusDraft, setFocusDraft] = useState({ title: "", appKey: "operations" });
  const [focusError, setFocusError] = useState("");
  const focusDialog = useRef(null);
  const focusTitle = useRef(null);
  const [memoryDraft, setMemoryDraft] = useState({ kind: "decision", title: "", body: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
    const [deskResult, budgetResult, radarResult, opportunitiesResult, samplesResult, recipesResult, versionsResult, quotesResult, ordersResult, receivablesResult, partnersResult, carryResult, linksResult, blockedResult] = await Promise.all([
      supabase.rpc("morning_desk_snapshot"),
      supabase.rpc("budget_morning_snapshot"),
      supabase.from("recipe_radar_concepts").select("id,name,score_total").eq("stage", "candidate").order("score_total", { ascending: false }).limit(3),
      supabase.from("trade_opportunities").select("*").order("updated_at", { ascending: false }),
      supabase.from("sample_requests").select("*").order("ts", { ascending: false }),
      supabase.from("recipes").select("*").order("updated_at", { ascending: false }),
      supabase.from("recipe_versions").select("*").order("created_at", { ascending: false }),
      supabase.from("trade_quotes").select("*").order("created_at", { ascending: false }),
      supabase.from("orders").select("*").order("ts", { ascending: false }),
      canOpenOperations || canOpenPipeline
        ? readReceivables(supabase, "id,order_id,total,paid,status,due_at,issued_at,created_at,updated_at") : { data: [] },
      supabase.from("wholesale_accounts").select("id,opportunity_id,contact,business_name,reorder_cadence_days,created_at"),
      supabase.from("morning_focus_items").select("id,title,app_key,href,status,work_date").eq("status", "planned").lt("work_date", houseDateKey()).order("work_date", { ascending: true }),
      supabase.from("customer_directory_order_links").select("order_id,opportunity_id"),
      allowedModules === null || allowedModules.includes("orders")
        ? readBlockedOrders(supabase)
        : { data: [], count: null },
    ]);
    setActivity({
      opportunities: (opportunitiesResult.data || []).filter(row => row.stage !== "lost"), quotes: quotesResult.data || [],
      recipes: recipesResult.data || [], recipeVersions: versionsResult.data || [], orders: ordersResult.data || [],
    });
    const incomplete = [deskResult, budgetResult, radarResult, opportunitiesResult, samplesResult, recipesResult, versionsResult, quotesResult, ordersResult, receivablesResult, partnersResult, carryResult, linksResult, blockedResult].some(result => result.error);
    setDataIncomplete(incomplete);
    if (incomplete) {
      setError("Chưa tải đủ dữ liệu hôm nay. Làm mới để kiểm tra công việc và số liệu.");
      setLoading(false);
      return;
    }
    if (deskResult.error) {
      setError("Bảng điều khiển chưa tải được dữ liệu. Kiểm tra migration 0036 rồi thử lại.");
    } else {
      const journeyQueue = opportunitiesResult.error ? [] : buildJourneyQueue({
        opportunities: opportunitiesResult.data || [],
        samples: samplesResult.data || [],
        recipes: recipesResult.data || [],
        recipeVersions: versionsResult.data || [],
        quotes: quotesResult.data || [],
        orders: ordersResult.data || [],
        receivables: receivablesResult.data || [],
        partners: partnersResult.data || [],
        directoryLinks: linksResult.data || [],
      });
      const today = houseDateKey();
      setSnapshot({ ...deskResult.data, overdue_count: canOpenOperations ? receivablesResult.data.filter(row => isOverdueReceivable(row, today)).length : null, can_open_pipeline: canOpenPipeline, blocked_orders: blockedResult.data, blocked_count: blockedResult.count, budget: budgetResult.data || {}, radar: radarResult.data || [], journey_queue: canOpenPipeline ? journeyQueue : [], carry_over: (carryResult.data || []).filter((item) => item.work_date < deskResult.data.today) });
      if (budgetResult.error)
        setError("Bảng điều khiển đã tải, nhưng chưa đọc được ngân sách từ migration 0037.");
    }
    } catch {
      setDataIncomplete(true);
      setError("Chưa tải được dữ liệu hôm nay. Kiểm tra kết nối rồi thử lại.");
    } finally { setLoading(false); }
  }, [supabase, allowedModules, canOpenPipeline, canOpenOperations]);

  const loadActivityExtras = useCallback(async () => {
    setActivityExtras(previous => ({ ...previous, loading: true }));
    const [tasks, orderActivity] = await Promise.allSettled([
      supabase.from("work_tasks").select("id,title,status,created_at,updated_at,completed_at")
        .order("updated_at", { ascending: false }).limit(24),
      (async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("auth_required");
        const response = await fetch("/api/staff/private-orders?activity=recent", {
          cache: "no-store", headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!response.ok) throw new Error("activity_unavailable");
        return response.json();
      })(),
    ]);
    setActivityExtras({
      loading: false,
      incomplete: tasks.status === "rejected" || Boolean(tasks.value?.error) || orderActivity.status === "rejected" || Boolean(orderActivity.value?.incomplete),
      orderEvents: orderActivity.value?.orderEvents || [], tasks: tasks.value?.data || [], privatePages: orderActivity.value?.pages || [],
    });
  }, [supabase]);

  useEffect(() => { load(); loadActivityExtras(); }, [load, loadActivityExtras]);

  useEffect(() => {
    if (!editingFocus) return;
    const dialog = focusDialog.current;
    if (!dialog.open) dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const viewport = window.visualViewport;
    const resize = () => {
      dialog.style.setProperty("--focus-viewport-height", `${viewport?.height || window.innerHeight}px`);
      dialog.style.setProperty("--focus-viewport-top", `${viewport?.offsetTop || 0}px`);
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      document.body.style.overflow = overflow;
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      if (dialog.open) dialog.close();
    };
  }, [editingFocus]);

  const mode = snapshot?.preference?.mode || "owner";
  const focus = snapshot?.focus || [];
  const carryOver = snapshot?.carry_over || [];
  const focusMap = useMemo(
    () => Object.fromEntries(focus.map((item) => [Number(item.position), item])),
    [focus],
  );
  const exceptions = useMemo(() => buildExceptions(snapshot, mode), [snapshot, mode]);
  const metrics = useMemo(() => buildMetrics(snapshot, mode), [snapshot, mode]);
  const memory = snapshot?.memory || { inbox: [], approved: [], inbox_count: 0 };
  const canReview = role === "admin" || role === "manager";

  const saveMode = async (nextMode) => {
    if (nextMode === mode) return;
    const previous = snapshot;
    setSnapshot((current) => ({
      ...current,
      preference: { ...(current?.preference || {}), mode: nextMode },
    }));
    const { error: saveError } = await supabase.rpc("save_morning_preference", {
      p_mode: nextMode,
      p_last_app_key: "",
      p_last_href: "",
      p_last_label: "",
      p_last_context: {},
    });
    if (saveError) {
      setSnapshot(previous);
      setError("Chưa lưu được góc nhìn. Thử lại sau khi làm mới.");
    }
  };

  const openApp = async (event, app, context = {}) => {
    event.preventDefault();
    setMoving(app.key);
    const { error: saveError } = await supabase.rpc("save_morning_preference", {
      p_mode: mode,
      p_last_app_key: app.key,
      p_last_href: app.href,
      p_last_label: app.label,
      p_last_context: context,
    });
    if (saveError) {
      setError("Không lưu được điểm làm việc gần nhất. App vẫn sẽ được mở.");
    }
    router.push(app.href);
  };

  const beginFocusEdit = (position, item = null) => {
    setFocusError("");
    setEditingFocus(true);
    setEditingSlot(position);
    setFocusDraft({
      title: item?.title || "",
      appKey: item?.app_key || MODE_DEFAULT_APP[mode],
    });
    // Open and focus in the tap handler so mobile keyboards can respond to the
    // user's gesture. Native dialog handles focus trapping and return focus.
    if (focusDialog.current && !focusDialog.current.open) focusDialog.current.showModal();
    focusTitle.current?.focus({ preventScroll: true });
  };
  const closeFocus = () => {
    if (saving) return;
    focusDialog.current?.close();
    setEditingFocus(false);
    setFocusError("");
  };

  const saveFocus = async (event) => {
    event.preventDefault();
    const title = focusDraft.title.trim();
    const validation = dashboardTextError(title, FOCUS_TITLE_LIMIT, "Việc ưu tiên", true);
    if (validation) {
      setFocusError(validation);
      return;
    }
    setSaving(true);
    setFocusError("");
    const app = APPS[focusDraft.appKey];
    if (!app) { setSaving(false); setFocusError("Chọn app tiếp tục cho việc này."); return; }
    let saveError;
    try { ({ error: saveError } = await supabase.rpc("save_morning_focus", {
      p_position: editingSlot,
      p_title: title,
      p_app_key: app.key,
      p_href: app.href,
    })); } catch { saveError = true; }
    setSaving(false);
    if (saveError) {
      setFocusError("Chưa lưu được ưu tiên. Nội dung vẫn ở đây; kiểm tra kết nối rồi thử lại.");
      return;
    }
    setFocusDraft({ title: "", appKey: MODE_DEFAULT_APP[mode] });
    focusDialog.current?.close();
    setEditingFocus(false);
    await load();
  };

  const pinException = async (item) => {
    const position = [1, 2, 3].find((slot) => !focusMap[slot]);
    if (!position) {
      setError("Ba vị trí đã đầy. Chọn “Sửa” ở một việc để thay ưu tiên.");
      return;
    }
    setSaving(true);
    const { error: saveError } = await supabase.rpc("save_morning_focus", {
      p_position: position,
      p_title: item.title,
      p_app_key: item.appKey,
      p_href: item.href,
    });
    setSaving(false);
    if (saveError) {
      setError("Chưa ghim được ngoại lệ này vào ngày làm việc.");
      return;
    }
    await load();
  };

  const toggleFocus = async (item) => {
    const nextStatus = item.status === "done" ? "planned" : "done";
    const { error: saveError } = await supabase.rpc("set_morning_focus_status", {
      p_id: item.id,
      p_status: nextStatus,
    });
    if (saveError) {
      setError("Chưa cập nhật được trạng thái việc. Làm mới để đồng bộ lại.");
      return;
    }
    await load();
  };

  const saveMemory = async (event) => {
    event.preventDefault();
    if (!memoryDraft.title.trim()) {
      setError("Hãy viết điều cần nhớ thành một câu rõ ràng.");
      return;
    }
    setSaving(true);
    const { error: saveError } = await supabase.rpc("capture_company_memory", {
      p_kind: memoryDraft.kind,
      p_title: memoryDraft.title.trim(),
      p_body: memoryDraft.body.trim(),
      p_source: "morning_desk",
    });
    setSaving(false);
    if (saveError) {
      setError("Chưa đưa được ghi nhận vào hộp chờ duyệt.");
      return;
    }
    setMemoryDraft({ kind: "decision", title: "", body: "" });
    await load();
  };

  const reviewMemory = async (id, status) => {
    setSaving(true);
    const { error: reviewError } = await supabase.rpc("review_company_memory", {
      p_id: id,
      p_status: status,
    });
    setSaving(false);
    if (reviewError) {
      setError("Tài khoản này chưa duyệt được ghi nhận. Cần quyền quản lý hoặc admin.");
      return;
    }
    await load();
  };

  const resumePreference = snapshot?.preference || {};
  const resumeApp = APPS[resumePreference.last_app_key] || APPS[MODE_DEFAULT_APP[mode]];
  const resumeHref = resumePreference.last_href || resumeApp.href;
  const resume = { ...resumeApp, href: resumeHref, label: resumeApp.label };
  const quickLinks = [
    ["pipeline", "/admin/pipeline?view=agenda", "Lịch chăm sóc", CalendarDays],
    ["orders", "/admin/orders#sample-followups", "Hỏi thăm mẫu", FlaskConical],
    ["orders", "/admin/orders#orders", "Sổ đơn hàng", BookOpenCheck],
  ].filter(([module]) => allowedModules === null || allowedModules.includes(module));
  const completedFocus = focus.filter((item) => item.status === "done").length;
  // One tap to the jobs people start every day.
  const quickActions = [
    ["orders", "/admin/orders?new=1", "Tạo đơn", Plus],
    ["pipeline", "/admin/pipeline", "Khách hàng", UserPlus],
    ["work", "/admin/work", "Giao việc", ClipboardCheck],
    ["operations", "/admin/operations/expenses", "Ghi chi phí", Receipt],
    ["operations", "/admin/operations?tab=finance", "Công nợ", WalletCards],
  ].filter(([module]) => allowedModules === null || allowedModules.includes(module));

  return (
    <main className={styles.shell}>
      <section className={styles.desk}>
        <header className={styles.topbar}>
          <div className={styles.titleBlock}>
            <p>{dayLabel(locale)}</p>
            <h1>Hôm nay</h1>
          </div>
          <div className={styles.modeTabs} role="tablist" aria-label="Góc nhìn">
            {MODES.map(([id, label]) => <button key={id} role="tab" aria-selected={mode === id} onClick={() => saveMode(id)}>{label}</button>)}
          </div>
          <button className={styles.refresh} onClick={() => { load(); loadActivityExtras(); setCycleRevision(value=>value+1); }} disabled={loading || activityExtras.loading} aria-label="Làm mới số liệu hôm nay"><RefreshCw className={loading ? styles.spin : ""} /><span>Làm mới</span></button>
        </header>

        {quickActions.length > 0 && <nav className={styles.quickActions} aria-label="Thao tác nhanh">
          {quickActions.map(([module, href, label, Icon]) => <Link key={href} href={href} prefetch={false}><Icon aria-hidden="true"/>{label}</Link>)}
        </nav>}

        {error && <p className={styles.error} role="alert"><AlertTriangle />{error}<button onClick={() => setError("")} aria-label="Đóng thông báo">×</button></p>}

        {canReview && (allowedModules === null || allowedModules.includes("documents")) && <CompanyPulse supabase={supabase} revision={cycleRevision}/>}

        <section className={styles.metrics} aria-label="Sự thật vận hành">
          {metrics.map(([label, value, note]) => (
            <article key={label}>
              <span>{label}</span>
              <b>{!snapshot || dataIncomplete ? "—" : value}</b>
              <small>{note}</small>
            </article>
          ))}
        </section>

        <div className={styles.todayGrid}>
          <div className={styles.todayMain}>
            <section className={styles.exceptions}>
              <header className={styles.sectionHeader}>
                <div><h2>Cần xử lý</h2></div>
                <span>{!snapshot || dataIncomplete ? "—" : exceptions.length} {locale === "en" ? (exceptions.length === 1 ? "item" : "items") : "mục"}</span>
              </header>
              {loading && !snapshot ? (
                <div className={styles.skeleton} aria-label="Đang tải ngoại lệ"><i /><i /><i /></div>
              ) : dataIncomplete ? (<p role="status">Chưa thể xác nhận danh sách công việc. <button onClick={load}>Thử tải lại</button></p>) : exceptions.length ? (
                <div id="today-exceptions" className={styles.exceptionRows}>
                  {(showAllExceptions ? exceptions : exceptions.slice(0, 5)).map((item) => {
                    const app = APPS[item.appKey];
                    return (
                      <article key={item.id} data-level={item.level}>
                        <span className={styles.signal}>{item.level === "critical" ? <AlertTriangle /> : item.level === "attention" ? <Scale /> : <Circle />}</span>
                        <div><b>{item.title}</b><p>{item.detail}</p><small>{app.label}</small></div>
                        <button onClick={() => pinException(item)} disabled={saving || focus.length >= 3}><Plus />Ghim</button>
                        <Link href={item.href} onClick={(event) => openApp(event, { ...app, href: item.href }, { exception: item.id })} aria-label={`Mở ${item.title}`}><ChevronRight /></Link>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className={styles.clearState}><CheckCircle2 /><div><b>Chưa có việc nào cần xử lý trong góc nhìn này.</b></div></div>
              )}
              {snapshot && !dataIncomplete && exceptions.length > 5 &&
                <button type="button" className={styles.moreToday} aria-expanded={showAllExceptions} aria-controls="today-exceptions"
                  onClick={() => setShowAllExceptions(value => !value)}>{showAllExceptions ? "Thu gọn" : `Xem đủ ${exceptions.length} việc`}</button>}
            </section>
            <section className={styles.focusSection}>
              <header className={styles.sectionHeader}>
                <div><h2>Ba việc phải tiến</h2><p>Ít việc hơn, nhưng mỗi việc có đích đến rõ.</p></div>
                <span>{completedFocus}/{focus.length || 3} hoàn tất</span>
              </header>
              <div className={styles.focusRail}>
                {[1, 2, 3].map((position) => {
                  const item = focusMap[position];
                  const app = item ? APPS[item.app_key] : null;
                  return (
                    <article key={position} data-done={item?.status === "done"}>
                      <span className={styles.position}>0{position}</span>
                      {item ? (
                        <>
                          <button className={styles.checkButton} onClick={() => toggleFocus(item)} aria-pressed={item.status === "done"} aria-label={item.status === "done" ? "Đánh dấu chưa xong" : "Đánh dấu hoàn tất"}>
                            {item.status === "done" ? <CheckCircle2 /> : <Circle />}
                          </button>
                          <button type="button" className={styles.focusText} onClick={() => beginFocusEdit(position, item)} aria-haspopup="dialog" aria-controls="focus-editor" aria-label={`Sửa ưu tiên ${position}: ${item.title}`}>
                            <b>{item.title}</b>
                            <span>{app?.label}</span>
                          </button>
                          <div className={styles.focusActions}>
                            <button onClick={() => beginFocusEdit(position, item)} aria-label={`Sửa ưu tiên ${position}`} aria-haspopup="dialog" aria-controls="focus-editor"><PencilLine /></button>
                            <Link href={item.href} onClick={(event) => openApp(event, { ...app, href: item.href }, { focus_id: item.id, focus_title: item.title })}>Mở<ArrowRight /></Link>
                          </div>
                        </>
                      ) : (
                        <button className={styles.emptyFocus} onClick={() => beginFocusEdit(position)} aria-haspopup="dialog" aria-controls="focus-editor"><Plus />Chọn việc cho vị trí này</button>
                      )}
                    </article>
                  );
                })}
              </div>
              {carryOver.length > 0 && <div className={styles.carryOver}>
                <h3>Chưa xong từ hôm trước <span>{carryOver.length}</span></h3>
                {carryOver.map((item) => <article key={item.id}>
                  <button type="button" onClick={() => toggleFocus(item)} aria-label={`Hoàn tất ${item.title}`}><Circle /></button>
                  <div><b>{item.title}</b><small>Ghi ngày {new Intl.DateTimeFormat("vi-VN").format(new Date(`${item.work_date}T12:00:00Z`))}</small></div>
                  <Link href={item.href}>Mở <ArrowRight /></Link>
                </article>)}
              </div>}
            </section>
          </div>
          <aside className={styles.todaySide}>
            {(quickLinks.length > 0 || canReview) && <nav className={styles.shortcuts} aria-label="Truy cập nhanh">
              {quickLinks.map(([, href, label, Icon]) => <Link key={href} href={href}><Icon aria-hidden="true"/><span>{label}</span><ArrowRight aria-hidden="true"/></Link>)}
              {canReview && <Link href="/admin/assistant"><Sparkles aria-hidden="true"/><span>Trợ lý Hoàng Long</span><ArrowRight aria-hidden="true"/></Link>}
            </nav>}
            <section className={styles.resume}>
              <div><RotateCcw /><span>Tiếp tục từ lần trước</span></div>
              <h2>{resume.label}</h2>
              <p>{resumePreference.last_href ? (locale === "en" ? `You left the desk ${relativeUpdate(resumePreference.updated_at, locale)}.` : `Đã rời bàn ${relativeUpdate(resumePreference.updated_at, locale)}.`) : "Chưa có phiên trước. Mở app phù hợp với góc nhìn hiện tại."}</p>
              <Link href={resume.href} onClick={(event) => openApp(event, resume)}>Tiếp tục<ArrowRight /></Link>
            </section>
            <RecentStaffActivity records={{ ...activity, ...activityExtras }}
              loading={loading || activityExtras.loading} incomplete={dataIncomplete || activityExtras.incomplete} />
          </aside>
        </div>

        <section className={styles.deeper} aria-labelledby="deeper-title">
          <h2 id="deeper-title">Theo dõi sâu</h2>
          {(allowedModules === null || allowedModules.includes("orders")) && <LazyPanel title="Toàn cảnh vận hành" note="Luồng đơn qua từng khâu">
            <OrderJourneyMap supabase={supabase} allowedModules={allowedModules} />
          </LazyPanel>}
          {(allowedModules===null || allowedModules.includes("control")) && <LazyPanel title="Nhịp kinh doanh" note="Chu kỳ hiện tại và điều kiện chuyển nhịp">
            <BusinessCycleMap supabase={supabase} revision={cycleRevision}/>
          </LazyPanel>}
          {canReview && <LazyPanel title="Kế hoạch & lịch" note="Kế hoạch, nhắc hẹn và nghĩa vụ định kỳ">
            <DashboardPlanner supabase={supabase} />
          </LazyPanel>}
          <LazyPanel title="Hỏi thăm sau mẫu" note="Khách đã nhận mẫu cần được hỏi lại">
            <SampleFollowups supabase={supabase} role={role}/>
          </LazyPanel>
          {canReview && <LazyPanel title="Phép thử đang mở" note="Các trang A/B cần gửi cho nhóm quán">
            <section className={styles.testReminder}>
              <div className={styles.testReminderMeta}><span><FlaskConical />Phép thử cần tiếp tục</span><small>3 thử nghiệm</small></div>
              <h2>Các đường thử đang mở</h2>
              <p>Gửi từng cặp đường dẫn cho nhóm quán tương đương. Giữ cùng thông điệp và kênh; chỉ thay trải nghiệm cần kiểm tra.</p>
              <div className={styles.experimentList}>
                <article>
                  <b>Luồng nhận mẫu</b>
                  <div className={styles.testLinks}>
                    <a href="/sample" target="_blank" rel="noreferrer">Bản gốc<ArrowRight /></a>
                    <a href="/sample/menu-lab" target="_blank" rel="noreferrer">Menu Lab<ArrowRight /></a>
                  </div>
                </article>
                <article>
                  <b>Câu chuyện hành trình trà</b>
                  <div className={styles.testLinks}>
                    <a href="/" target="_blank" rel="noreferrer">Trang chính<ArrowRight /></a>
                    <a href="/hanh-trinh-la-tra" target="_blank" rel="noreferrer">Bản hành trình<ArrowRight /></a>
                  </div>
                </article>
                <article>
                  <b>Chọn trà theo hướng vị</b>
                  <div className={styles.testLinks}>
                    <a href="/shop" target="_blank" rel="noreferrer">Danh mục<ArrowRight /></a>
                    <a href="/chon-tra-theo-vi" target="_blank" rel="noreferrer">Chọn theo vị<ArrowRight /></a>
                  </div>
                </article>
              </div>
              <Link className={styles.testMeasure} href="/admin/growth"
                onClick={(event) => openApp(event, APPS.growth, { reminder: "sample-funnel-ab-test" })}>
                Xem số liệu trong Công cụ<ChevronRight />
              </Link>
            </section>
          </LazyPanel>}
          <LazyPanel title="Điều công ty cần nhớ" note={`${memory.inbox_count || 0} ghi nhận chờ duyệt`}>
            <section className={styles.memory}>
              <header className={styles.sectionHeader}>
                <div><h2>Điều công ty cần nhớ</h2><p>Ghi nhận trước, duyệt sau. Không tự biến chat thành quy tắc.</p></div>
                <span>{memory.inbox_count || 0} chờ duyệt</span>
              </header>
              <Link className={styles.testMeasure} href="/admin/knowledge">Mở trung tâm kiến thức <ArrowRight/></Link>
              <form onSubmit={saveMemory}>
                <label>
                  <span>Loại ghi nhận</span>
                  <select value={memoryDraft.kind} onChange={(event) => setMemoryDraft({ ...memoryDraft, kind: event.target.value })}>
                    <option value="decision">Quyết định</option>
                    <option value="policy">Quy tắc</option>
                    <option value="learning">Bài học</option>
                  </select>
                </label>
                <label>
                  <span>Điều cần nhớ</span>
                  <input value={memoryDraft.title} onChange={(event) => setMemoryDraft({ ...memoryDraft, title: event.target.value })} placeholder="Viết thành một câu có thể dùng lại" maxLength={180} />
                </label>
                <label>
                  <span>Ngữ cảnh</span>
                  <textarea value={memoryDraft.body} onChange={(event) => setMemoryDraft({ ...memoryDraft, body: event.target.value })} placeholder="Vì sao điều này đúng, áp dụng khi nào?" />
                </label>
                <button disabled={saving || !memoryDraft.title.trim()}><BookOpenCheck />Đưa vào hộp duyệt</button>
              </form>

              {memory.inbox?.length > 0 && (
                <div className={styles.memoryInbox}>
                  {memory.inbox.map((item) => (
                    <article key={item.id}>
                      <span>{KIND_LABEL[item.kind]}</span>
                      <b>{item.title}</b>
                      {item.body && <p>{item.body}</p>}
                      {canReview ? (
                        <div><button onClick={() => reviewMemory(item.id, "approved")} disabled={saving}><Check />Duyệt</button><button onClick={() => reviewMemory(item.id, "archived")} disabled={saving}>Lưu kho</button></div>
                      ) : <small>Chờ quản lý duyệt</small>}
                    </article>
                  ))}
                </div>
              )}

              {memory.approved?.length > 0 && (
                <div className={styles.approvedMemory}>
                  <h3>Đã trở thành trí nhớ chung</h3>
                  {memory.approved.slice(0, 4).map((item) => <article key={item.id}><Leaf /><span><small>{KIND_LABEL[item.kind]}</small><b>{item.title}</b></span></article>)}
                </div>
              )}
            </section>
          </LazyPanel>
        </section>

        <footer className={styles.footer}>
          <span>{email} · {role}</span>
          <p>Dữ liệu thật ở app nguồn. Quyết định chỉ thành trí nhớ sau khi được duyệt.</p>
        </footer>
      </section>
      <dialog ref={focusDialog} id="focus-editor" className={styles.focusDialog} aria-labelledby="focus-editor-title" aria-describedby="focus-editor-help" onCancel={(event) => { event.preventDefault(); closeFocus(); }} onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeFocus();
      }}>
        <form className={styles.focusEditor} onSubmit={saveFocus}>
          <header className={styles.focusEditorHead}><h2 id="focus-editor-title">Ưu tiên {editingSlot}</h2><button type="button" disabled={saving} onClick={closeFocus} aria-label="Đóng hộp ưu tiên"><X /></button></header>
          <p id="focus-editor-help">Ghi việc cần làm và kết quả mong muốn. Việc chưa xong sẽ được giữ sang hôm sau.</p>
          {focusError && <p className={styles.focusError} role="alert">{focusError}</p>}
          <label><span>Việc cần làm</span><textarea ref={focusTitle} autoFocus required rows={5} maxLength={FOCUS_TITLE_LIMIT} value={focusDraft.title} onChange={(event) => setFocusDraft({ ...focusDraft, title: event.target.value })} placeholder="Ví dụ: Chốt lịch giao cho đơn đang bị chặn, xác nhận người phụ trách và ngày khách nhận hàng" aria-describedby="focus-editor-count" disabled={saving} /></label>
          <small id="focus-editor-count" className={styles.focusCount}>{Array.from(focusDraft.title).length.toLocaleString("vi-VN")} / {FOCUS_TITLE_LIMIT.toLocaleString("vi-VN")} ký tự</small>
          <label><span>App tiếp tục</span><select value={focusDraft.appKey} disabled={saving} onChange={(event) => setFocusDraft({ ...focusDraft, appKey: event.target.value })}>{APP_LIST.filter(app => app.key !== "partnerNetwork" || partnerNetworkEnabled).map((app) => <option key={app.key} value={app.key}>{app.label}</option>)}</select></label>
          <footer className={styles.focusEditorActions}><button type="button" disabled={saving} onClick={closeFocus}>Đóng</button><button type="submit" disabled={saving || !focusDraft.title.trim()}>{saving ? "Đang lưu…" : "Chốt ưu tiên"}</button></footer>
        </form>
      </dialog>
    </main>
  );
}
