"use client";

import SaleTermsFields from "./SaleTermsFields";
import { saleAmounts, RECIPIENTS } from "@/lib/sale-terms";
import { useCallback,useEffect,useMemo,useState,useRef } from "react";
import Link from "next/link";
import { Activity,Edit3,ArrowLeft,ArrowRight,Calendar,CheckCircle2,ChevronRight,CircleDollarSign,ClipboardList,Clock3,Copy,ExternalLink,LogOut,MessageCircle,MessageSquare,PackageCheck,Plus,RefreshCw,RotateCcw,Save,Search,Send,Smartphone,Trash2,Truck,Users,WalletCards } from "lucide-react";
import { fromOrderRow,fromThreadRow } from "@/lib/mappers";
import { ORDER_HEALTH,ORDER_STAGE_IDS,ORDER_WAITING_ON,orderStageForStatus,orderStageIndex,orderStageMeta,orderStagesForType } from "@/lib/order-flow";
import { SHIPPING_CARRIERS,carrierLabel } from "@/lib/carrier-tracking";
import { ORDER_COST_CATEGORIES,ORDER_COST_STATUSES,orderCostAmount,orderEconomics } from "@/lib/order-costs";
import { MANUAL_MESSAGE_KINDS,buildManualOrderMessage,makeSmsHref,normalizeSmsPhone } from "@/lib/manual-order-message";
import { customerOrderStats,daysSinceOrder,formatQuantities } from "@/lib/customer-order-stats";
import { useDialogFocus } from "./useDialogFocus";
import TrackingSmsPreview from "./TrackingSmsPreview";
import OrderSmsHistory from "./OrderSmsHistory";
import { smsStatus } from "@/lib/sms-status";
import ProcedureOrderLink from "./ProcedureOrderLink";
import { useStaffFeatures } from "./StaffFeatures";
import PartnerReferralLink from "./PartnerReferralLink";
import NewOrderPanel from "./NewOrderPanel";
import { OrderB2BWorkflow, requestB2BWorkflow } from "./B2BCustomerWorkflow";
import InvoiceExport from "../InvoiceExport";
import SampleDispatch from "./SampleDispatch";
import SampleFollowups from "./SampleFollowups";
import LoadingPanel from "@/components/LoadingPanel";
import LoadFailure from "./LoadFailure";
import FormattedNumberInput from "@/components/FormattedNumberInput";
import { notifyHouse } from "@/lib/notify";
import { formatLineQuantities, sellingUnitLabel, ORDER_UNIT_CHOICES, SUPPORTED_SELLING_UNITS, validSaleQuantity } from "@/lib/selling-units";
import { ASSISTANT_ORDER_DRAFT_KEY, normalizeAssistantOrderDraft } from "@/lib/assistant-order-draft";
import { STAFF_APPS, STAFF_APP_GROUPS } from "./staff-navigation";
import ScreenBar from "./ScreenBar";
import styles from "./StaffWorkbench.module.css";

const dateTime=(value)=>{const date=new Date(value);return !value||Number.isNaN(date.getTime())?"—":new Intl.DateTimeFormat("vi-VN",{dateStyle:"short",timeStyle:"short"}).format(date)};
const money=(value)=>value===null||value===undefined?"Chưa báo giá":new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND",maximumFractionDigits:0}).format(value);
const quantity=(order)=>formatLineQuantities(order.lines)||"Chưa có sản phẩm";
const lineName=(line)=>typeof line?.name==="string"?line.name:line?.name?.vi||line?.name?.en||"Sản phẩm";
const quantityFormatter=new Intl.NumberFormat("vi-VN",{maximumFractionDigits:20});
const lineQuantity=(line)=>line?.qty??line?.quantity;
const lineQuantityLabel=(line)=>{
 const raw=lineQuantity(line),value=Number(raw);
 if(raw===null||raw===undefined||raw===""||!Number.isFinite(value))return "Chưa ghi số lượng";
 return `${quantityFormatter.format(value)} ${sellingUnitLabel(line.unit)}`.trim();
};
const inventoryReviewReasons={
 batch_allocation:"Đã phân bổ lô trà",
 retail_stock_deducted:"Có thể đã trừ kho khi đặt",
 fulfilled_reservation:"Đã xác nhận lượng giữ",
 incompatible_reservation_units:"Đơn vị giữ hàng chưa khớp",
 insufficient_reservation:"Lượng giữ chưa đủ",
 reservation_precision:"Số lẻ cần đối soát",
};
const inventoryReviewMessage=(event)=>{
 try{
  const detail=JSON.parse(event.message);
  if(event.kind==="line_quantity_inventory_review_resolved")return `Đã đối soát kho. ${detail.note}`;
  const change=`${lineName(detail.after_line)} · ${lineQuantityLabel(detail.before_line)} → ${lineQuantityLabel(detail.after_line)}`;
  const reasons=(detail.reasons||[]).map(reason=>inventoryReviewReasons[reason]).filter(Boolean);
  return reasons.length?`${change} · ${reasons.join(", ")}`:change;
 }catch{return event.kind==="line_quantity_inventory_review_resolved"?"Đã đối soát kho.":"Đã lưu thay đổi cần đối soát kho."}
};
const orderEventMessage=(event)=>{
 if(event.kind==="line_quantity_inventory_review_needed")return `Cần đối soát kho · ${inventoryReviewMessage(event)}`;
 if(event.kind==="line_quantity_inventory_review_resolved")return inventoryReviewMessage(event);
 if(event.kind==="sms_manual_action"){
  try{const detail=typeof event.message==="string"?JSON.parse(event.message):event.message;return `Yêu cầu ${detail.action==="resend"?"gửi lại":detail.action==="retry"?"thử gửi lại":detail.action==="automatic_retry"?"tự thử lại":"gửi ngay"} SMS vận đơn ${detail.tracking_code||""} qua Android. Lý do: ${detail.reason||"—"}. Xem lịch sử SMS để xác nhận kết quả.`}catch{return "Yêu cầu gửi SMS qua Android; xem lịch sử SMS để xác nhận kết quả."}
 }
 if(event.kind==="line_unit_corrected"){
  try{
   const detail=typeof event.message==="string"?JSON.parse(event.message):event.message;
   const before=detail?.before_line,after=detail?.after_line;
   if(!before||!after)return "Đã sửa đơn vị một dòng sản phẩm.";
   return `Đã sửa đơn vị ${lineName(after)}: ${before.qty} ${sellingUnitLabel(before.unit)} → ${after.qty} ${sellingUnitLabel(after.unit)}. Giữ nguyên số lượng, giá và trạng thái. Lý do: ${detail.reason||"—"}.`;
  }catch{return event.message||"Đã sửa đơn vị một dòng sản phẩm."}
 }
 if(event.kind==="line_quantity_corrected"){
  try{
   const detail=typeof event.message==="string"?JSON.parse(event.message):event.message;
   const before=detail?.before_line,after=detail?.after_line;
   if(!before||!after)return "Đã sửa số lượng một dòng sản phẩm.";
   return `Đã sửa số lượng ${lineName(after)}: ${lineQuantityLabel(before)} → ${lineQuantityLabel(after)}. Tổng đơn: ${money(detail.before?.estimated_total)} → ${money(detail.after?.estimated_total)}. Lý do: ${detail.reason||"—"}.`;
  }catch{return "Đã sửa số lượng một dòng sản phẩm."}
 }
 if(event.kind!=="line_removed")return event.message;
 try{
  const detail=typeof event.message==="string"?JSON.parse(event.message):event.message;
  const line=detail?.removed_line;
  if(!line)return "Đã xoá một dòng sản phẩm khỏi đơn.";
  return `Đã xoá ${lineName(line)} · ${line.qty} ${sellingUnitLabel(line.unit)}. Tổng đơn: ${money(detail.before?.estimated_total)} → ${money(detail.after?.estimated_total)}. Lý do: ${detail.reason||"—"}.`;
 }catch{return event.message||"Đã xoá một dòng sản phẩm khỏi đơn."}
};

async function readRepeatOrder(supabase, id, signal) {
 const query = supabase.from("orders").select("*").eq("id", id);
 const { data, error } = await (signal ? query.abortSignal(signal) : query).maybeSingle();
 if (error || !data || data.deleted_at || ["cancelled","canceled","deleted"].includes(data.status) || !data.lines?.length) throw new Error("order_unavailable");
 return data;
}

const WORKBENCH_VIEW_BY_HASH={orders:"orders",queue:"orders","sample-followups":"followups",messages:"inbox",contacts:"contacts","packing-samples":"contacts",customers:"customers"};
export default function StaffWorkbench({supabase,email,role,onLogout}){
 const [workbenchView,setWorkbenchView]=useState("orders");
 useEffect(()=>{const sync=()=>{const next=WORKBENCH_VIEW_BY_HASH[window.location.hash.slice(1)];if(next)setWorkbenchView(next)};sync();window.addEventListener("hashchange",sync);return()=>window.removeEventListener("hashchange",sync)},[]);
 const openWorkbenchView=id=>{setWorkbenchView(id);const hash={orders:"orders",followups:"sample-followups",inbox:"messages",contacts:"contacts",customers:"customers"}[id];window.history.replaceState(null,"",`${window.location.pathname}${window.location.search}#${hash}`);window.scrollTo({top:0})};
 const { allowedModules } = useStaffFeatures();
 const createOrderButtonRef=useRef(null);
 const closeNewOrder=()=>{setCreatingOrder(false);setReorderSource(null);setAssistantDraft(null);setB2bCustomer(null);requestAnimationFrame(()=>createOrderButtonRef.current?.focus())};
 const [orders,setOrders]=useState([]),[leads,setLeads]=useState([]),[samples,setSamples]=useState([]),[sessions,setSessions]=useState([]),[threads,setThreads]=useState([]),[customers,setCustomers]=useState([]),[selected,setSelected]=useState(null),[task,setTask]=useState(null),[activeThread,setActiveThread]=useState(null),[reply,setReply]=useState(""),[customer,setCustomer]=useState(null),[customerNote,setCustomerNote]=useState(""),[query,setQuery]=useState(""),[creatingOrder,setCreatingOrder]=useState(false),[reorderSource,setReorderSource]=useState(null),[reorderLoading,setReorderLoading]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{const url=new URL(window.location.href);if(url.searchParams.get("new")!=="1")return;url.searchParams.delete("new");window.history.replaceState(null,"",url.pathname+url.search+url.hash);setCreatingOrder(true)},[]);
 const [detailError,setDetailError]=useState("");
 const [assistantDraft,setAssistantDraft]=useState(null);
 const [assistantDraftError,setAssistantDraftError]=useState("");
 const [b2bCustomer,setB2bCustomer]=useState(null);
 useEffect(() => {
  if (!["admin", "manager"].includes(role)) return;
  const url = new URL(window.location.href);
  const customerId = url.searchParams.get("customer");
  if (!customerId) return;
  const controller = new AbortController();
  requestB2BWorkflow(`?customer=${encodeURIComponent(customerId)}`, { signal: controller.signal })
   .then(({ customer }) => {
    if (controller.signal.aborted) return;
    if (!customer?.is_b2b) throw new Error("invalid_customer");
    url.searchParams.delete("customer");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    setReorderSource(null);
    setAssistantDraft(null);
    setB2bCustomer(customer);
    setCreatingOrder(true);
   }).catch(() => {
    if (!controller.signal.aborted) setAssistantDraftError("Chưa mở được hồ sơ doanh nghiệp để tạo đơn. Kiểm tra phân loại khách hàng rồi mở lại phiếu từ hồ sơ.");
   });
  return () => controller.abort();
 }, [role]);
 const assistantDraftRead=useRef(false);
 useEffect(()=>{
  if(assistantDraftRead.current)return;
  assistantDraftRead.current=true;
  const url=new URL(window.location.href);
  if(url.searchParams.get("assistantDraft")!=="1")return;
  url.searchParams.delete("assistantDraft");
  window.history.replaceState(window.history.state,"",`${url.pathname}${url.search}${url.hash}`);
  try{
   const raw=window.sessionStorage.getItem(ASSISTANT_ORDER_DRAFT_KEY);
   window.sessionStorage.removeItem(ASSISTANT_ORDER_DRAFT_KEY);
   const draft=raw?normalizeAssistantOrderDraft(JSON.parse(raw)):null;
   if(!draft){setAssistantDraftError("Không tìm thấy bản nháp của trợ lý. Hãy quay lại trợ lý và mở lại phiếu.");return}
   setAssistantDraft(draft);setReorderSource(null);setCreatingOrder(true);
  }catch{setAssistantDraftError("Không mở được bản nháp của trợ lý. Hãy quay lại và thử lại.")}
 },[]);
 const [orderView,setOrderView]=useState("active");
 const [stageFilter,setStageFilter]=useState("");
 const [linkedOrder,setLinkedOrder]=useState("");
 const [linkedRecord,setLinkedRecord]=useState(null);
 useEffect(() => {
   const readStage = () => {
     const params = new URLSearchParams(window.location.search);
     const stage = params.get("stage");
     setLinkedOrder(params.get("order") || "");
     const valid = ORDER_STAGE_IDS.includes(stage);
     setStageFilter(valid ? stage : "");
   };
   readStage();
   window.addEventListener("popstate", readStage);
   return () => window.removeEventListener("popstate", readStage);
 }, []);
 useEffect(() => {
   if (!linkedOrder || orders.some(order => order.id === linkedOrder)) return;
   let active = true;
   supabase.from("orders").select("*").eq("id", linkedOrder).maybeSingle().then(({ data }) => {
     if (active) setLinkedRecord(data ? fromOrderRow(data) : null);
   });
   return () => { active = false; };
 }, [supabase, linkedOrder, orders]);
 const changeOrderView = (view) => {
   setOrderView(view);
   if (!stageFilter && !linkedOrder) return;
   setStageFilter("");
   setLinkedOrder("");
   const url = new URL(window.location.href);
   url.searchParams.delete("stage");
   url.searchParams.delete("order");
   window.history.replaceState(null, "", url);
 };
 const [flowBlock,setFlowBlock]=useState(null);
 const [smsSaving,setSmsSaving]=useState(false);
 const smsBusy=useRef(false),selectedOrderId=useRef(null);
 const detailRead = useRef(null);
 useEffect(() => {
   selectedOrderId.current = selected?.id || null;
   return () => {
     if (detailRead.current?.orderId === selected?.id) detailRead.current?.controller.abort();
   };
 }, [selected?.id]);
 const [dataFailure,setDataFailure]=useState(false);
 const [orderEvents,setOrderEvents]=useState([]),[orderCosts,setOrderCosts]=useState([]),[orderReceivable,setOrderReceivable]=useState(null),[trackingSms,setTrackingSms]=useState(null),[smsHistory,setSmsHistory]=useState({items:[],unavailable:false}),[detailLoading,setDetailLoading]=useState(false),[flowSaving,setFlowSaving]=useState(false),[healthDraft,setHealthDraft]=useState("on_track"),[waitingDraft,setWaitingDraft]=useState("us"),[healthNoteDraft,setHealthNoteDraft]=useState(""),[trackingDraft,setTrackingDraft]=useState(""),[carrierDraft,setCarrierDraft]=useState("");
 const [loadedOnce,setLoadedOnce]=useState(false);
 const load=useCallback(async()=>{setLoading(true);setError("");try{const [o,l,s,t,h,c]=await Promise.all([supabase.from("orders").select("*").order("ts",{ascending:false}),supabase.from("leads").select("*").order("ts",{ascending:false}),supabase.from("sample_requests").select("*").order("ts",{ascending:false}),supabase.from("tea_sessions").select("*").order("date",{ascending:true}),supabase.from("support_threads").select("*").order("created_at",{ascending:false}),supabase.rpc("customer_profiles_summary")]);const failed=[o,l,s,t,h,c].find(r=>r.error);if(failed)throw new Error("incomplete_load");setDataFailure(false);setLoadedOnce(true);if(!o.error)setOrders((o.data||[]).map(fromOrderRow));if(!l.error)setLeads(l.data||[]);if(!s.error)setSamples(s.data||[]);if(!t.error)setSessions(t.data||[]);if(!h.error)setThreads((h.data||[]).map(fromThreadRow));if(!c.error)setCustomers(Array.isArray(c.data)?c.data:[]); }catch{setDataFailure(true)}finally{setLoading(false)}},[supabase]);
 useEffect(()=>{load()},[load]);
 const openOrders=orders.filter(o=>o.stage!=="completed"),unreadOrders=openOrders.filter(o=>o.unread),newLeads=leads.filter(l=>l.unread),newSamples=samples.filter(s=>s.unread||s.status==="new"),pendingSessions=sessions.filter(s=>s.status==="pending"),unreadThreads=threads.filter(thread=>thread.unreadForAdmin&&thread.messages.length>0);
 const queue=useMemo(()=>[
  ...unreadThreads.map(thread=>({kind:"message",id:thread.id,ts:thread.messages.at(-1)?.ts,title:thread.customerName,detail:thread.messages.at(-1)?.text||"Tin nhắn mới",record:thread,priority:1})),
  ...unreadOrders.map(o=>({kind:"order",id:o.id,ts:o.ts,title:o.customerName,detail:`${orderStageMeta(o.stage).label} · ${quantity(o)}`,record:o,priority:2})),
  ...newSamples.map(s=>({kind:"sample",id:s.id,ts:s.ts,title:s.store_name,detail:`Mẫu ${s.pack} · ${s.phone}`,record:s,priority:3})),
  ...newLeads.map(l=>({kind:"lead",id:l.id,ts:l.ts,title:l.business_name||l.name,detail:l.interest,record:l,priority:4})),
  ...pendingSessions.map(s=>({kind:"session",id:s.id,ts:`${s.date}T${s.session_time||"00:00"}`,title:s.customer_name,detail:`${s.date} · ${(s.session_time||"").slice(0,5)}`,record:s,priority:5})),
 ].sort((a,b)=>a.priority-b.priority||new Date(a.ts)-new Date(b.ts)),[unreadThreads,unreadOrders,newSamples,newLeads,pendingSessions]);
 const orderViews=[{id:"active",label:"Đang xử lý",count:openOrders.length},{id:"completed",label:"Đã hoàn tất",count:orders.length-openOrders.length},{id:"all",label:"Tất cả",count:orders.length}];
 const visibleOrders=linkedRecord?.id===linkedOrder&&!orders.some(order=>order.id===linkedOrder)?[linkedRecord,...orders]:orders;
 const filtered=visibleOrders.filter(o=>(linkedOrder?o.id===linkedOrder:stageFilter?o.stage===stageFilter:orderView==="all"||(orderView==="completed"?o.stage==="completed":o.stage!=="completed"))&&`${o.id} ${o.customerName} ${o.contact}`.toLowerCase().includes(query.trim().toLowerCase()));
 const customerStats=useMemo(()=>customer?customerOrderStats(customer.detail?.history||[],orders):null,[customer,orders]);
 const ageLabel=(days)=>days===null?"Chưa rõ":days===0?"Hôm nay":`${days} ngày trước`;
 const staffRequest=useCallback(async(orderId,{method="GET",body,signal}={})=>{const {data:{session}}=await supabase.auth.getSession();if(!session?.access_token)throw new Error("not_authenticated");const response=await fetch(`/api/staff/orders/${encodeURIComponent(orderId)}`,{method,signal,headers:{Authorization:`Bearer ${session.access_token}`,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined});const result=await response.json();if(!response.ok){const error=new Error(result.error||`order_request_${response.status}`);error.procedureRunId=result.procedureRunId;throw error}return result},[supabase]);
 const costRequest=useCallback(async(orderId,{method="POST",body}={})=>{const {data:{session}}=await supabase.auth.getSession();if(!session?.access_token)throw new Error("not_authenticated");const response=await fetch(`/api/staff/orders/${encodeURIComponent(orderId)}/costs`,{method,headers:{Authorization:`Bearer ${session.access_token}`,"Content-Type":"application/json"},body:JSON.stringify(body||{})});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||`cost_request_${response.status}`);return result},[supabase]);
 const loadEvents = useCallback(async orderId => {
   if (orderId !== selectedOrderId.current) return;
   detailRead.current?.controller.abort();
   const controller = new AbortController();
   detailRead.current = { orderId, controller };
   setDetailLoading(true);
   setDetailError("");
   try {
     const result = await staffRequest(orderId, { signal: controller.signal });
     if (controller.signal.aborted) return;
     setOrderEvents(result.events || []);
     setOrderCosts(result.costs || []);
     setOrderReceivable(result.receivable || null);
     setTrackingSms(result.trackingSms || null);
     setSmsHistory(result.smsHistory || { items: [], unavailable: true });
   } catch {
     if (controller.signal.aborted) return;
     setOrderEvents([]);
     setOrderCosts([]);
     setOrderReceivable(null);
     setTrackingSms(null);
     setSmsHistory({ items: [], unavailable: true });
     setDetailError("Chưa tải được lịch sử, chi phí và thanh toán của đơn.");
   } finally {
     if (!controller.signal.aborted) setDetailLoading(false);
   }
 }, [staffRequest]);
 const orderSmsAction=async(body)=>{
  if(!selected||smsBusy.current||flowSaving)throw new Error("already_processing");
  const orderId=selected.id;smsBusy.current=true;setSmsSaving(true);
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw new Error("not_authenticated");
   const response=await fetch(`/api/staff/orders/${encodeURIComponent(orderId)}/sms`,{method:"POST",headers:{Authorization:`Bearer ${session.access_token}`,"Content-Type":"application/json"},body:JSON.stringify(body)});
   const result=await response.json().catch(()=>({}));
   if(selectedOrderId.current===orderId){
    if(Object.hasOwn(result,"trackingSms"))setTrackingSms(result.trackingSms||null);
    if(Object.hasOwn(result,"smsHistory"))setSmsHistory(result.smsHistory||{items:[],unavailable:true});
    if(Array.isArray(result.events))setOrderEvents(result.events);
   }
   if(!response.ok)throw new Error(result.error||"sms_request_failed");
   return result;
  }catch(error){
   if(error instanceof TypeError)throw new Error("sms_result_uncertain");
   throw error;
  }finally{smsBusy.current=false;setSmsSaving(false)}
 };
 const selectOrder=async(order)=>{selectedOrderId.current=order.id;setOrderCosts([]);setOrderReceivable(null);setTask(null);setActiveThread(null);setCustomer(null);setFlowBlock(null);const next=order.unread?{...order,unread:false}:order;setSelected(next);setHealthDraft(next.health||"on_track");setWaitingDraft(next.waitingOn||"us");setHealthNoteDraft(next.healthNote||"");setTrackingDraft(next.trackingCode||"");setCarrierDraft(next.shippingCarrier||"");setOrderEvents([]);setTrackingSms(null);setSmsHistory({items:[],unavailable:false});loadEvents(next.id);if(order.unread){await supabase.from("orders").update({unread:false}).eq("id",order.id);setOrders(current=>current.map(o=>o.id===order.id?{...o,unread:false}:o))}};
 const openedOrderLink=useRef("");
 useEffect(()=>{
  if (!linkedOrder) { openedOrderLink.current = ""; return; }
  if (loading || openedOrderLink.current === linkedOrder) return;
  const order = orders.find(item => item.id === linkedOrder) || (linkedRecord?.id === linkedOrder ? linkedRecord : null);
  if(!order)return;
  openedOrderLink.current = linkedOrder;
  selectOrder(order);
 },[loading, orders, linkedOrder, linkedRecord]);
 const openThread=async(thread)=>{setWorkbenchView("inbox");setSelected(null);setTask(null);setCustomer(null);setActiveThread(thread);if(thread.unreadForAdmin){await supabase.from("support_threads").update({unread_for_admin:false}).eq("id",thread.id);const next={...thread,unreadForAdmin:false};setThreads(current=>current.map(item=>item.id===thread.id?next:item));setActiveThread(next)}};
 const openTask=(item)=>{if(item.kind==="order"){selectOrder(item.record);return}if(item.kind==="message"){openThread(item.record);return}setActiveThread(null);setCustomer(null);setSelected(null);setTask(item)};
 const updateOrderFlow=async(patch)=>{
  if(!selected||flowSaving)return false;
  setFlowSaving(true);setError("");
  if(!patch.forceShipReason)setFlowBlock(null);
  try{
   const result=await staffRequest(selected.id,{method:"PATCH",body:patch});
   const next=fromOrderRow(result.order);
   setOrders(current=>current.map(order=>order.id===next.id?next:order));
   setSelected(next);setFlowBlock(null);
   if(result.events===null)await loadEvents(next.id);
   else setOrderEvents(result.events||[]);
   if(Object.hasOwn(result,"receivable"))setOrderReceivable(result.receivable||null);
   if(Object.hasOwn(result,"costs"))setOrderCosts(result.costs||[]);
   if(Object.hasOwn(result,"trackingSms"))setTrackingSms(result.trackingSms||null);
   if(Object.hasOwn(result,"smsHistory"))setSmsHistory(result.smsHistory||{items:[],unavailable:true});
   setHealthDraft(next.health);setWaitingDraft(next.waitingOn||"us");setHealthNoteDraft(next.healthNote||"");
   setTrackingDraft(next.trackingCode||"");setCarrierDraft(next.shippingCarrier||"");
   return true;
  }catch(error){
   if(error.message==="procedure_preflight_incomplete"){
    setFlowBlock({runId:error.procedureRunId||null});return false;
   }
   const messages={
    receivable_exists:"Đơn đã có yêu cầu thanh toán. Nếu tạo nhầm và chưa nhận tiền, hãy hủy yêu cầu trong mục Thanh toán của đơn để sửa giá.",
    order_lines_changed:"Sản phẩm trong đơn đã được người khác thay đổi. Đã tải lại đơn; kiểm tra lại dòng sản phẩm trước khi xác nhận.",
    last_order_line:"Đơn phải còn ít nhất một sản phẩm. Không thể xoá dòng cuối cùng.",
    invalid_order_lines:"Dữ liệu sản phẩm, giá hoặc khoản điều chỉnh chưa được đối soát. Kiểm tra lại các dòng trước khi lưu.",
    line_removal_payment_conflict:"Chưa thể xoá dòng vì tổng mới hoặc yêu cầu thanh toán không khớp số tiền đã thu. Cần đối soát thanh toán trước khi thử lại.",
    invalid_line_index:"Dòng sản phẩm này không còn trong đơn. Tải lại đơn và chọn lại sản phẩm.",
    invalid_line_removal:"Thông tin xoá dòng chưa hợp lệ. Tải lại đơn và chọn dòng cần xoá.",
    line_removal_reason_required:"Ghi lý do xoá dòng từ 5 đến 1.000 ký tự.",
    line_removal_reload_failed:"Dòng có thể đã được xoá. Tải lại đơn để kiểm tra trước khi thao tác tiếp.",
    line_removal_failed:"Chưa xoá được dòng sản phẩm. Hãy thử lại.",
    invalid_line_unit_correction:"Thông tin sửa đơn vị chưa hợp lệ. Tải lại đơn và kiểm tra sản phẩm.",
    invalid_line_unit:"Chọn đơn vị hợp lệ cho sản phẩm.",
    line_unit_reason_required:"Ghi lý do sửa đơn vị từ 5 đến 1.000 ký tự.",
    invalid_line_quantity:patch.correctLineQuantity?"Số lượng chưa hợp lệ với đơn vị hiện tại. Kiểm tra số thập phân hoặc số lượng đóng gói.":"Số lượng viên, bánh hoặc gói phải là số nguyên. Thao tác này giữ số lượng cũ nên chưa thể đổi sang đơn vị đã chọn.",
    line_unit_unchanged:"Đơn vị đã giống lựa chọn hiện tại. Chọn đơn vị mới hoặc giữ nguyên.",
    line_unit_correction_failed:"Chưa lưu được đơn vị. Hãy thử lại.",
    line_unit_correction_reload_failed:"Đơn vị có thể đã được sửa. Tải lại đơn để kiểm tra trước khi thao tác tiếp.",
    invalid_external_vehicle:"Kiểm tra số liên lạc và biển số. Hai ô đều có thể để trống.",
    invalid_line_quantity_correction:"Thông tin sửa số lượng chưa hợp lệ. Tải lại đơn và chọn dòng sản phẩm.",
    line_quantity_reason_required:"Ghi lý do sửa số lượng từ 5 đến 1.000 ký tự.",
    line_quantity_unchanged:"Số lượng mới trùng với số lượng đã lưu.",
    line_quantity_stage_locked:"Chỉ sửa số lượng khi đơn đang xử lý và chưa chuyển giao.",
    line_quantity_payment_locked:"Đơn đã có yêu cầu thanh toán hoặc đã ghi nhận tiền. Đối soát thanh toán trước khi thử lại.",
    line_quantity_documents_locked:"Đơn có chứng từ đã ký hoặc đã phát hành. Kiểm tra hồ sơ chứng từ trước khi sửa số lượng.",
    line_quantity_inventory_review_changed:"Đơn có cập nhật về kho. Kiểm tra lại các thay đổi trước khi xác nhận.",
    line_quantity_inventory_review_note_required:"Nhập ghi chú đối soát từ 5 đến 1.000 ký tự.",
    line_quantity_inventory_review_failed:"Chưa xác nhận được việc đối soát. Tải lại đơn để kiểm tra.",
    line_quantity_inventory_locked:"Đơn đã trừ tồn kho, phân bổ lô trà hoặc có lượng giữ không khớp. Kiểm tra kho trước khi sửa số lượng.",
    line_quantity_procedure_locked:"Đơn đã ghi nhận bước kiểm tra đóng gói hoặc vận chuyển. Kiểm tra quy trình trước khi sửa số lượng.",
    line_quantity_correction_failed:"Chưa lưu được số lượng. Hãy thử lại.",
    line_quantity_correction_reload_failed:"Số lượng có thể đã được sửa. Tải lại đơn để kiểm tra trước khi thao tác tiếp.",
    force_reason_required:"Ghi lý do rõ ràng, ít nhất 10 ký tự.",
    order_not_ready_for_force_shipping:"Chỉ có thể Force off cho đơn sỉ chưa hoàn tất. Tải lại đơn để kiểm tra trạng thái.",
    procedure_run_not_active:"Đơn không có quy trình còn hoạt động. Tải lại đơn để kiểm tra.",
    force_ship_reload_failed:"Đơn có thể đã được chuyển. Tải lại sổ đơn hàng để kiểm tra trước khi thao tác tiếp.",
    force_ship_failed:"Chưa chuyển được đơn. Không có thay đổi nào được lưu; hãy thử lại.",
   };
   if(error.message==="line_quantity_inventory_review_changed")await loadEvents(selected.id);
   if(error.message==="order_lines_changed"){
    const {data,error:reloadError}=await supabase.from("orders").select("*").eq("id",selected.id).maybeSingle();
    if(!reloadError&&data){
     const next=fromOrderRow(data);
     setOrders(current=>current.map(order=>order.id===next.id?next:order));setSelected(next);
     setHealthDraft(next.health);setWaitingDraft(next.waitingOn||"us");setHealthNoteDraft(next.healthNote||"");
     setTrackingDraft(next.trackingCode||"");setCarrierDraft(next.shippingCarrier||"");
     await loadEvents(next.id);
    }else{
     setError("Sản phẩm trong đơn đã thay đổi. Chưa tải lại được đơn; đóng chi tiết và tải lại Order Book trước khi sửa tiếp.");return false;
    }
   }
   setError(messages[error.message]||"Chưa cập nhật được đơn. Hãy thử lại.");
   return false;
  }finally{setFlowSaving(false)}
 };
 const issueOrderReceivable=async()=>{if(!selected||flowSaving||Number(selected.estimatedTotal)<=0)return false;setFlowSaving(true);setError("");const today=new Date().toISOString().slice(0,10);const {error:issueError}=await supabase.rpc("issue_receivable",{p_order_id:selected.id,p_invoice_number:`TT-${selected.id}`,p_issued_at:today,p_due_at:null,p_payment_terms:"Chuyển khoản theo mã QR hoặc thông tin tài khoản trên trang đơn hàng.",p_note:"Yêu cầu thanh toán tạo từ trang điều phối đơn."});setFlowSaving(false);if(issueError){await loadEvents(selected.id);setError("Chưa mở được theo dõi thanh toán. Kiểm tra tổng đơn hoặc yêu cầu thanh toán đã có trước đó.");return false}await loadEvents(selected.id);return true};
 const voidOrderReceivable=async()=>{
  if(!selected||!orderReceivable||flowSaving)return false;
  setFlowSaving(true);setError("");
  try{
   const {error:cancelError}=await supabase.rpc("void_unpaid_receivable",{p_order_id:selected.id,p_receivable_id:orderReceivable.id,p_updated_at:orderReceivable.updated_at});
   if(cancelError)throw cancelError;
   await loadEvents(selected.id);return true;
  }catch(error){setError(error.message?.includes("receivable_has_payments")?"Yêu cầu đã có khoản thu, không thể hủy. Cần đối soát khoản tiền đã nhận.":error.code==="PGRST202"?"Chức năng hủy chưa được cài đặt trên cơ sở dữ liệu.":"Chưa xác nhận hủy thành công. Hãy tải lại chi tiết đơn để kiểm tra.");await loadEvents(selected.id);return false}
  finally{setFlowSaving(false)}
 };
 const recordOrderPayment=async(amount)=>{if(!selected||!orderReceivable||flowSaving)return false;setFlowSaving(true);setError("");const {error:paymentError}=await supabase.rpc("record_receivable_payment",{p_receivable_id:orderReceivable.id,p_amount:Number(amount),p_method:selected.paymentMethod==="cash"?"cash":"bank_transfer",p_reference:"",p_note:"Ghi nhận tại trang điều phối đơn.",p_actor:email});setFlowSaving(false);if(paymentError){setError("Chưa ghi nhận được khoản thanh toán. Số tiền không được vượt phần còn lại.");return false}await loadEvents(selected.id);return true};
 const addOrderCost=async(payload)=>{if(!selected)return false;setError("");try{const result=await costRequest(selected.id,{body:payload});setOrderCosts(current=>[result.cost,...current]);loadEvents(selected.id);return true}catch{setError("Chưa lưu được chi phí của đơn. Kiểm tra nội dung và số tiền.");return false}};
 const syncOrderCosts=async()=>{if(!selected)return false;setError("");try{const result=await costRequest(selected.id,{method:"PUT"});setOrderCosts(result.costs||[]);loadEvents(selected.id);return true}catch(error){setError(error.message==="material_migration_required"?"Chưa có sổ định mức vật tư. Cần áp dụng migration 0052.":"Chưa đồng bộ được chi phí từ định mức.");return false}};
 const deleteOrderCost=async(costId)=>{if(!selected)return false;setError("");try{await costRequest(selected.id,{method:"DELETE",body:{costId}});setOrderCosts(current=>current.filter(item=>item.id!==costId));loadEvents(selected.id);return true}catch(error){setError(error.message==="classified_expense"?"Khoản này đã được phân loại vào ngân sách nên không thể xóa tại đơn.":"Chưa xóa được chi phí của đơn.");return false}};
 const acknowledgeLead=async(lead)=>{const {error:updateError}=await supabase.from("leads").update({unread:false}).eq("id",lead.id);if(updateError){setError("Chưa cập nhật được lead.");return}setLeads(current=>current.map(item=>item.id===lead.id?{...item,unread:false}:item))};
 const [sampleLimit, setSampleLimit] = useState(8);
 const recentSamples = samples.filter(sample => sample.status !== "new").slice(0,8);
 const packingSamples = samples.filter(sample => sample.status === "new");
 function updateSample(current) {
   setSamples(items => items.map(item => item.id === current.id ? {...item, ...current} : item));
   setTask(item => item?.kind === "sample" && item.id === current.id
     ? {...item, record: {...item.record, ...current}} : item);
 }

 const confirmSession=async(session)=>{const {error:updateError}=await supabase.from("tea_sessions").update({status:"confirmed"}).eq("id",session.id);if(updateError){setError("Chưa xác nhận được lịch trà.");return}setSessions(current=>current.map(item=>item.id===session.id?{...item,status:"confirmed"}:item))};
 const sendReply=async(event)=>{event.preventDefault();if(!activeThread||!reply.trim())return;const nextMessages=[...activeThread.messages,{from:"admin",text:reply.trim(),ts:new Date().toISOString()}];const {error:updateError}=await supabase.from("support_threads").update({messages:nextMessages,unread_for_admin:false}).eq("id",activeThread.id);if(updateError){setError("Chưa gửi được phản hồi.");return}const next={...activeThread,messages:nextMessages,unreadForAdmin:false};setThreads(current=>current.map(item=>item.id===next.id?next:item));setActiveThread(next);setReply("")};
 const openCustomer=async(profile)=>{setSelected(null);setTask(null);setActiveThread(null);const {data,error:detailError}=await supabase.rpc("customer_detail",{p_contact:profile.contact});if(detailError){setError("Chưa tải được hồ sơ khách hàng.");return}setCustomer({...profile,detail:data});setCustomerNote(data?.note||"")};
 const openRepeatDraft = useCallback(order => {
  setB2bCustomer(null);setAssistantDraft(null);setReorderSource(fromOrderRow(order));
  setCustomer(null);setSelected(null);setCreatingOrder(true);
 }, []);
 useEffect(() => {
  const url = new URL(window.location.href);
  const id = url.searchParams.get("reorder");
  if (!id || url.searchParams.has("customer") || url.searchParams.has("assistantDraft")) return;
  const controller = new AbortController();
  async function readSource() {
   try {
    const row = await readRepeatOrder(supabase, id, controller.signal);
    if (!controller.signal.aborted) openRepeatDraft(row);
   } catch {
    if (!controller.signal.aborted) setAssistantDraftError("Chưa mở được đơn gốc. Quay lại hồ sơ khách để chọn đơn khác.");
   } finally {
    if (!controller.signal.aborted) {
     const current = new URL(window.location.href);
     if (current.searchParams.get("reorder") === id) {
      current.searchParams.delete("reorder");
      window.history.replaceState(window.history.state, "", current);
     }
    }
   }
  }
  readSource();
  return () => controller.abort();
 }, [supabase, openRepeatDraft]);
 const startReorder=async(orderId,expectedContact=null)=>{
  if(reorderLoading)return;
  setReorderLoading(true);setError("");
  try{
   const data = await readRepeatOrder(supabase, orderId);
   if(expectedContact&&data.contact?.trim().toLowerCase()!==expectedContact.trim().toLowerCase())throw new Error("customer_mismatch");
   openRepeatDraft(data);
  }catch{setError("Chưa mở được đơn cũ để đặt lại. Tải lại trang và thử lại.")}
  finally{setReorderLoading(false)}
 };
 const saveCustomerNote=async()=>{if(!customer)return;const {error:noteError}=await supabase.rpc("save_customer_note",{p_contact:customer.contact,p_note:customerNote,p_by:email});if(noteError){setError("Chưa lưu được ghi chú khách hàng.");return}setCustomer(current=>({...current,detail:{...current.detail,note:customerNote}}))};
 const deleteMistaken = async (confirmation) => {
  if(!selected || flowSaving)return {error:"Đơn đang được cập nhật."};
  setFlowSaving(true);
  try {
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)return {error:"Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại."};
   const response=await fetch(`/api/staff/orders/${encodeURIComponent(selected.id)}`,{method:"DELETE",headers:{Authorization:`Bearer ${session.access_token}`,"Content-Type":"application/json"},body:JSON.stringify({confirmation})});
   const result=await response.json();
   if(!response.ok)return {error:({linked_records:"Đơn có công nợ, chi phí, kho, báo giá hoặc thưởng giới thiệu liên quan. Không thể xoá tại đây.",order_in_progress:"Đơn đã sang bước chuẩn bị hoặc giao hàng. Không thể xoá như đơn nhập nhầm.",confirmation_required:"Nhập đúng mã đơn để xác nhận.",not_found:"Đơn không còn tồn tại. Hãy tải lại danh sách."})[result.error]||"Chưa xoá được đơn. Hãy tải lại danh sách để kiểm tra trước khi thử lại."};
   setOrders(current=>current.filter(order=>order.id!==selected.id));setSelected(null);await load();return {ok:true};
  }catch{return {error:"Chưa xác nhận được kết quả xoá. Hãy tải lại danh sách trước khi thử lại."}}
  finally{setFlowSaving(false)}
 };
 const orderCreated=async(order,{reorderLinkFailed=false}={})=>{
  const customerId = b2bCustomer?.id;
  changeOrderView("active");
  setQuery("");
  setOrders(current=>[order,...current.filter(item=>item.id!==order.id)]);
  setCreatingOrder(false);
  setReorderSource(null);
  setAssistantDraft(null);
  setB2bCustomer(null);
  let customerLinkFailed = false;
  if (customerId) {
   try { await requestB2BWorkflow("", { body: { orderId: order.id, customerId } }); }
   catch { customerLinkFailed = true; }
  }
  notifyHouse("orders",order.id);
  try { await staffRequest(order.id,{method:"POST"}); } catch {}
  await selectOrder(order);
  const refreshed=await supabase.rpc("customer_profiles_summary");
  if(!refreshed.error&&Array.isArray(refreshed.data))setCustomers(refreshed.data);
  if (customerLinkFailed) setError("Đơn đã tạo. Kiểm tra và nối hồ sơ khách trong mục Hồ sơ đơn B2B.");
  else if(reorderLinkFailed)setError("Đơn đã được tạo, nhưng chưa lưu được liên kết với đơn cũ. Kiểm tra lại hồ sơ khách hàng.");
  requestAnimationFrame(()=>document.querySelector("#orders")?.scrollIntoView({behavior:"smooth",block:"start"}));
 };
 const initialAnchorHandled = useRef(false);
 useEffect(() => {
   if (loading || dataFailure || initialAnchorHandled.current) return;
   initialAnchorHandled.current = true;
   const anchor = window.location.hash.slice(1);
   if (["orders", "sample-followups", "contacts", "packing-samples"].includes(anchor)) document.getElementById(anchor)?.scrollIntoView({ block: "start" });
 }, [loading, dataFailure]);
 const cards=[{label:"Cần xử lý",value:queue.length,icon:ClipboardList},{label:"Đơn đang mở",value:openOrders.length,icon:PackageCheck},{label:"Tin chưa đọc",value:unreadThreads.length,icon:MessageSquare},{label:"Lịch trà chờ",value:pendingSessions.length,icon:Calendar}];
 if(dataFailure)return <LoadFailure onRetry={load} loading={loading} title="Chưa tải được bàn đơn hàng"/>;
 if(!loadedOnce)return <main><LoadingPanel label="Đang tải sổ đơn hàng…"/></main>;
 const views=[["orders","Đơn hàng",queue.length],["followups","Hỏi thăm mẫu",null],["inbox","Hộp thư",unreadThreads.length],["contacts","Lead & lịch trà",newLeads.length+pendingSessions.length],["customers","Khách hàng",null]];
 return <main className={styles.shell}>
  <ScreenBar area="Bán hàng" title="Đơn hàng" onRefresh={load} loading={loading}/>
  <nav className={styles.viewTabs} aria-label="Khu vực trong bàn đơn hàng">{views.map(([id,label,count])=><button key={id} type="button" aria-current={workbenchView===id?"page":undefined} onClick={()=>openWorkbenchView(id)}>{label}{count?<span>{count}</span>:null}</button>)}</nav>
  <section className={styles.workspace} data-view={workbenchView}>
   {error&&<p className={styles.error} role="alert">{error}</p>}{assistantDraftError&&<p className={styles.error} role="alert">{assistantDraftError}</p>}

   <section className={styles.board} id="queue"><header><div><p>Hàng đợi chung</p><h2>Việc cần xử lý</h2></div><span>{queue.length} mục</span></header>{queue.length?<div className={styles.queue}>{queue.slice(0,12).map(item=><button key={`${item.kind}-${item.id}`} onClick={()=>openTask(item)}><span className={styles.kind}>{{message:"Tin nhắn",order:"Đơn hàng",sample:"Mẫu thử",lead:"Khách mới",session:"Lịch trà"}[item.kind]}</span><span><b>{item.title}</b><small>{item.detail}</small></span><time>{dateTime(item.ts)}</time><ChevronRight/></button>)}</div>:<div className={styles.clear}><PackageCheck/><h3>Hàng đợi đã sạch.</h3><p>Không có đơn, mẫu, lead hoặc lịch trà mới đang chờ.</p></div>}</section>
   <section className={styles.metrics}>{cards.map(({label,value,icon:Icon})=><article key={label}><Icon/><span>{label}</span><b>{value}</b></article>)}</section>
   <section className={styles.orders} id="orders"><header><div><p>Sổ đơn hàng</p><h2>{linkedOrder?"Đơn liên kết":stageFilter?orderStageMeta(stageFilter).label:orderView==="active"?"Đơn đang xử lý":orderView==="completed"?"Đơn đã hoàn tất":"Tất cả đơn hàng"}</h2></div><div className={styles.orderTools}><label><Search/><input aria-label="Tìm đơn hàng" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm tên, liên hệ, mã đơn"/></label><button ref={createOrderButtonRef} className={styles.createOrder} onClick={()=>{setAssistantDraft(null);setReorderSource(null);setCreatingOrder(true)}} title="Mở phiếu tạo đơn; bạn sẽ kiểm tra lại trước khi đơn được lưu."><Plus/>Tạo đơn</button></div></header><div className={styles.orderFilters} role="group" aria-label="Lọc đơn hàng theo tiến độ">{orderViews.map(view=><button key={view.id} type="button" aria-pressed={!linkedOrder&&!stageFilter&&orderView===view.id} onClick={()=>changeOrderView(view.id)}>{view.label}<span>{view.count}</span></button>)}</div><p className={styles.orderHint}>Đơn hoàn tất được lưu trong mục Đã hoàn tất và hồ sơ khách hàng.</p><div className={styles.orderList}>{!filtered.length&&<div className={styles.clear}><PackageCheck/><h3>{(query.trim()||stageFilter||linkedOrder)?"Không có đơn phù hợp.":orderView==="active"?"Không còn đơn đang xử lý.":orderView==="completed"?"Chưa có đơn hoàn tất.":"Chưa có đơn hàng."}</h3><p>{(query.trim()||stageFilter||linkedOrder)?"Chọn Tất cả để xem đơn ở các chặng khác.":orderView==="active"?"Bạn có thể xem lại đơn đã xong trong mục Đã hoàn tất.":"Đơn sẽ xuất hiện tại đây khi được cập nhật."}</p></div>}{filtered.map(order=><button key={order.id} onClick={()=>selectOrder(order)} className={selected?.id===order.id?styles.selected:""}><span><b>{order.customerName}</b><small>{order.id} · {quantity(order)}</small></span><span>{money(order.estimatedTotal)}</span><span className={styles.orderState} data-status={order.status}><b>{orderStageMeta(order.stage).shortLabel}</b><small data-health={order.health}>{ORDER_HEALTH.find(item=>item.id===order.health)?.shortLabel||"Đúng tiến độ"}</small></span><ChevronRight/></button>)}</div></section>
   <SampleFollowups supabase={supabase} role={role}/>
   <section className={styles.inbox} id="messages"><header><div><p>House inbox</p><h2>Đối thoại với khách</h2></div><span>{unreadThreads.length} chưa đọc</span></header><div className={styles.inboxGrid}><div className={styles.threadList}>{threads.length?threads.map(thread=><button key={thread.id} onClick={()=>openThread(thread)} className={activeThread?.id===thread.id?styles.selected:""}><span><b>{thread.customerName}</b><small>{thread.messages.at(-1)?.text||"Chưa có tin nhắn"}</small></span>{thread.unreadForAdmin&&<i>Mới</i>}</button>):<p>Chưa có cuộc trò chuyện.</p>}</div>{activeThread?<div className={styles.chat}><header><b>{activeThread.customerName}</b><small>{activeThread.role}</small></header><div>{activeThread.messages.map((message,index)=><article key={`${message.ts}-${index}`} data-from={message.from}><span>{message.text}</span><time>{dateTime(message.ts)}</time></article>)}</div><form onSubmit={sendReply}><textarea value={reply} onChange={event=>setReply(event.target.value)} placeholder="Viết phản hồi…"/><button disabled={!reply.trim()} aria-label="Gửi phản hồi"><Send/></button></form></div>:<div className={styles.noThread}><MessageSquare/><p>Chọn một cuộc trò chuyện để đọc và trả lời.</p></div>}</div></section>
   <section className={styles.relationships} id="contacts"><header><div><p>Relationship desk</p><h2>Lead, mẫu thử và lịch trà</h2></div><span>Hành động nhanh, không rời hàng đợi</span></header><div className={styles.relationshipGrid}>
    <article><header><Users/><span><b>Lead mới</b><small>{newLeads.length} cần liên hệ</small></span></header><div>{leads.slice(0,8).map(lead=><section key={lead.id}><span><b>{lead.business_name||lead.name}</b><small>{lead.contact} · {lead.interest}</small></span>{lead.unread?<button onClick={()=>acknowledgeLead(lead)}>Đã liên hệ</button>:<i>Đã nhận</i>}</section>)}</div></article>
    <article id="packing-samples"><header><PackageCheck/><span><b>Mẫu chờ bàn giao</b><small>{packingSamples.length} yêu cầu</small></span></header>
      <div>{packingSamples.slice(0,sampleLimit).map(sample=><section key={sample.id}><span><b>{sample.store_name}</b><small>{sample.pack} · {sample.phone}</small></span><button onClick={()=>openTask({kind:"sample",id:sample.id,ts:sample.ts,title:sample.store_name,detail:sample.pack,record:sample})}>Xem phiếu</button></section>)}
      {!packingSamples.length && <p>Không còn mẫu chờ bàn giao.</p>}
      {packingSamples.length > sampleLimit && <button onClick={()=>setSampleLimit(limit=>limit+8)}>Xem thêm mẫu</button>}
      {recentSamples.length > 0 && <details><summary>Mẫu đã xử lý gần đây</summary>
        {recentSamples.map(sample=><section key={sample.id}><span><b>{sample.store_name}</b><small>{sample.pack} · {sample.phone}</small></span><i>{{sent:"Đã bàn giao",declined:"Đã từ chối",converted:"Đã mua hàng"}[sample.status] || sample.status}</i></section>)}
      </details>}</div>
    </article>
    <article><header><Calendar/><span><b>Lịch trà</b><small>{pendingSessions.length} chờ xác nhận</small></span></header><div>{sessions.slice(0,8).map(session=><section key={session.id}><span><b>{session.customer_name}</b><small>{session.date} · {(session.session_time||"").slice(0,5)}</small></span>{session.status==="pending"?<button onClick={()=>confirmSession(session)}>Xác nhận</button>:<i>{session.status}</i>}</section>)}</div></article>
   </div></section>
   <section className={styles.customers} id="customers"><header><div><p>Customer memory</p><h2>Lịch sử khách hàng</h2></div><span>{customers.length} hồ sơ</span></header><div>{customers.slice(0,20).map(profile=><button key={profile.contact_key} onClick={()=>openCustomer(profile)}><span><b>{profile.customer_name}</b><small>{profile.contact}</small><small>Đơn cuối: {ageLabel(daysSinceOrder(profile.last_order))}</small></span><span>{profile.order_count} đơn</span><span>{money(profile.total_spent)}</span><ChevronRight/></button>)}</div></section>
  </section>
  {selected&&<OrderDetail key={selected.id}
   actionError={error} onDelete={["admin","manager"].includes(role)?deleteMistaken:undefined} detailError={detailError} onRetry={()=>loadEvents(selected.id)} order={selected} role={role} events={orderEvents} costs={orderCosts} receivable={orderReceivable} loadingEvents={detailLoading} saving={flowSaving||smsSaving} onSmsAction={["admin","manager"].includes(role)?orderSmsAction:undefined}
   healthDraft={healthDraft} setHealthDraft={setHealthDraft} waitingDraft={waitingDraft} setWaitingDraft={setWaitingDraft}
   healthNoteDraft={healthNoteDraft} setHealthNoteDraft={setHealthNoteDraft} trackingDraft={trackingDraft} setTrackingDraft={setTrackingDraft}
   carrierDraft={carrierDraft} setCarrierDraft={setCarrierDraft} trackingSms={trackingSms} smsHistory={smsHistory} flowBlock={flowBlock} onUpdate={updateOrderFlow} onReorder={()=>startReorder(selected.id)} onVoidReceivable={["admin","manager"].includes(role)?voidOrderReceivable:undefined} onIssueReceivable={issueOrderReceivable} onRecordPayment={recordOrderPayment} onAddCost={addOrderCost} onSyncCosts={syncOrderCosts} onDeleteCost={deleteOrderCost} onClose={()=>setSelected(null)}
  />}
  {task&&<aside className={styles.detail} aria-label="Chi tiết việc cần xử lý"><header><div><p>{task.kind}</p><h2>{task.title}</h2></div><button onClick={()=>setTask(null)} aria-label="Đóng">×</button></header><dl><div><dt>Mã</dt><dd>{task.id}</dd></div><div><dt>Nhận lúc</dt><dd>{dateTime(task.ts)}</dd></div><div><dt>Chi tiết</dt><dd>{task.detail}</dd></div>{task.record.contact&&<div><dt>Liên hệ</dt><dd>{task.record.contact}</dd></div>}{task.record.phone&&<div><dt>Điện thoại</dt><dd>{task.record.phone}</dd></div>}{task.record.address&&<div><dt>Địa chỉ</dt><dd>{task.record.address}</dd></div>}{task.record.note&&<div><dt>Ghi chú</dt><dd>{task.record.note}</dd></div>}</dl>{task.kind === "sample" && <section>
    {task.record.contact_name && <p>Người nhận · {task.record.contact_name}</p>}
    {task.record.status === "new"
      ? <SampleDispatch key={task.id} sample={task.record} supabase={supabase} onUpdated={updateSample}/>
      : <p role="status">{task.record.status === "sent" ? "Đã bàn giao" : "Yêu cầu đã đổi trạng thái"}{task.record.sent_at ? " · " + dateTime(task.record.sent_at) : ""}</p>}
  </section>}{task.kind !== "sample" && allowedModules === null && <Link href="/admin/legacy">Xử lý trong hệ thống đầy đủ <ArrowRight/></Link>}</aside>}
  {customer&&<aside className={styles.detail} aria-label="Hồ sơ khách hàng"><header><div><p>Customer memory</p><h2>{customer.customer_name}</h2></div><button onClick={()=>setCustomer(null)} aria-label="Đóng">×</button></header><dl><div><dt>Liên hệ</dt><dd>{customer.contact}</dd></div><div><dt>Số đơn</dt><dd>{customer.order_count}</dd></div><div><dt>Tổng chi</dt><dd>{money(customer.total_spent)}</dd></div><div><dt>Đơn gần nhất</dt><dd>{dateTime(customer.last_order)} · {ageLabel(customerStats?.daysSinceLastOrder??null)}</dd></div><div><dt>Nhịp đặt lại</dt><dd>{customerStats?.averageGapDays===null?"Cần ít nhất 3 đơn":`${new Intl.NumberFormat("vi-VN",{maximumFractionDigits:1}).format(customerStats.averageGapDays)} ngày/đơn`}</dd></div><div><dt>TB số lượng/đơn</dt><dd>{formatQuantities(customerStats?.averageQuantities)}</dd></div></dl><div className={styles.history}><h3>Lịch sử đơn</h3>{(customer.detail?.history||[]).map(item=>{const full=orders.find(order=>order.id===item.id);return <article key={item.id} className={styles.customerOrder}><div><b>{item.id}</b><small>{dateTime(item.ts)} · {item.type==="wholesale"?"Đơn sỉ":"Đơn lẻ"} · {orderStageMeta(full?.stage||orderStageForStatus(item.status)).shortLabel}</small>{full?.reorderOfOrderId&&<small>Đặt lại từ {full.reorderOfOrderId}</small>}<small>Số lượng: {formatQuantities(customerStats?.quantitiesById[item.id])}</small></div><strong>{money(item.total)}</strong><button type="button" disabled={reorderLoading} onClick={()=>startReorder(item.id,customer.contact)}><RotateCcw/> Đặt lại</button></article>})}</div><label className={styles.houseNote}>Ghi nhớ của Nhà<textarea value={customerNote} onChange={event=>setCustomerNote(event.target.value)} placeholder="Cách uống, nơi nhận, điều cần nhớ…"/></label><button className={styles.advance} onClick={saveCustomerNote}>Lưu ghi nhớ</button></aside>}
  {creatingOrder&&<NewOrderPanel key={reorderSource?.id||b2bCustomer?.id||(assistantDraft?"assistant":"new")} supabase={supabase} sourceOrder={reorderSource} initialDraft={assistantDraft} b2bCustomer={b2bCustomer} onClose={closeNewOrder} onCreated={orderCreated}/>}
 </main>
}

function ExternalVehicleFields({vehicle, saving, onUpdate}) {
 const [enabled,setEnabled]=useState(Boolean(vehicle));
 const [phone,setPhone]=useState(vehicle?.phone || "");
 const [plate,setPlate]=useState(vehicle?.plate || "");
 useEffect(()=>{
  setEnabled(Boolean(vehicle));
  setPhone(vehicle?.phone || "");
  setPlate(vehicle?.plate || "");
 },[vehicle]);
 const changed=enabled !== Boolean(vehicle) || (enabled && (
  phone.trim() !== (vehicle?.phone || "") || plate.trim().toUpperCase() !== (vehicle?.plate || "")
 ));
 return <details className={`${styles.orderFold} ${styles.externalVehicle}`} open={vehicle ? true : undefined}>
  <summary>Xe ngoài{vehicle?" · Đã ghi nhận":""}</summary>
  <form onSubmit={event=>{event.preventDefault();if(changed&&!saving)onUpdate({externalVehicle:enabled?{phone,plate}:null})}}>
   <label className={styles.externalVehicleToggle}><input type="checkbox" checked={enabled} onChange={event=>setEnabled(event.target.checked)} disabled={saving}/>Giao bằng xe ngoài</label>
   {enabled&&<div className={styles.externalVehicleFields}>
    <label>Số liên lạc (tùy chọn)<input type="tel" maxLength={50} value={phone} onChange={event=>setPhone(event.target.value)} disabled={saving}/></label>
    <label>Biển số xe (tùy chọn)<input maxLength={40} autoCapitalize="characters" value={plate} onChange={event=>setPlate(event.target.value)} disabled={saving}/></label>
   </div>}
   <button type="submit" disabled={saving||!changed}>{saving?"Đang lưu…":"Lưu thông tin xe"}</button>
  </form>
 </details>;
}

export function OrderDetail({onVoidReceivable,onDelete,onReorder,actionError="",detailError="",onRetry,order,role,events,costs,receivable,trackingSms,smsHistory={items:[],unavailable:false},onSmsAction,flowBlock=null,loadingEvents,saving,healthDraft,setHealthDraft,waitingDraft,setWaitingDraft,healthNoteDraft,setHealthNoteDraft,trackingDraft,setTrackingDraft,carrierDraft,setCarrierDraft,onUpdate,onIssueReceivable,onRecordPayment,onAddCost,onSyncCosts,onDeleteCost,onClose}){
  const { allowedModules } = useStaffFeatures();
  const showProcedures = allowedModules === null || allowedModules.includes("procedures");
 const [orderPanel,setOrderPanel]=useState("products");
 const [voidOpen,setVoidOpen]=useState(false);
 const [forceShipReason,setForceShipReason]=useState('');
 const [deleteOpen,setDeleteOpen]=useState(false),[deleteConfirmation,setDeleteConfirmation]=useState(""),[deleteError,setDeleteError]=useState("");
 const dialogRef=useRef(null);
 useDialogFocus(dialogRef,true,()=>{if(!saving)onClose()});
 const flowStages=orderStagesForType(order.type,order.stage);
 const stageIndex=Math.max(0,flowStages.findIndex(item=>item.id===order.stage)),stage=flowStages[stageIndex],nextStage=flowStages[stageIndex+1],previousStage=flowStages[stageIndex-1];
 const amountDue=receivable&&["open","partial"].includes(receivable.status)?Math.max(0,Number(receivable.total||0)-Number(receivable.paid||0)):0;
 const defaultMessageKind=()=>(stage.id==="completed"||order.status==="completed")?(amountDue>0?"delivered_due":"delivered"):"shipping";
 const freshCost=()=>({category:"tea",description:"",quantity:"1",unitCost:"",paymentStatus:"planned",incurredOn:new Date().toISOString().slice(0,10),note:"",recordExpense:false});
 const [typeDraft,setTypeDraft]=useState(order.type||"retail");
 useEffect(()=>setTypeDraft(order.type||"retail"),[order.id,order.type]);
 useEffect(()=>setForceShipReason(''),[order.id,order.stage]);
 const [editingPrices,setEditingPrices]=useState(false),[priceDrafts,setPriceDrafts]=useState(()=>(order.lines||[]).map(line=>line.price??""));
 const [removingLineIndex,setRemovingLineIndex]=useState(null),[lineRemovalReason,setLineRemovalReason]=useState(""),[lineRemovalNotice,setLineRemovalNotice]=useState("");
 const [unitLineIndex,setUnitLineIndex]=useState(null),[unitDraft,setUnitDraft]=useState(""),[unitReason,setUnitReason]=useState("");
 const [quantityLineIndex,setQuantityLineIndex]=useState(null),[quantityDraft,setQuantityDraft]=useState(""),[quantityReason,setQuantityReason]=useState(""),[quantityTouched,setQuantityTouched]=useState(false);
 const [inventoryReviewNote,setInventoryReviewNote]=useState("");
 useEffect(()=>setInventoryReviewNote(""),[order.id]);
 const lastInventoryResolution=events.reduce((latest,event)=>
  event.kind==="line_quantity_inventory_review_resolved"?Math.max(latest,Number(event.id)):latest,0);
 const pendingInventoryReviews=events.filter(event=>event.kind==="line_quantity_inventory_review_needed"
   &&Number(event.id)>lastInventoryResolution).sort((a,b)=>Number(b.id)-Number(a.id));
 const latestInventoryReview=pendingInventoryReviews[0];
 const quantityTriggerRef=useRef(null);
 const canRemoveLines=["admin","manager"].includes(role);
 const canCorrectQuantity=canRemoveLines&&["pending","confirmed"].includes(order.status)
   &&["new_order","confirm_details","prepare_materials","production","packing"].includes(order.stage);
 const lineEditorOpen=removingLineIndex!==null||unitLineIndex!==null||quantityLineIndex!==null;
 const lineActionsDisabled=saving||loadingEvents||!!detailError||lineEditorOpen;
 const [addingCost,setAddingCost]=useState(false),[costSaving,setCostSaving]=useState(false),[costDraft,setCostDraft]=useState(freshCost);
 const [paymentAmount,setPaymentAmount]=useState(amountDue||"");
 const [messageKind,setMessageKind]=useState(defaultMessageKind),[messageDraft,setMessageDraft]=useState(()=>buildManualOrderMessage({order,kind:defaultMessageKind(),amountDue})),[smsPlatform,setSmsPlatform]=useState("android"),[messageCopied,setMessageCopied]=useState(false);
 useEffect(()=>{setPriceDrafts((order.lines||[]).map(line=>line.price??""));setEditingPrices(false);setRemovingLineIndex(null);setLineRemovalReason("");setUnitLineIndex(null);setUnitDraft("");setUnitReason("");setQuantityLineIndex(null);setQuantityDraft("");setQuantityReason("");setAddingCost(false);setCostDraft(freshCost());setMessageCopied(false)},[order.id,order.lines]);
 useEffect(()=>setLineRemovalNotice(""),[order.id]);
 useEffect(()=>{const nextKind=defaultMessageKind();setMessageKind(nextKind);setMessageDraft(buildManualOrderMessage({order,kind:nextKind,amountDue}))},[order.id,amountDue,stage.id]);
 useEffect(()=>{setPaymentAmount(amountDue||"")},[order.id,receivable?.id,amountDue]);
 useEffect(()=>{const agent=navigator.userAgent||"";setSmsPlatform(/iPhone|iPad|iPod/i.test(agent)||(/Macintosh/i.test(agent)&&navigator.maxTouchPoints>1)?"ios":"android")},[]);
 const pricesComplete=priceDrafts.length>0&&priceDrafts.every(value=>value!==""&&Number.isFinite(Number(value))&&Number(value)>=0);
 const pricePreview=pricesComplete?order.lines.reduce((total,line,index)=>total+(Number(line.qty)||0)*Number(priceDrafts[index]),0):null;
 const economics=useMemo(()=>orderEconomics(order.netTotal,costs),[order.netTotal,costs]);
 const hasCostBasis=costs.length>0&&!loadingEvents&&!detailError;
 const [termRate,setTermRate]=useState(order.saleVatRate || 0);
 const [termRecipient,setTermRecipient]=useState(order.paymentRecipient || "hoang-long");
 useEffect(()=>{setTermRate(order.saleVatRate || 0);setTermRecipient(order.paymentRecipient || "hoang-long")},[order.id,order.saleVatRate,order.paymentRecipient,editingPrices]);
 const pricesChanged=priceDrafts.some((v,i)=>(v===""?null:Number(v))!==(order.lines[i]?.price??null));
 const saleBase=pricesChanged?pricePreview:order.netTotal;
 const savePrices=async()=>{
   const patch={saleVatRate:termRate,paymentRecipient:termRecipient};
   if(pricesChanged) patch.linePrices=priceDrafts.map((v,index)=>({index,price:v===""?null:Number(v)}));
   if(await onUpdate(patch))setEditingPrices(false);
 };
 const removingLine=removingLineIndex===null?null:order.lines?.[removingLineIndex];
 const remainingLines=removingLine?(order.lines||[]).filter((_,index)=>index!==removingLineIndex):[];
 const pricedSubtotal=(lines)=>lines.length&&lines.every(line=>line.price!==null&&line.price!==undefined&&Number.isFinite(Number(line.price))&&Number(line.price)>=0&&Number.isFinite(Number(line.qty))&&Number(line.qty)>0)?lines.reduce((total,line)=>total+Number(line.price)*Number(line.qty),0):null;
 const beforeSubtotal=pricedSubtotal(order.lines||[]),remainingSubtotal=pricedSubtotal(remainingLines);
 const recordedDiscount=Number(order.tier?.pct),recordedTotal=order.netTotal==null?null:Number(order.netTotal);
 const matchesRecordedTier=beforeSubtotal!==null&&Number.isFinite(recordedDiscount)&&recordedDiscount>=0&&recordedDiscount<=100&&recordedTotal===Math.round(beforeSubtotal*(1-recordedDiscount/100));
 const remainingTotalPreview=recordedTotal===null||remainingSubtotal===null?null:Math.abs(recordedTotal-beforeSubtotal)<0.01?Math.round(remainingSubtotal*100)/100:matchesRecordedTier?Math.round(remainingSubtotal*(1-recordedDiscount/100)):null;
 const startLineRemoval=(index)=>{if(lineActionsDisabled||editingPrices||!canRemoveLines||(order.lines||[]).length<2)return;setRemovingLineIndex(index);setLineRemovalReason("");setLineRemovalNotice("")};
 const saveLineRemoval=async(event)=>{
  event.preventDefault();
  const reason=lineRemovalReason.trim();
  if(saving||editingPrices||!removingLine||!canRemoveLines||reason.length<5||reason.length>1000||(order.lines||[]).length<2)return;
  const saved=await onUpdate({removeLine:{index:removingLineIndex,expectedLines:order.lines,reason}});
  if(saved){setRemovingLineIndex(null);setLineRemovalReason("");setLineRemovalNotice(`Đã xoá ${lineName(removingLine)}. Tổng đơn${receivable?" và yêu cầu thanh toán":""} đã được tính lại; đơn vẫn ở bước ${stage.label}.`)}
 };
 const unitLine=unitLineIndex===null?null:order.lines?.[unitLineIndex];
 const correctionUnits=[...ORDER_UNIT_CHOICES,"g",...(unitLine?.unit&&!ORDER_UNIT_CHOICES.includes(unitLine.unit)&&unitLine.unit!=="g"?[unitLine.unit]:[])];
 const unitQuantityValid=unitLine&&validSaleQuantity(unitLine.qty,unitDraft,"wholesale");
 const startUnitCorrection=(index)=>{
  if(lineActionsDisabled||editingPrices||!canRemoveLines)return;
  setUnitLineIndex(index);setUnitDraft(order.lines[index].unit||"");setUnitReason("Sửa đơn vị nhập nhầm theo quy cách sản phẩm");setLineRemovalNotice("");
 };
 const saveUnitCorrection=async(event)=>{
  event.preventDefault();
  const reason=unitReason.trim();
  if(saving||!unitLine||!canRemoveLines||unitDraft===unitLine.unit||!SUPPORTED_SELLING_UNITS.includes(unitDraft)||!unitQuantityValid||reason.length<5||reason.length>1000)return;
  const name=lineName(unitLine),unit=sellingUnitLabel(unitDraft);
  const saved=await onUpdate({correctLineUnit:{index:unitLineIndex,expectedLines:order.lines,unit:unitDraft,reason}});
  if(saved){setUnitLineIndex(null);setLineRemovalNotice(`Đã sửa đơn vị ${name} sang ${unit}. Số lượng, giá và trạng thái đơn giữ nguyên.`)}
 };
 const quantityLine=quantityLineIndex===null?null:order.lines?.[quantityLineIndex];
 const quantityAllowsDecimal=order.type==="wholesale"&&["kg","g","t","ton","tons"].includes(quantityLine?.unit);
 const quantityInput=quantityDraft.trim();
 const nextQuantity=Number(quantityInput.replace(",","."));
 const quantityFormatValid=(quantityAllowsDecimal?/^(?:\d+(?:[.,]\d{1,3})?|[.,]\d{1,3})$/:/^\d+$/).test(quantityInput);
 const validQuantity=Boolean(quantityLine&&SUPPORTED_SELLING_UNITS.includes(quantityLine.unit)&&quantityFormatValid
   &&nextQuantity<=1e9&&validSaleQuantity(nextQuantity,quantityLine.unit,order.type));
 const changedQuantity=validQuantity&&nextQuantity!==Number(lineQuantity(quantityLine));
 const quantityWarning=receivable
   ?Number(receivable.paid)>0?"Đơn đã ghi nhận thanh toán. Đối soát trước khi sửa số lượng.":"Hủy yêu cầu thanh toán chưa thu tiền trước khi sửa số lượng."
   :"";
 const dismissQuantity=()=>{
  setQuantityLineIndex(null);setQuantityDraft("");setQuantityReason("");
  requestAnimationFrame(()=>quantityTriggerRef.current?.focus());
 };
 const startQuantityCorrection=(index,trigger)=>{
  if(lineActionsDisabled||editingPrices||!canCorrectQuantity||receivable)return;
  const line=order.lines[index];
  quantityTriggerRef.current=trigger;
  setQuantityLineIndex(index);
  setQuantityTouched(false);
  setQuantityDraft(String(lineQuantity(line)??"").replace(".",","));
  setQuantityReason("");setLineRemovalNotice("");
 };
 const saveQuantityCorrection=async(event)=>{
  event.preventDefault();
  const reason=quantityReason.trim();
  if(saving||loadingEvents||detailError||editingPrices||!canCorrectQuantity||receivable||!changedQuantity||reason.length<5||reason.length>1000)return;
  const saved=await onUpdate({correctLineQuantity:{index:quantityLineIndex,expectedLines:order.lines,quantity:nextQuantity,reason}});
  if(saved){
   dismissQuantity();
   setLineRemovalNotice(`Đã sửa ${lineName(quantityLine)} từ ${lineQuantityLabel(quantityLine)} thành ${lineQuantityLabel({...quantityLine,qty:nextQuantity})}. Kiểm tra lượng thực tế trước khi đóng gói.`);
  }
 };
 const saveHealth=()=>onUpdate({health:healthDraft,waitingOn:healthDraft==="on_track"?null:waitingDraft,healthNote:healthDraft==="on_track"?"":healthNoteDraft});
 const savePayment=async(event)=>{event.preventDefault();const saved=await onRecordPayment(Number(paymentAmount));if(saved)setPaymentAmount("")};
 const saveCost=async(event)=>{event.preventDefault();setCostSaving(true);const saved=await onAddCost({...costDraft,quantity:Number(costDraft.quantity),unitCost:Number(costDraft.unitCost)});setCostSaving(false);if(saved){setCostDraft(freshCost());setAddingCost(false)}};
 const syncCosts=async()=>{setCostSaving(true);await onSyncCosts();setCostSaving(false)};
 const removeCost=async(cost)=>{if(!window.confirm(`Xóa chi phí “${cost.description}”?${cost.expense_id?" Khoản liên kết trong Hộp chi phí cũng sẽ được xóa nếu chưa phân loại.":""}`))return;setCostSaving(true);await onDeleteCost(cost.id);setCostSaving(false)};
 const categoryLabel=(id)=>ORDER_COST_CATEGORIES.find(item=>item.id===id)?.label||id;
 const statusLabel=(id)=>ORDER_COST_STATUSES.find(item=>item.id===id)?.label||id;
 const smsPhone=normalizeSmsPhone(order.contact),customerPageUrl=order.publicTrackingToken?`https://www.hoanglongtra.com/don-hang/${encodeURIComponent(order.publicTrackingToken)}`:"";
 const suggestedMessage=buildManualOrderMessage({order,kind:messageKind,amountDue}),customerMessage=messageDraft;
 useEffect(()=>{if(messageKind==="tracking"){setMessageDraft(buildManualOrderMessage({order,kind:"tracking"}));setMessageCopied(false)}},[order.trackingCode,order.shippingCarrier,order.publicTrackingToken]);
 const smsHref=makeSmsHref(smsPhone,customerMessage,smsPlatform);
 const currentSms=trackingSms?.shipping_carrier===order.shippingCarrier&&trackingSms?.tracking_code===order.trackingCode?trackingSms:null;
 const smsQuickStatus=loadingEvents?"Đang tải":smsHistory.unavailable?"Chưa tải được":currentSms?smsStatus(currentSms).label:"Chưa có bản ghi vận đơn";
 const checkoutTerms=order.retailPricing&&typeof order.retailPricing==="object"&&!Array.isArray(order.retailPricing)?order.retailPricing:null;
 const checkoutNumber=(value)=>typeof value==="number"&&Number.isFinite(value)&&value>=0;
 const checkoutTeaKg=checkoutTerms&&checkoutNumber(checkoutTerms.tea_grams)?new Intl.NumberFormat("vi-VN",{maximumFractionDigits:3}).format(checkoutTerms.tea_grams/1000):null;
 const copyCustomerMessage=async()=>{try{await navigator.clipboard.writeText(customerMessage);setMessageCopied(true);window.setTimeout(()=>setMessageCopied(false),1800)}catch{setMessageCopied(false)}};
 const chooseMessageKind=(kind)=>{setMessageKind(kind);setMessageDraft(buildManualOrderMessage({order,kind,amountDue}));setMessageCopied(false)};

 return <aside ref={dialogRef} tabIndex={-1} className={`${styles.detail} ${styles.orderDetail}`} aria-label="Kiểm tra và điều phối đơn hàng" aria-modal="true" role="dialog">
  <header><div><h2>{order.customerName}</h2><span className={styles.detailStage}>{stage.label} · {money(order.estimatedTotal)}</span></div><button onClick={onClose} disabled={saving} aria-label="Đóng">×</button>
   <nav className={styles.orderDetailNav} aria-label="Mục trong đơn">
    {[["products","Sản phẩm"],["shipping","Xử lý"],["payment","Thanh toán"],["records","Hồ sơ"]].map(([id,label])=><button
      key={id} type="button" aria-controls={`order-panel-${id}`} aria-pressed={orderPanel===id}
      onClick={()=>{setOrderPanel(id);dialogRef.current?.scrollTo({top:0})}}>{label}</button>)}
   </nav>
  </header>
  {loadingEvents && <p className={styles.detailReadStatus} role="status">Đang tải lịch sử và thanh toán…</p>}
  {detailError && <p className={styles.error} role="alert">{detailError} <button onClick={onRetry}>Thử tải lại</button></p>}
  {actionError&&<p className={styles.error} role="alert">{actionError}</p>}
  {latestInventoryReview&&<section className={styles.inventoryReview} aria-labelledby="quantity-inventory-review-title">
   <h3 id="quantity-inventory-review-title">Cần đối soát kho</h3>
   <p>Đã lưu số lượng trên đơn. Kiểm tra tồn, lượng giữ hoặc lô trà liên quan khi đối soát.</p>
   <ul>{pendingInventoryReviews.map(event=><li key={event.id}>{inventoryReviewMessage(event)}</li>)}</ul>
   <Link href="/admin/operations?tab=planning">Mở quản lý kho →</Link>
   {canRemoveLines&&<details>
    <summary>Ghi nhận đã đối soát</summary>
    <form onSubmit={async event=>{
     event.preventDefault();
     const note=inventoryReviewNote.trim();
     if(saving||loadingEvents||detailError||note.length<5||note.length>1000)return;
     if(await onUpdate({resolveQuantityInventoryReview:{eventId:Number(latestInventoryReview.id),note}}))setInventoryReviewNote("");
    }}>
     <label>Ghi chú đối soát<textarea required minLength={5} maxLength={1000} disabled={saving} value={inventoryReviewNote} onChange={event=>setInventoryReviewNote(event.target.value)}/></label>
     <button type="submit" disabled={saving||loadingEvents||!!detailError||inventoryReviewNote.trim().length<5}>{saving?"Đang lưu…":"Xác nhận đã đối soát"}</button>
    </form>
   </details>}
  </section>}
  <div id="order-panel-products" hidden={orderPanel!=="products"}>
  <section id="order-price-editor" className={styles.orderFacts}>
   <div className={styles.detailSectionTitle}><ClipboardList/><span><b>Thông tin đã đặt</b><small>{dateTime(order.ts)}</small></span><button type="button" className={styles.priceEditToggle} disabled={saving||lineEditorOpen} onClick={()=>setEditingPrices(current=>!current)} title="Mở giá bán của từng dòng để điều chỉnh riêng cho đơn này.">{editingPrices?"Hủy chỉnh giá":"Điều chỉnh giá bán"}</button></div>
   {canCorrectQuantity&&quantityWarning&&<p className={styles.lineRemovalHint} id="order-quantity-payment-help">{quantityWarning}</p>}
   <div className={styles.lines}>{(order.lines||[]).map((line,index)=><div key={index} className={styles.lineItem}>
    <div className={styles.lineContent}>
     <span><b>{lineName(line)}</b><small>{lineQuantityLabel(line)}{line.price!==null&&line.price!==undefined?` × ${money(line.price)}`:" · chưa báo giá"}</small></span>
     {editingPrices?<label className={styles.linePriceEditor}><span>Giá / {sellingUnitLabel(line.unit)}</span><FormattedNumberInput disabled={saving} min="0" step="1000" value={priceDrafts[index]} onChange={event=>setPriceDrafts(current=>current.map((value,itemIndex)=>itemIndex===index?event.target.value:value))} placeholder="Chưa báo giá"/></label>:<div className={styles.lineActions}>
      <span>{line.price!==null&&line.price!==undefined?money(line.price*lineQuantity(line)):"—"}</span>
      {canCorrectQuantity&&<button type="button" className={styles.lineEditAction} disabled={lineActionsDisabled||!!receivable} aria-label={`Sửa số lượng ${lineName(line)}`} aria-expanded={quantityLineIndex===index} aria-controls={`order-quantity-correction-${index}`} aria-describedby={quantityWarning?"order-quantity-payment-help":undefined} onClick={event=>startQuantityCorrection(index,event.currentTarget)}><Edit3/>Sửa số lượng</button>}
      {canRemoveLines&&<details className={styles.lineMore}>
       <summary>Thêm</summary>
       <div>
        <button type="button" className={styles.lineEditAction} disabled={lineActionsDisabled} aria-label={`Sửa đơn vị ${lineName(line)}`} aria-expanded={unitLineIndex===index} aria-controls={`order-unit-correction-${index}`} onClick={()=>startUnitCorrection(index)}><Edit3/>Sửa đơn vị</button>
        <button type="button" disabled={lineActionsDisabled||(order.lines||[]).length<2} aria-label={`Xoá dòng ${lineName(line)} · ${lineQuantityLabel(line)}`} aria-expanded={removingLineIndex===index} aria-controls={`order-line-removal-${index}`} title={(order.lines||[]).length<2?"Đơn phải còn ít nhất một dòng sản phẩm.":"Xoá dòng nhập nhầm và tính lại tổng đơn, giữ nguyên bước xử lý."} onClick={()=>startLineRemoval(index)}><Trash2/>Xoá dòng</button>
       </div>
      </details>}
     </div>}
    </div>
    {quantityLineIndex===index&&<form id={`order-quantity-correction-${index}`} className={`${styles.lineRemoval} ${styles.unitCorrection}`} onSubmit={saveQuantityCorrection}>
     <h3>Sửa số lượng {lineName(line)}</h3>
     <p>Đang ghi <b>{lineQuantityLabel(line)}</b>. Đơn giá {money(line.price)} / {sellingUnitLabel(line.unit)}. Tổng đơn được tính lại theo giá đã ghi.</p>
     <label>Số lượng mới ({sellingUnitLabel(line.unit)})<input className={styles.quantityCorrectionInput} autoFocus required maxLength={20} type="text" inputMode={quantityAllowsDecimal?"decimal":"numeric"} autoComplete="off" disabled={saving} value={quantityDraft} onChange={event=>setQuantityDraft(event.target.value)} onBlur={()=>setQuantityTouched(true)} aria-invalid={quantityTouched&&quantityDraft!==""&&!validQuantity} aria-describedby={`order-quantity-help-${index}`}/></label>
     <small id={`order-quantity-help-${index}`}>{quantityAllowsDecimal?"Nhập số lớn hơn 0, tối đa 3 chữ số thập phân. Ví dụ: 1,5.":"Nhập số nguyên lớn hơn 0."} Nếu cần bỏ sản phẩm, chọn Thêm → Xoá dòng.</small>
     {changedQuantity&&line.price!==null&&line.price!==undefined&&<div className={styles.lineRemovalPreview}><span><small>Tiền hàng dòng này</small><b>{money(nextQuantity*Number(line.price))}</b></span></div>}
     <label>Lý do sửa số lượng (bắt buộc)<textarea required minLength={5} maxLength={1000} disabled={saving} value={quantityReason} onChange={event=>setQuantityReason(event.target.value)} placeholder="Ví dụ: khách xác nhận lấy 5 kg"/></label>
     {actionError&&<p className={styles.error} role="alert">{actionError}</p>}
     <div className={styles.lineRemovalButtons}><button type="button" disabled={saving} onClick={dismissQuantity}>Hủy</button><button type="submit" disabled={saving||loadingEvents||!!detailError||!!receivable||!canCorrectQuantity||!changedQuantity||quantityReason.trim().length<5}>{saving?"Đang lưu…":"Lưu số lượng"}</button></div>
    </form>}
    {unitLineIndex===index&&<form id={`order-unit-correction-${index}`} className={`${styles.lineRemoval} ${styles.unitCorrection}`} onSubmit={saveUnitCorrection}>
     <h3>Sửa đơn vị {lineName(line)}</h3>
     <p>{line.qty} {sellingUnitLabel(line.unit)} → <b>{line.qty} {sellingUnitLabel(unitDraft)}</b>. Giữ số lượng <b>{line.qty}</b>, đơn giá <b>{money(line.price)}</b>, tổng đơn <b>{money(order.estimatedTotal)}</b> và bước <b>{stage.label}</b>.</p>
     <label>Đơn vị đúng<select autoFocus disabled={saving} value={unitDraft} onChange={event=>setUnitDraft(event.target.value)}>{correctionUnits.map(unit=><option key={unit} value={unit}>{sellingUnitLabel(unit)}</option>)}</select></label>
     {!unitQuantityValid&&<p className={styles.error} role="alert">Số lượng viên, bánh hoặc gói phải là số nguyên. Cần kiểm tra lại số lượng cũ trước khi đổi sang đơn vị này.</p>}
     <label>Lý do sửa đơn vị<textarea required minLength={5} maxLength={1000} disabled={saving} value={unitReason} onChange={event=>setUnitReason(event.target.value)}/></label>
     {actionError&&<p className={styles.error} role="alert">{actionError}</p>}
     <div className={styles.lineRemovalButtons}><button type="button" disabled={saving} onClick={()=>setUnitLineIndex(null)}>Giữ đơn vị cũ</button><button type="submit" disabled={saving||loadingEvents||!!detailError||unitDraft===line.unit||!SUPPORTED_SELLING_UNITS.includes(unitDraft)||!unitQuantityValid||unitReason.trim().length<5||unitReason.trim().length>1000}>{saving?"Đang lưu…":"Lưu đơn vị"}</button></div>
    </form>}
    {removingLineIndex===index&&<form id={`order-line-removal-${index}`} className={styles.lineRemoval} onSubmit={saveLineRemoval}>
     <h3>Xoá dòng {lineName(line)}?</h3>
     <p><b>{line.qty} {sellingUnitLabel(line.unit)}</b> sẽ rời đơn. Tổng đơn được tính lại từ các dòng còn lại; yêu cầu thanh toán của khách (nếu có) cập nhật theo tổng mới. Đơn giữ nguyên bước <b>{stage.label}</b>.</p>
     <div className={styles.lineRemovalPreview}><span><small>{remainingTotalPreview!==null?"Tổng còn lại dự kiến":"Tiền hàng còn lại"} · {remainingLines.length} dòng</small><b>{money(remainingTotalPreview!==null?saleAmounts(remainingTotalPreview,order.saleVatRate).total:remainingSubtotal)}</b></span><small>{remainingTotalPreview!==null?"Tính theo giá và chiết khấu đã ghi nhận.":remainingSubtotal===null?"Một dòng còn lại chưa có giá; tổng sẽ chờ báo giá.":recordedTotal===null?"Tổng đơn hiện chưa báo giá và vẫn chờ chốt giá sau khi xoá.":"Đây là tiền hàng trước chiết khấu. Tổng đơn sẽ tính lại theo khoản điều chỉnh đã ghi nhận."}</small></div>
     {receivable&&Number(receivable.paid)>0&&<p className={styles.lineRemovalPayment}>Đã thu {money(receivable.paid)}. Tổng mới không được thấp hơn tiền đã thu. Hệ thống kiểm tra đối soát trước khi cập nhật yêu cầu thanh toán.</p>}
     <label>Lý do xoá dòng (bắt buộc)<textarea autoFocus required minLength={5} maxLength={1000} disabled={saving} value={lineRemovalReason} onChange={event=>setLineRemovalReason(event.target.value)} placeholder="Ví dụ: nhập nhầm sản phẩm, khách chỉ chốt các dòng còn lại" aria-describedby={`order-line-reason-help-${index}`}/></label>
     <small id={`order-line-reason-help-${index}`}>Ghi từ 5 đến 1.000 ký tự. Lý do được lưu trong lịch sử đơn.</small>
     {actionError&&<p className={styles.error} role="alert">{actionError}</p>}
     <div className={styles.lineRemovalButtons}><button type="button" disabled={saving} onClick={()=>{setRemovingLineIndex(null);setLineRemovalReason("")}}>Giữ lại dòng</button><button type="submit" disabled={saving||loadingEvents||!!detailError||lineRemovalReason.trim().length<5||lineRemovalReason.trim().length>1000}>{saving?"Đang xoá…":"Xác nhận xoá dòng"}</button></div>
    </form>}
   </div>)}</div>
   {canRemoveLines&&(order.lines||[]).length<2&&<p className={styles.lineRemovalHint}>Đơn phải còn ít nhất một dòng sản phẩm.</p>}
   {lineRemovalNotice&&<p className={styles.lineRemovalNotice} role="status">{lineRemovalNotice}</p>}
   {editingPrices&&receivable&&<p className={styles.error}>Đơn đã có yêu cầu thanh toán. Cần xử lý công nợ trước khi lưu giá mới.</p>}
   {editingPrices && <SaleTermsFields rate={termRate} recipient={termRecipient} onRate={setTermRate} onRecipient={setTermRecipient} base={saleBase} disabled={saving||!!receivable}/>}
   {!editingPrices && <p>VAT cộng thêm {order.saleVatRate || 0}% · {RECIPIENTS[order.paymentRecipient || "hoang-long"]}</p>}
   {editingPrices&&<div className={styles.priceSaveBar}><span><small>Tổng sau điều chỉnh</small><b>{money(saleAmounts(saleBase,termRate).total)}</b></span><button disabled={saving||loadingEvents||!!detailError||!!receivable} onClick={savePrices} title="Lưu giá riêng vào đơn, tính lại tổng và ghi thay đổi vào lịch sử."><Save/>Lưu giá riêng</button></div>}
   <div className={styles.detailTotal}><span>Tổng dự kiến</span><b>{money(order.estimatedTotal)}</b></div>
  </section>
  <details className={styles.orderFold}><summary>Liên hệ và địa chỉ giao hàng</summary>
   <dl><div><dt>Mã đơn</dt><dd>{order.id}</dd></div><div><dt>Liên hệ</dt><dd>{order.contact}</dd></div><div><dt>Địa chỉ</dt><dd>{order.address||"—"}</dd></div><div><dt>Thanh toán</dt><dd>{order.paymentMethod==="cash"?"Tiền mặt":"Chuyển khoản QR"}</dd></div>{order.note&&<div><dt>Ghi chú</dt><dd>{order.note}</dd></div>}</dl>
  </details>
  <button type="button" className={styles.reorderAction} onClick={onReorder} disabled={saving}><RotateCcw/> Đặt lại đơn này</button>
  </div>
  <div id="order-panel-shipping" hidden={orderPanel!=="shipping"}>
  {canRemoveLines&&<ExternalVehicleFields vehicle={order.externalVehicle} saving={saving} onUpdate={onUpdate}/>}
  {orderStageIndex(order.stage)>=4&&<section className={styles.trackingSection}><div className={styles.detailSectionTitle}><Truck/><span><b>Vận chuyển</b><small>Khi đơn ở bước Giao hàng, lưu hãng và mã vận đơn sẽ tự gửi SMS cập nhật cho khách.</small></span></div><div className={styles.trackingFields}><label>Đơn vị vận chuyển<select value={carrierDraft} onChange={event=>setCarrierDraft(event.target.value)}><option value="">Chọn hãng</option>{SHIPPING_CARRIERS.map(carrier=><option key={carrier.id} value={carrier.id}>{carrier.label}</option>)}</select></label><label>Mã vận đơn<input value={trackingDraft} onChange={event=>setTrackingDraft(event.target.value)} placeholder="Nhập mã vận đơn" autoCapitalize="characters"/></label><button disabled={saving||(Boolean(carrierDraft)!==Boolean(trackingDraft))||(carrierDraft===(order.shippingCarrier||"")&&trackingDraft===(order.trackingCode||""))} onClick={async()=>{if(await onUpdate({shippingCarrier:carrierDraft||null,trackingCode:trackingDraft}))requestAnimationFrame(()=>document.getElementById("tracking-sms-preview")?.scrollIntoView({behavior:"smooth",block:"start"}))}} title="Lưu hãng và mã vận đơn. Nếu đơn đang ở bước Giao hàng, hệ thống sẽ gửi SMS cho khách.">Lưu vận chuyển</button></div>{order.shippingCarrier&&order.trackingCode&&<div className={styles.carrierState} data-delivered={Boolean(order.deliveredAt)}><span><i/><b>{carrierLabel(order.shippingCarrier)}</b><code>{order.trackingCode}</code></span><p>{order.carrierStatusName?`${order.carrierStatusName}${order.carrierStatusCode?` · ${order.carrierStatusCode}`:""}`:"Đã kết nối · đang chờ trạng thái đầu tiên từ hãng"}</p>{order.carrierStatusAt&&<small>Cập nhật {dateTime(order.carrierStatusAt)}</small>}</div>}{order.shippingCarrier&&order.trackingCode&&<button type="button" disabled={saving} onClick={()=>{document.getElementById("tracking-sms-preview")?.scrollIntoView({behavior:"smooth",block:"start"})}}>Xem trạng thái SMS</button>}{order.publicTrackingToken&&<Link href={`/don-hang/${order.publicTrackingToken}`} target="_blank" title="Mở đúng trang mà khách sẽ thấy từ link trong tin nhắn.">Mở trang khách theo dõi <ArrowRight/></Link>}</section>}
  <section className={styles.flowSection} aria-labelledby="order-flow-title"><div className={styles.detailSectionTitle}><Activity/><span><b id="order-flow-title">Luồng xử lý</b><small>{order.type==='retail'?'Đơn lẻ: xác nhận → đóng gói → giao hàng.':'Đơn sỉ: đầy đủ bước chuẩn bị và sản xuất.'} Mỗi lần chỉ tiến hoặc lùi một bước.</small></span></div><details className={styles.orderFold}><summary>Xem các bước</summary><ol className={styles.orderSpine}>{flowStages.map((item,index)=><li key={item.id} data-state={index<stageIndex?"done":index===stageIndex?"current":"future"}><span>{index<stageIndex?<CheckCircle2/>:String(index+1).padStart(2,'0')}</span><div><b>{item.label}</b>{index===stageIndex&&<small>Đang ở đây</small>}</div></li>)}</ol></details>
   <div className={styles.nextAction}><span>Việc cần làm ở bước này</span><p>{stage.nextAction}</p></div>
   <div className={styles.flowActions}>{previousStage&&<button className={styles.backStage} disabled={saving} onClick={()=>onUpdate({stage:previousStage.id})} title={`Đưa đơn trở lại bước ${previousStage.label} để sửa hoặc làm lại.`}><ArrowLeft/>Lùi về {previousStage.shortLabel}</button>}{nextStage?<button className={styles.advance} disabled={saving} onClick={()=>onUpdate({stage:nextStage.id})} title={`Hoàn tất bước ${stage.label} và chuyển đơn sang ${nextStage.label}.`}>{saving?"Đang cập nhật…":`Xong bước này · sang ${nextStage.shortLabel}`}<ArrowRight/></button>:<p className={styles.done}><CheckCircle2/> Đơn đã hoàn tất.</p>}</div>
  {flowBlock&&<p className={styles.error} role="alert">Chưa thể chuyển bước: quy trình B2B còn bước quan trọng chưa xác minh hoặc còn STOP. {showProcedures && (flowBlock.runId?<Link href={`/admin/procedures/${flowBlock.runId}`}>Mở quy trình của đơn →</Link>:<Link href="/admin/procedures">Mở quy trình B2B →</Link>)} Bước không áp dụng có thể chọn “Không cần” và ghi rõ lý do.</p>}
  {flowBlock?.runId&&order.type==='wholesale'&&stage.id!=='completed'&&['admin','manager'].includes(role)&&<div className={styles.forceShipping}><strong>Force off quy trình đơn</strong><p>Tắt toàn bộ checklist và STOP cho đơn này, rồi chuyển sang Đang giao. Nếu đã có hãng và mã vận đơn, hệ thống tự xử lý SMS cập nhật cho khách. Lý do, người thực hiện và hồ sơ cũ vẫn được lưu.</p><label>Lý do bắt buộc<textarea value={forceShipReason} maxLength={1000} onChange={event=>setForceShipReason(event.target.value)} placeholder="Ví dụ: hàng đã bàn giao thực tế, quản lý cho phép bỏ qua toàn bộ quy trình"/></label><button type="button" disabled={saving||forceShipReason.trim().length<10} onClick={()=>onUpdate({forceShipReason:forceShipReason.trim()})}>{saving?'Đang xử lý…':'Force off → Đang giao'}</button></div>}
  </section>
  {showProcedures && <ProcedureOrderLink order={order} role={role}/>}
  <details className={styles.orderFold}><summary>SMS vận đơn · {smsQuickStatus}</summary>
  <TrackingSmsPreview order={order} trackingSms={trackingSms} role={role} onSmsAction={onSmsAction} disabled={saving||loadingEvents}/><OrderSmsHistory history={smsHistory.items} unavailable={smsHistory.unavailable} loading={loadingEvents} onRetry={()=>loadEvents(order.id)}/>
  </details>
  <details className={styles.orderFold}><summary>Soạn SMS thủ công</summary>
  <section id="order-sms-composer" className={styles.messageSection}><div className={styles.detailSectionTitle}><MessageCircle/><span><b>Tin nhắn thủ công trên điện thoại</b><small>Cách dự phòng: mở ứng dụng Tin nhắn trên máy đang dùng, rồi tự bấm gửi. Tin gửi theo cách này không được cổng Android theo dõi.</small></span></div>
   <div className={styles.messageKinds}>{MANUAL_MESSAGE_KINDS.map(item=><button type="button" key={item.id} data-active={messageKind===item.id} disabled={(item.id==="delivered_due"&&amountDue<=0)||(item.id==="tracking"&&(!order.trackingCode||!order.shippingCarrier))} onClick={()=>chooseMessageKind(item.id)} title={item.id==="delivered_due"&&amountDue<=0?"Đơn chưa có khoản phải thu đang mở.":`Dùng mẫu ${item.label.toLowerCase()}.`}>{item.label}</button>)}</div>
   <div className={styles.recipient}><Smartphone/><span><small>Số sẽ nhận tin</small><b>{smsPhone||order.contact||"Chưa có số điện thoại hợp lệ"}</b></span></div>
   <article className={styles.messagePreview}><header><span>Hoàng Long</span><small>Tin nhắn khách sẽ nhận · có thể sửa</small></header><textarea aria-label="Sửa nội dung SMS" value={messageDraft} onChange={event=>{setMessageDraft(event.target.value);setMessageCopied(false)}}/><footer><span>{customerMessage.length} ký tự</span><div><button type="button" disabled={messageDraft===suggestedMessage} onClick={()=>setMessageDraft(suggestedMessage)} title="Bỏ phần đã sửa và khôi phục đúng mẫu đang chọn."><RotateCcw/>Khôi phục mẫu</button><button type="button" onClick={copyCustomerMessage} title="Sao chép đúng nội dung đang xem để dán thủ công nếu điện thoại không điền sẵn."><Copy/>{messageCopied?"Đã sao chép":"Sao chép"}</button></div></footer></article>
   <a className={styles.smsOpen} href={smsHref||undefined} aria-disabled={!smsHref||!customerMessage.trim()} onClick={event=>{if(!smsHref||!customerMessage.trim())event.preventDefault()}} title="Mở ứng dụng SMS với số khách và nội dung này đã được điền; bạn vẫn là người xác nhận gửi."><MessageCircle/>Mở SMS trên điện thoại</a>
   {!smsPhone&&<p className={styles.smsWarning}>Liên hệ của đơn chưa chứa số điện thoại Việt Nam hợp lệ.</p>}
   {customerPageUrl&&<details className={styles.pagePreview}><summary><span><b>Xem trang khách sẽ mở</b><small>{customerPageUrl}</small></span><ExternalLink/></summary><div className={styles.phoneFrame}><iframe src={customerPageUrl} title={`Trang theo dõi của đơn ${order.id}`} loading="lazy"/></div><a href={customerPageUrl} target="_blank" rel="noreferrer">Mở toàn màn hình <ExternalLink/></a></details>}
  </section>
  </details>
  <details className={styles.orderFold}><summary>Ghi chú xử lý</summary>
  <section className={styles.healthSection}><div className={styles.detailSectionTitle}><Clock3/><span><b>Nhịp của đơn</b><small>Ghi rõ nếu đơn đang chờ hoặc bị vướng.</small></span></div><div className={styles.healthChoices}>{ORDER_HEALTH.map(item=><button type="button" key={item.id} data-active={healthDraft===item.id} data-health={item.id} onClick={()=>setHealthDraft(item.id)} title={item.id==="on_track"?"Đơn vẫn đang di chuyển đúng kế hoạch.":item.id==="waiting"?"Đơn tạm dừng vì đang chờ một bên phản hồi hoặc bàn giao.":"Có vấn đề ngăn đơn tiếp tục; cần người xử lý."}>{item.label}</button>)}</div>{healthDraft!=="on_track"&&<div className={styles.healthFields}><label>Đang chờ ai<select value={waitingDraft} onChange={event=>setWaitingDraft(event.target.value)}>{ORDER_WAITING_ON.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label>Lý do / việc cần gỡ<textarea value={healthNoteDraft} onChange={event=>setHealthNoteDraft(event.target.value)} placeholder="Ví dụ: khách chưa chốt nhãn; chờ túi 500 g…"/></label></div>}<button className={styles.saveState} disabled={saving} onClick={saveHealth} title="Lưu tình trạng này vào đơn và ghi một dòng trong lịch sử."><Save/>Lưu tình trạng</button></section>
  </details>
  </div>
  <div id="order-panel-payment" hidden={orderPanel!=="payment"}>
  <section className={styles.paymentControlSection}><div className={styles.detailSectionTitle}><WalletCards/><span><b>Thanh toán của đơn</b><small>Số dư ở đây cũng là số tiền khách thấy trên trang theo dõi.</small></span></div>
   {!receivable?<div className={styles.paymentSetup}><span><small>Tổng cần theo dõi</small><b>{money(order.estimatedTotal)}</b></span><p>Mở theo dõi để hiện số tiền còn lại, QR và thông tin chuyển khoản trên link của khách.</p><button disabled={saving||Number(order.estimatedTotal)<=0} onClick={onIssueReceivable}>{saving?"Đang mở…":"Mở theo dõi thanh toán"}</button></div>:<>
    {onVoidReceivable&&Number(receivable.paid)===0&&["open","draft"].includes(receivable.status)&&<div className={styles.paymentSetup}>
     {!voidOpen?<button type="button" disabled={saving||loadingEvents||!!detailError} onClick={()=>setVoidOpen(true)}>Hủy yêu cầu thanh toán</button>:<>
      <p>Hủy yêu cầu {money(receivable.total)} của đơn {order.id}? Sau khi hủy, bạn có thể sửa giá rồi mở lại yêu cầu. Lịch sử vẫn được lưu. Tin nhắn đã gửi cho khách không thể thu hồi.</p>
      <button type="button" disabled={saving} onClick={async()=>{if(await onVoidReceivable())setVoidOpen(false)}}>{saving?"Đang hủy…":"Xác nhận hủy yêu cầu"}</button>
      <button type="button" disabled={saving} onClick={()=>setVoidOpen(false)}>Giữ yêu cầu</button>
     </>}
    </div>}
    <div className={styles.paymentLedger}><div><span>Tổng đơn</span><b>{money(receivable.total)}</b></div><div><span>Đã ghi nhận</span><b>{money(receivable.paid)}</b></div><div data-due={amountDue>0}><span>Còn lại</span><b>{money(amountDue)}</b></div></div>
    {amountDue>0?<form className={styles.paymentRecord} onSubmit={savePayment}><label><span>Khoản vừa nhận</span><FormattedNumberInput required min="1" max={amountDue} step="1000" value={paymentAmount} onChange={event=>setPaymentAmount(event.target.value)} placeholder="Nhập số tiền"/></label><button disabled={saving||Number(paymentAmount)<=0||Number(paymentAmount)>amountDue}>{saving?"Đang lưu…":"Ghi nhận đã nhận tiền"}</button><small>{order.paymentMethod==="cash"?"Sẽ ghi là tiền mặt.":"Sẽ ghi là chuyển khoản."} Trang khách cập nhật ngay sau khi lưu.</small></form>:<p className={styles.paymentComplete}><CheckCircle2/>Đơn đã được ghi nhận thanh toán đủ.</p>}
   </>}
  </section>
   <InvoiceExport key={order.id} order={order} receivable={receivable} disabled={saving||loadingEvents||!!detailError||editingPrices||lineEditorOpen}/>
  <details className={styles.orderFold}><summary>Chi phí và lãi gộp</summary>
  <section className={styles.costSection}><div className={styles.detailSectionTitle}><CircleDollarSign/><span><b>Chi phí của đơn</b><small>Định mức tự tạo giá vốn; chỉ thêm tay các khoản riêng của đơn.</small></span><div className={styles.costTools}><button onClick={syncCosts} disabled={costSaving} title="Tính lại trà, bao bì và nhãn từ định mức đang áp dụng cho từng sản phẩm trong đơn."><RefreshCw/>Tính từ định mức</button><button onClick={()=>setAddingCost(current=>!current)} title="Mở phiếu thêm vận chuyển hoặc chi phí riêng không có trong định mức.">{addingCost?"Đóng phiếu":"Thêm riêng"}</button></div></div>
   {addingCost&&<form className={styles.costForm} onSubmit={saveCost}><label>Loại chi phí<select value={costDraft.category} onChange={event=>setCostDraft(current=>({...current,category:event.target.value}))}>{ORDER_COST_CATEGORIES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label className={styles.costDescription}>Mô tả chi phí<input required maxLength="200" value={costDraft.description} onChange={event=>setCostDraft(current=>({...current,description:event.target.value}))} placeholder="Ví dụ: túi zipper 500 g"/></label><label>Số lượng<FormattedNumberInput required min="0.001" step="0.001" value={costDraft.quantity} onChange={event=>setCostDraft(current=>({...current,quantity:event.target.value}))}/></label><label>Đơn giá<FormattedNumberInput required min="0" step="1000" value={costDraft.unitCost} onChange={event=>setCostDraft(current=>({...current,unitCost:event.target.value}))} placeholder="0 ₫"/></label><label>Trạng thái<select value={costDraft.paymentStatus} onChange={event=>setCostDraft(current=>({...current,paymentStatus:event.target.value}))}>{ORDER_COST_STATUSES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label>Ngày<input type="date" required value={costDraft.incurredOn} onChange={event=>setCostDraft(current=>({...current,incurredOn:event.target.value}))}/></label><label className={styles.costNote}>Ghi chú<input value={costDraft.note} onChange={event=>setCostDraft(current=>({...current,note:event.target.value}))} placeholder="Nhà cung cấp hoặc điều cần nhớ"/></label><label className={styles.expenseToggle}><input type="checkbox" checked={costDraft.recordExpense} onChange={event=>setCostDraft(current=>({...current,recordExpense:event.target.checked}))}/><span><b>Đồng thời ghi vào Hộp chi phí</b><small>Bật khi khoản này thực sự cần theo dõi trong ngân sách. Hệ thống liên kết hai nơi để tránh nhập trùng.</small></span></label><div className={styles.costFormTotal}><span><small>Thành tiền</small><b>{money((Number(costDraft.quantity)||0)*(Number(costDraft.unitCost)||0))}</b></span><button disabled={costSaving||!costDraft.description.trim()||Number(costDraft.quantity)<=0||costDraft.unitCost===""}>{costSaving?"Đang lưu…":"Lưu chi phí"}</button></div></form>}
   {costs.length?<div className={styles.costRows}>{costs.map(cost=><article key={cost.id}><span><b>{cost.description}</b><small>{categoryLabel(cost.category)} · {cost.quantity} × {money(cost.unit_cost)} · {cost.source_type==="bom"?"tự động từ định mức":statusLabel(cost.payment_status)}{cost.expense_id?" · đã liên kết Hộp chi phí":""}</small></span><strong>{money(orderCostAmount(cost))}</strong>{cost.source_type==="bom"?<i>Tự động</i>:<button disabled={costSaving} onClick={()=>removeCost(cost)} aria-label={`Xóa chi phí ${cost.description}`} title="Xóa dòng chi phí này; khoản Hộp chi phí liên kết cũng được xóa nếu chưa phân loại."><Trash2/></button>}</article>)}</div>:!addingCost&&<p className={styles.eventEmpty}>Chưa có chi phí nào. Nếu đơn đã có định mức, bấm “Tính từ định mức”.</p>}
   <div className={styles.economics}><div><span>Doanh thu</span><b>{money(economics.revenue)}</b></div><div><span>Tổng chi phí</span><b>{hasCostBasis?money(economics.costTotal):"Chưa xác nhận"}</b></div><div data-profit={economics.grossProfit!==null&&economics.grossProfit<0?"negative":"positive"}><span>Lãi gộp ước tính</span><b>{hasCostBasis?money(economics.grossProfit):"Chưa đủ dữ liệu"}</b></div><div><span>Biên lãi bán hàng</span><b>{!hasCostBasis||economics.marginPercent===null?"—":`${economics.marginPercent.toFixed(1)}%`}</b></div></div>
   {hasCostBasis&&economics.marginPercent!==null&&<div className={styles.marginMeter} aria-label={`Biên lãi ${economics.marginPercent.toFixed(1)} phần trăm`}><i style={{width:`${Math.max(0,Math.min(100,economics.marginPercent))}%`}}/><span>{economics.marginPercent<0?"Đơn đang bán dưới giá vốn":economics.marginPercent<20?"Biên lãi mỏng":economics.marginPercent<40?"Biên lãi cần cân nhắc":"Biên lãi khỏe"}</span></div>}
  </section>
  </details>
  </div>
  <div id="order-panel-records" hidden={orderPanel!=="records"}>
  {canRemoveLines && (allowedModules === null || allowedModules.includes("documents")) && <OrderB2BWorkflow
    key={`${order.id}:${order.type}`} orderId={order.id} showWhileLoading={order.type === "wholesale"} fallback={<div className={styles.documentActions}>
    <Link className={styles.reorderAction} href={`/admin/documents?template=tea_order_confirmation&order=${encodeURIComponent(order.id)}`}>Soạn xác nhận đơn hàng</Link>
    <Link className={styles.reorderAction} href={`/admin/documents?template=tea_lot_receipt&order=${encodeURIComponent(order.id)}`}>Soạn biên bản giao nhận</Link>
  </div>}/>}
  {order.type === "wholesale" && <PartnerReferralLink orderId={order.id}/>}
  <details className={styles.orderFold}><summary>Lịch sử đơn</summary>
  <section className={styles.eventSection}><div className={styles.detailSectionTitle}><Activity/><span><b>Lịch sử đơn</b><small>Ai đã thay đổi điều gì và khi nào.</small></span></div>{loadingEvents?<p className={styles.eventEmpty}>Đang tải lịch sử…</p>:events.length?<ol>{events.map(event=><li key={event.id}><i/><div><p>{orderEventMessage(event)}</p><small>{dateTime(event.created_at)}{event.actor?` · ${event.actor}`:""}</small></div></li>)}</ol>:<p className={styles.eventEmpty}>Chưa có thay đổi nào được ghi lại.</p>}</section>
  </details>
  {order.reorderOfOrderId&&<p className={styles.reorderOrigin}>Đặt lại từ đơn {order.reorderOfOrderId}. Đơn này có lịch sử và trạng thái xử lý riêng.</p>}
  {checkoutTerms&&<details className={styles.orderFold}><summary>Ưu đãi lúc đặt trên web</summary>
  {checkoutTerms&&<section className={styles.checkoutBenefits} aria-label="Ưu đãi lúc đặt trên web">
   <h3><PackageCheck/>Ưu đãi lúc đặt trên web</h3>
   <dl><div><dt>Lượng trà ban đầu</dt><dd>{checkoutTeaKg!==null?`${checkoutTeaKg} kg`:"Chưa xác nhận"}</dd></div><div><dt>Giảm giá ban đầu</dt><dd>{checkoutNumber(checkoutTerms.discount_percent)&&checkoutNumber(checkoutTerms.discount_amount)?`${checkoutTerms.discount_percent}% · ${money(checkoutTerms.discount_amount)}`:"Chưa xác nhận"}</dd></div><div><dt>Vận chuyển nội địa</dt><dd data-free={checkoutTerms.free_shipping===true}>{checkoutTerms.free_shipping===true?"Đã được miễn phí vận chuyển":checkoutTerms.free_shipping===false?"Không có ưu đãi miễn phí vận chuyển":"Chưa xác nhận"}</dd></div></dl>
   <p>Điều kiện được lưu khi khách đặt trên web, không tự tính lại khi sửa sản phẩm, số lượng hoặc giá. Nếu đơn đã được chỉnh sửa, đối chiếu cam kết này với khách trước khi thay đổi ưu đãi hay thu phí giao hàng.</p>
  </section>}
  </details>}
  <details className={styles.orderFold}><summary>Loại đơn và thao tác khác</summary>
  <section className={styles.typeEditor} aria-label="Loại đơn và sản phẩm">
   <h3>Loại đơn & giá bán</h3>
   <label>Loại đơn<select value={typeDraft} disabled={saving} onChange={event=>setTypeDraft(event.target.value)}><option value="retail">Đơn lẻ (single order)</option><option value="wholesale">Đơn sỉ (bulk order)</option></select></label>
   <p>Đổi loại giữ nguyên sản phẩm, số lượng, đơn vị và giá. Bạn có thể sửa giá riêng cho từng dòng ở cả hai loại đơn.</p>
   <div>
    <button disabled={saving||lineEditorOpen||typeDraft===order.type} onClick={()=>onUpdate({type:typeDraft})}>{saving?"Đang lưu…":"Lưu loại đơn"}</button>
   </div>
  </section>
  {onDelete && <section className={styles.deleteOrder}>
   {!deleteOpen ? <button type="button" disabled={saving} onClick={()=>{setDeleteOpen(true);setDeleteError("")}}><Trash2 size={16}/>Xoá đơn nhập nhầm</button> : <form onSubmit={async event=>{event.preventDefault();setDeleteError("");const result=await onDelete(deleteConfirmation);if(result?.error)setDeleteError(result.error)}}>
    <h3>Xoá đơn {order.id}?</h3><p>Đơn của {order.customerName} sẽ rời Order Book và chuyển vào Thùng rác, có thể khôi phục trong 7 ngày tại Báo cáo & thiết lập → Khôi phục. Chỉ xoá đơn mới hoặc đang xác nhận, chưa có dữ liệu công nợ, chi phí hay kho liên quan. Xoá đơn không tự hoàn tồn kho hoặc điều chỉnh số đã bán.</p>
    <label>Nhập mã đơn để xác nhận<input autoFocus value={deleteConfirmation} onChange={event=>setDeleteConfirmation(event.target.value)} disabled={saving} autoComplete="off"/></label>
    {deleteError&&<p role="alert">{deleteError}</p>}
    <div><button type="button" disabled={saving} onClick={()=>{setDeleteOpen(false);setDeleteConfirmation("");setDeleteError("")}}>Giữ lại đơn</button><button type="submit" disabled={saving||deleteConfirmation!==order.id}>{saving?"Đang xoá…":"Xác nhận xoá"}</button></div>
   </form>}
  </section>}
  </details>
  </div>
 </aside>
}
