"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, BarChart3, Beaker, Check, ChevronRight, Clipboard,
  ExternalLink, FlaskConical, Lightbulb, Link2, LoaderCircle, PencilLine,
  Plus, RefreshCw, Save, Send, Sparkles, Target, TrendingUp,
} from "lucide-react";
import {
  DEFAULT_GROWTH_RUBRIC, buildGrowthPrompt, judgeThreadsDraft, starterVariants, trackingUrl,
} from "@/lib/growth-judge";
import { buildKnowledgeBrief, knowledgeMetric, normalizeKnowledgeSnapshot, safeKnowledgeUrl } from "@/lib/knowledge-centre";
import LoadFailure from "./LoadFailure";
import MetaInsights from "./MetaInsights";
import styles from "./GrowthLab.module.css";

const EMPTY_BRIEF = {
  title: "", audience: "Chủ quán và người phát triển menu đồ uống",
  customerProblem: "Chưa biết nền trà nào giữ được vị trong công thức thực tế",
  angle: "Thử trực tiếp trong công thức trước khi quyết định nhập sỉ",
  proof: "Bốn mẫu từ những mẻ Shan Tuyết cổ thụ Hà Giang đang có",
  offer: "Bộ bốn mẫu trà dành cho quán",
  cta: "Bấm link để gửi nhu cầu và nhận bộ mẫu phù hợp",
  hypothesis: "Thông điệp thử tại quầy tạo nhiều yêu cầu mẫu đủ điều kiện hơn nội dung chỉ kể về nguồn gốc",
};

const STATUS_LABEL = { draft: "Đang soạn", running: "Đang chạy", review: "Chờ đọc kết quả", complete: "Đã kết luận", archived: "Đã lưu kho" };
const VARIANT_STATUS = { draft: "Bản nháp", ready: "Sẵn sàng đăng", published: "Đã đăng", paused: "Tạm dừng", reviewed: "Đã đọc kết quả" };
const METRIC_FIELDS = [
  ["views", "Lượt xem Threads"], ["likes", "Thích"], ["replies", "Phản hồi"],
  ["reposts", "Đăng lại"], ["quotes", "Trích dẫn"],
];

const briefFromRow = (row) => ({
  audience: row.audience, customerProblem: row.customer_problem, angle: row.angle,
  proof: row.proof, offer: row.offer, cta: row.cta, hypothesis: row.hypothesis,
});

const compactNumber = (value) => new Intl.NumberFormat("vi-VN", { notation: Number(value) > 9999 ? "compact" : "standard" }).format(Number(value || 0));
const percent = (part, whole) => part != null && whole != null && Number(whole) > 0 ? `${Math.round((Number(part) / Number(whole)) * 100)}%` : "—";

function Funnel({ variant }) {
  const manual = variant.manual_metrics || {};
  const outcomes = variant.outcomes || {};
  const stages = [
    ["Threads", knowledgeMetric(manual.views)], ["Vào trang mẫu", knowledgeMetric(outcomes.visitors)],
    ["Yêu cầu mẫu", knowledgeMetric(outcomes.qualified_requests)], ["Đã gửi mẫu", knowledgeMetric(outcomes.samples_sent)],
    ["Yêu cầu có đơn về sau", knowledgeMetric(outcomes.first_orders)],
  ];
  const max = Math.max(1, ...stages.map(([, value]) => Number(value || 0)));
  return <div className={styles.funnel} aria-label="Đường chuyển đổi từ bài Threads tới đơn sỉ">
    {stages.map(([label, value], index) => <div key={label}>
      <span><b>{label}</b><strong>{value === null ? "Chưa có" : compactNumber(value)}</strong></span>
      <i style={{ "--fill": `${Math.max(value ? 8 : 0, (Number(value || 0) / max) * 100)}%` }}/>
      {index < stages.length - 1 && <small>{percent(stages[index + 1][1], value)}</small>}
    </div>)}
  </div>;
}

function ScoreStrip({ result }) {
  return <div className={styles.scoreStrip}>
    <div className={styles.overall} data-score={result.overall >= 75 ? "good" : result.overall >= 55 ? "mid" : "low"}>
      <strong>{result.overall}</strong><span>/100<small>Dự đoán trước khi đăng</small></span>
    </div>
    <div className={styles.scoreGrid}>{DEFAULT_GROWTH_RUBRIC.map((item) => <span key={item.key} title={item.hint}>
      <i style={{ "--score": `${result.scores[item.key]}%` }}/><small>{item.label}</small><b>{result.scores[item.key]}</b>
    </span>)}</div>
  </div>;
}

function WebsiteFunnel({ snapshot }) {
  const stages = [
    ["Vào trang đối tác", snapshot.wholesale_visitors || 0],
    ["Vào trang mẫu", snapshot.sample_visitors || 0],
    ["Sang nhập thông tin", snapshot.sample_starts || 0],
    ["Gửi yêu cầu mẫu", snapshot.sample_requests || 0],
  ];
  const max = Math.max(1, ...stages.map(([, value]) => Number(value || 0)));
  const sources = (snapshot.by_source || []).slice(0, 5);
  return <section className={styles.websiteFunnel} aria-labelledby="website-funnel-title">
    <header>
      <div><p>Website · {snapshot.days || 30} ngày</p><h2 id="website-funnel-title">Từ người xem thành một lần thử thật.</h2></div>
      <span>{snapshot.sample_clicks || 0} lượt bấm nhận mẫu · {snapshot.trade_leads || 0} yêu cầu trao đổi</span>
    </header>
    <div className={styles.websiteFunnelGrid}>
      <div className={styles.websiteStages}>
        {stages.map(([label, value], index) => <article key={label}>
          <span><b>{label}</b><strong>{compactNumber(value)}</strong></span>
          <i style={{ "--fill": `${Math.max(value ? 7 : 0, Number(value || 0) / max * 100)}%` }}/>
          <small>{index ? `${percent(value, stages[index - 1][1])} từ bước trước` : "Điểm vào luồng B2B"}</small>
        </article>)}
      </div>
      <aside>
        <h3>Nguồn tạo yêu cầu</h3>
        {sources.length ? sources.map((source) => <div key={source.source}>
          <span>{source.source || "direct"}</span><b>{Number(source.sample_requests || 0) + Number(source.trade_leads || 0)}</b>
        </div>) : <p>Chưa có yêu cầu mới trong giai đoạn này. Số liệu sẽ tự tích lũy sau khi bản này được xuất bản.</p>}
      </aside>
    </div>
  </section>;
}

export default function GrowthLab({ supabase, email, role }) {
  const [snapshot, setSnapshot] = useState({ active_prompt: {}, experiments: [] });
  const [websiteFunnel, setWebsiteFunnel] = useState({ days: 30, by_source: [] });
  const [tab, setTab] = useState("experiments");
  const [selectedId, setSelectedId] = useState("");
  const [brief, setBrief] = useState(EMPTY_BRIEF);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingVariant, setEditingVariant] = useState("");
  const [draftText, setDraftText] = useState("");
  const [generationStage, setGenerationStage] = useState("");
  const [navigation, setNavigation] = useState(null);
  const [knowledgeOrigin, setKnowledgeOrigin] = useState(null);
  const briefEdits = useRef(0);
  const knowledgeContext = useRef(null);
  const openedExperiment = useRef("");
  const focusedVariant = useRef("");
  const historicalExperimentId = useRef("");

  const updateBrief = (field, value) => {
    briefEdits.current += 1;
    setBrief((current) => ({ ...current, [field]: value }));
  };

  const [dataFailure,setDataFailure] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
    const [{ data, error: loadError }, { data: funnelData, error: funnelError }] = await Promise.all([
      supabase.rpc("growth_lab_snapshot"),
      supabase.rpc("b2b_conversion_snapshot", { p_days: 30 }),
    ]);
    setDataFailure(Boolean(loadError || funnelError));
    if(loadError || funnelError)return;
    if (loadError) setError("Phòng tăng trưởng chưa đọc được dữ liệu. Cần áp dụng migration 0045_growth_content_lab rồi làm mới.");
    else {
      const nextSnapshot = data || { active_prompt: {}, experiments: [] };
      if (historicalExperimentId.current) {
        const { data: history, error: historyError } = await supabase.rpc("knowledge_centre_snapshot");
        if (historyError) { setDataFailure(true); return; }
        const historical = normalizeKnowledgeSnapshot(history).growth.experiments?.find((item) => item.id === historicalExperimentId.current);
        if (historical && !nextSnapshot.experiments.some((item) => item.id === historical.id)) nextSnapshot.experiments = [...nextSnapshot.experiments, historical];
      }
      setSnapshot(nextSnapshot);
      setSelectedId((current) => current || nextSnapshot.experiments[0]?.id || "");
    }
    if (funnelData) setWebsiteFunnel(funnelData);
    setLoading(false);
    } catch {setDataFailure(true)} finally {setLoading(false)}
  }, [supabase]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const validId = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value || "");
    const requested = { experimentId: params.get("experiment"), variantId: params.get("variant"), topicId: params.get("topic"), angleId: params.get("angle") };
    if (Object.values(requested).some((value) => value && !validId(value))) {
      setError("Liên kết Growth Lab không có mã chủ đề, góc nội dung hoặc thử nghiệm hợp lệ.");
      return;
    }
    setNavigation(requested);
  }, []);
  useEffect(() => {
    const key = navigation?.variantId || navigation?.experimentId;
    if (!key || loading || openedExperiment.current === key) return undefined;
    let cancelled = false;
    const matches = (item) => (!navigation.experimentId || item.id === navigation.experimentId) && (!navigation.variantId || item.variants?.some((variant) => variant.id === navigation.variantId));
    const showExperiment = (experiment) => {
      openedExperiment.current = key;
      setSelectedId(experiment.id);
      setTab("experiments");
    };
    const experiment = snapshot.experiments?.find(matches);
    if (experiment) {
      showExperiment(experiment);
    } else {
      // Knowledge retains referenced archived experiments for publication history.
      const findHistoricalExperiment = async () => {
        try {
          const { data, error: historyError } = await supabase.rpc("knowledge_centre_snapshot");
          if (cancelled) return;
          const historical = !historyError && normalizeKnowledgeSnapshot(data).growth.experiments?.find(matches);
          if (!historical) { setError("Không tìm thấy thử nghiệm trong liên kết này. Hãy mở lại từ sổ thử nghiệm."); return; }
          historicalExperimentId.current = historical.id;
          showExperiment(historical);
          setSnapshot((current) => ({ ...current, experiments: [...(current.experiments || []).filter((item) => item.id !== historical.id), historical] }));
        } catch {
          if (!cancelled) setError("Chưa đọc được thử nghiệm trong liên kết này. Làm mới để thử lại.");
        }
      };
      findHistoricalExperiment();
    }
    return () => { cancelled = true; };
  }, [navigation, loading, snapshot, supabase]);
  useEffect(() => {
    const variantId = navigation?.variantId;
    if (!variantId || focusedVariant.current === variantId || tab !== "experiments" || !snapshot.experiments?.some((item) => item.id === selectedId && item.variants?.some((variant) => variant.id === variantId))) return undefined;
    const timer = window.setTimeout(() => {
      const card = document.getElementById(`growth-variant-${variantId}`);
      if (card) { card.scrollIntoView({ block: "start" }); focusedVariant.current = variantId; }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [navigation, selectedId, snapshot, tab]);
  useEffect(() => {
    if (!navigation || navigation.experimentId || navigation.variantId || (!navigation.topicId && !navigation.angleId)) return undefined;
    let cancelled = false;
    const editsAtStart = briefEdits.current;
    const prefill = async () => {
      try {
        const { data, error: knowledgeError } = await supabase.rpc("knowledge_centre_snapshot");
        if (cancelled) return;
        if (knowledgeError) { setError("Chưa đọc được chủ đề từ Trung tâm kiến thức. Bạn có thể tiếp tục nhập brief."); return; }
        const knowledge = normalizeKnowledgeSnapshot(data);
        const angle = knowledge.angles.find((item) => item.id === navigation.angleId);
        const topic = knowledge.topics.find((item) => item.id === (navigation.topicId || angle?.topic_id));
        if (!topic || (navigation.angleId && (!angle || angle.topic_id !== topic.id))) {
          setError("Chủ đề hoặc góc nội dung trong liên kết không còn phù hợp. Hãy mở lại từ Trung tâm kiến thức.");
          return;
        }
        if (briefEdits.current !== editsAtStart || editsAtStart > 0) {
          setNotice("Đã giữ brief bạn đang nhập. Mở lại góc nội dung để dùng kiến thức cho một phép thử mới.");
          return;
        }
        const prefilled = buildKnowledgeBrief(topic, angle || {}, knowledge);
        knowledgeContext.current = { topic_id: topic.id, angle_id: angle?.id || null };
        setKnowledgeOrigin({ title: topic.title, warnings: prefilled.knowledgeWarnings, context: prefilled.researchContext });
        setBrief(prefilled);
        setTab("new");
      } catch {
        if (!cancelled) setError("Chưa đọc được Trung tâm kiến thức. Brief đang nhập vẫn được giữ.");
      }
    };
    prefill();
    return () => { cancelled = true; };
  }, [navigation, supabase]);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const experiments = snapshot.experiments || [];
  const selected = experiments.find((item) => item.id === selectedId) || experiments[0];
  const activePrompt = snapshot.active_prompt || {};
  const variants = selected?.variants || [];
  const published = experiments.flatMap((item) => item.variants || []).filter((item) => item.status === "published").length;
  const requests = experiments.flatMap((item) => item.variants || []).reduce((sum, item) => sum + Number(item.outcomes?.qualified_requests || 0), 0);
  const orders = experiments.flatMap((item) => item.variants || []).reduce((sum, item) => sum + Number(item.outcomes?.first_orders || 0), 0);

  const requestAiVariants = async (generatedPrompt) => {
    setGenerationStage("Claude đang viết ba cách mở bài…");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error("not_authenticated");
    const response = await fetch("/api/staff/growth/generate", {
      method: "POST",
      headers: { "Authorization": `Bearer ${session.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ brief, prompt: generatedPrompt }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "ai_failed");
    return payload;
  };

  const persistExperiment = async ({ generatedPrompt, generatedVariants, generationModel }) => {
    setGenerationStage("Đang lưu phép thử và chấm độc lập…");
    const { data: experiment, error: experimentError } = await supabase.from("growth_experiments").insert({
      title: brief.title.trim(), audience: brief.audience.trim(), customer_problem: brief.customerProblem.trim(),
      angle: brief.angle.trim(), proof: brief.proof.trim(), offer: brief.offer.trim(), cta: brief.cta.trim(),
      hypothesis: brief.hypothesis.trim(), prompt_version_id: activePrompt.id || null,
      generated_prompt: generatedPrompt, generation_model: generationModel,
      review_on: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    }).select().single();
    if (experimentError) throw new Error("experiment_failed");
    const stamp = Date.now().toString(36).slice(-7);
    const rows = generatedVariants.map((variant, index) => {
      const result = judgeThreadsDraft(variant.text, brief);
      return {
        experiment_id: experiment.id, label: variant.label, tracking_code: `hl-${stamp}-${String.fromCharCode(97 + index)}`,
        post_text: variant.text, judge_scores: { overall: result.overall, ...result.scores }, judge_notes: result.notes,
        ai_rationale: variant.rationale || "", generation_model: generationModel,
      };
    });
    const { data: createdVariants, error: variantsError } = await supabase.from("growth_variants").insert(rows).select("id");
    if (variantsError) throw new Error("variants_failed");
    let linkFailures = 0;
    const context = knowledgeContext.current;
    if (context) {
      setGenerationStage("Đang nối các bản nháp với chủ đề kiến thức…");
      const linked = await Promise.allSettled((createdVariants || []).map(async (variant) => supabase.rpc("save_knowledge_post", {
        p_id: null, p_expected_version: null,
        p_fields: { ...context, growth_variant_id: variant.id },
      })));
      linkFailures = linked.filter((result) => result.status === "rejected" || result.value?.error).length;
      if (!createdVariants?.length) linkFailures = rows.length;
    }
    return { experiment, linkFailures };
  };

  const createExperiment = async (event, useAi = true) => {
    event?.preventDefault();
    if (!brief.title.trim()) { setError("Đặt tên thử nghiệm theo điều bạn muốn học, không theo tên bài đăng."); return; }
    if (![brief.audience, brief.customerProblem, brief.offer, brief.cta].every((value) => value.trim()) || (knowledgeContext.current && !brief.proof.trim())) {
      setError("Điền người đọc, vấn đề thực tế, bằng chứng được phép dùng, đề nghị và hành động mong muốn trước khi tạo nội dung.");
      return;
    }
    setSaving(true); setError("");
    const generatedPrompt = buildGrowthPrompt(brief);
    try {
      const generated = useAi
        ? await requestAiVariants(generatedPrompt)
        : { model: "Mẫu có sẵn v1", variants: starterVariants(brief).map((variant) => ({ ...variant, rationale: "Mẫu dự phòng theo brief; chưa qua Claude." })) };
      const { experiment, linkFailures } = await persistExperiment({
        generatedPrompt, generatedVariants: generated.variants, generationModel: generated.model,
      });
      knowledgeContext.current = null;
      setKnowledgeOrigin(null);
      setBrief(EMPTY_BRIEF); setSelectedId(experiment.id); setTab("experiments");
      setNotice(useAi ? `Đã tạo 3 bản bằng ${generated.model}; bộ chấm quy tắc đã kiểm tra lại.` : "Đã tạo 3 bản từ mẫu có sẵn.");
      await load();
      if (linkFailures) setError(`Thử nghiệm đã tạo thành công, nhưng ${linkFailures} bản chưa nối được với Trung tâm kiến thức. Không cần tạo lại thử nghiệm; mở chủ đề để nối các bản đã có.`);
    } catch (createError) {
      const messages = {
        ai_not_configured: "Chưa bật Claude (ANTHROPIC_API_KEY) cho production. Bạn vẫn có thể dùng mẫu có sẵn bên dưới.",
        rate_limited: "Đã dùng 20 lượt tạo trong một giờ. Chờ một lúc rồi thử lại.",
        ai_unreachable: "Chưa kết nối được Claude. Thử lại hoặc dùng mẫu có sẵn.",
        ai_failed: "Claude chưa tạo được nội dung. Kiểm tra API key hoặc hạn mức thanh toán rồi thử lại.",
        ai_refused: "Claude từ chối brief này. Hãy chỉnh lại nội dung brief.",
        invalid_ai_response: "Kết quả AI không đạt cấu trúc an toàn để lưu. Hãy thử tạo lại.",
        invalid_brief: "Brief còn thiếu người đọc, vấn đề, đề nghị hoặc hành động mong muốn. Bổ sung rồi tạo lại.",
        experiment_failed: "Chưa lưu được phép thử. Cần áp dụng migration Growth AI rồi làm mới.",
        variants_failed: "Đã tạo brief nhưng chưa lưu được ba bản nháp.",
        not_authenticated: "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.",
      };
      setError(messages[createError.message] || "Chưa tạo được phép thử. Hãy thử lại.");
    } finally {
      setGenerationStage(""); setSaving(false);
    }
  };

  const patchVariant = async (variant, changes, message) => {
    setSaving(true); setError("");
    const { error: saveError } = await supabase.from("growth_variants").update({ ...changes, updated_at: new Date().toISOString() }).eq("id", variant.id);
    setSaving(false);
    if (saveError) { setError("Chưa lưu được bản nháp. Làm mới rồi thử lại."); return false; }
    if (message) setNotice(message);
    await load(); return true;
  };

  const saveDraft = async (variant) => {
    const result = judgeThreadsDraft(draftText, briefFromRow(selected));
    const saved = await patchVariant(variant, {
      post_text: draftText, judge_scores: { overall: result.overall, ...result.scores }, judge_notes: result.notes,
    }, "Đã lưu và chấm lại bản nháp.");
    if (saved) setEditingVariant("");
  };

  const copyText = async (variant) => {
    const text = variant.post_text.replaceAll("[LINK_SAMPLE]", trackingUrl(variant.tracking_code));
    await navigator.clipboard.writeText(text); setNotice("Đã sao chép bài kèm link theo dõi riêng.");
  };

  const copyPrompt = async () => {
    await navigator.clipboard.writeText(selected.generated_prompt); setNotice("Đã sao chép prompt để tạo thêm phương án.");
  };

  const setExperimentStatus = async (status) => {
    setSaving(true);
    const { error: saveError } = await supabase.from("growth_experiments").update({ status, updated_at: new Date().toISOString() }).eq("id", selected.id);
    setSaving(false);
    if (saveError) setError("Chưa đổi được trạng thái thử nghiệm.");
    else { setNotice(status === "running" ? "Thử nghiệm đã bắt đầu." : "Đã chuyển sang đọc kết quả."); await load(); }
  };

  const learningRows = useMemo(() => experiments.map((experiment) => {
    const candidates = (experiment.variants || []).filter((variant) => Number(variant.outcomes?.visitors || 0) > 0);
    const best = [...candidates].sort((a, b) => {
      const aRate = Number(a.outcomes?.qualified_requests || 0) / Math.max(1, Number(a.outcomes?.visitors || 0));
      const bRate = Number(b.outcomes?.qualified_requests || 0) / Math.max(1, Number(b.outcomes?.visitors || 0));
      return bRate - aRate;
    })[0];
    return { experiment, best, enough: candidates.reduce((sum, variant) => sum + Number(variant.outcomes?.visitors || 0), 0) >= 20 };
  }), [experiments]);

  if(dataFailure)return <LoadFailure onRetry={load} loading={loading}/>;
  return <main className={styles.shell}>
    <header className={styles.topbar}>
      <div><Link href="/admin"><ArrowLeft/>Bảng điều khiển</Link><Link href="/admin/knowledge"><Lightbulb/>Trung tâm kiến thức</Link><span>Growth lab · prompt v{activePrompt.version || "—"}</span></div>
      <div><span><b>{email}</b><small>{role}</small></span><button onClick={load} disabled={loading} title="Đọc lại kết quả mới nhất từ sample và đơn hàng"><RefreshCw className={loading ? styles.spin : ""}/></button></div>
    </header>

    <section className={styles.hero}>
      <div><p>Phòng tăng trưởng</p><h1>Nội dung & hiệu quả</h1><span>Không hỏi bài nào nhiều like nhất. Hỏi cách mở bài nào đưa đúng quán tới một lần thử thật.</span></div>
      <div className={styles.heroPath} aria-label="Mục tiêu của phòng tăng trưởng">
        <span><Send/>Bài Threads</span><i/><span><Link2/>Trang sample</span><i/><span><Beaker/>Thử tại quán</span><i/><span><TrendingUp/>Đơn sỉ</span>
      </div>
    </section>

    {error && <p className={styles.error} role="alert">{error}<button onClick={() => setError("")}>×</button></p>}
    {notice && <p className={styles.notice} role="status"><Check/>{notice}</p>}

    <section className={styles.metrics} aria-label="Kết quả phòng tăng trưởng">
      <article><span>Thử nghiệm</span><b>{experiments.length}</b><small>{published} bài đang đo</small></article>
      <article><span>Yêu cầu đúng đối tượng</span><b>{requests}</b><small>từ link thử nghiệm</small></article>
      <article><span>Yêu cầu có đơn về sau</span><b>{orders}</b><small>khớp số điện thoại · chưa phải số đơn</small></article>
      <article><span>Nguyên tắc</span><b>Người duyệt</b><small>máy chỉ đề xuất thay đổi</small></article>
    </section>

    {["admin", "manager"].includes(role) && <MetaInsights supabase={supabase}/>}
    <WebsiteFunnel snapshot={websiteFunnel}/>

    <nav className={styles.tabs} aria-label="Phòng tăng trưởng">
      <button data-active={tab === "experiments"} onClick={() => setTab("experiments")}><FlaskConical/>Thử nghiệm</button>
      <button data-active={tab === "new"} onClick={() => setTab("new")}><Plus/>Tạo phép thử</button>
      <button data-active={tab === "learnings"} onClick={() => setTab("learnings")}><Lightbulb/>Bài học</button>
    </nav>

    {tab === "new" && <section className={styles.newExperiment}>
      <header><div><p>Brief có kiểm soát</p><h2>Chỉ thay một điều mỗi lần.</h2></div><span>Đầu ra: 3 cách mở bài · cùng offer · cùng CTA</span></header>
      {knowledgeOrigin && <aside><Lightbulb/><div><b>Từ chủ đề: {knowledgeOrigin.title}</b><p>{knowledgeOrigin.warnings.length ? "Kiến thức đang là nháp. Chọn bằng chứng đã kiểm tra trước khi tạo bài." : "Chọn chi tiết đã kiểm tra để dùng làm bằng chứng trong bài."}</p><details><summary>Đọc kiến thức và nguồn trước khi viết</summary><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{knowledgeOrigin.context}</p></details></div></aside>}
      <form onSubmit={(event) => createExperiment(event, true)}>
        <label className={styles.wide}><span>Tên điều muốn học</span><input required maxLength={180} value={brief.title} onChange={(event) => updateBrief("title", event.target.value)} placeholder="Ví dụ: Mở bằng nỗi khó công thức hay lời mời thử?"/></label>
        <label><span>Người đọc</span><textarea rows="3" value={brief.audience} onChange={(event) => updateBrief("audience", event.target.value)}/></label>
        <label><span>Vấn đề đang gặp</span><textarea rows="3" value={brief.customerProblem} onChange={(event) => updateBrief("customerProblem", event.target.value)}/></label>
        <label><span>Góc tiếp cận</span><textarea rows="3" value={brief.angle} onChange={(event) => updateBrief("angle", event.target.value)}/></label>
        <label><span>Bằng chứng được phép dùng</span><textarea rows="3" value={brief.proof} onChange={(event) => updateBrief("proof", event.target.value)}/></label>
        <label><span>Đề nghị</span><textarea rows="3" value={brief.offer} onChange={(event) => updateBrief("offer", event.target.value)}/></label>
        <label><span>Hành động mong muốn</span><textarea rows="3" value={brief.cta} onChange={(event) => updateBrief("cta", event.target.value)}/></label>
        <label className={styles.wide}><span>Giả thuyết</span><textarea rows="3" value={brief.hypothesis} onChange={(event) => updateBrief("hypothesis", event.target.value)}/></label>
        <aside><Target/><div><b>Claude viết, Hoàng Long kiểm soát</b><p>AI tạo 3 cách mở bài. Sau đó bộ chấm độc lập kiểm tra: {DEFAULT_GROWTH_RUBRIC.map((item) => item.label).join(" · ")}.</p></div></aside>
        <div className={styles.generationActions}>
          <span>{generationStage || "API key chỉ nằm trên máy chủ; nội dung chưa tự đăng."}</span>
          <button type="button" onClick={(event) => createExperiment(event, false)} disabled={saving || !brief.title.trim()}>Dùng mẫu có sẵn</button>
          <button className={styles.primary} disabled={saving || !brief.title.trim()}>{saving ? <LoaderCircle className={styles.spin}/> : <Sparkles/>}Tạo bằng Claude</button>
        </div>
      </form>
    </section>}

    {tab === "experiments" && <div className={styles.experimentLayout}>
      <aside className={styles.experimentList}>
        <header><p>Sổ thử nghiệm</p><button onClick={() => setTab("new")}><Plus/><span>Tạo mới</span></button></header>
        {experiments.length ? experiments.map((item) => <button key={item.id} data-active={item.id === selected?.id} onClick={() => setSelectedId(item.id)}>
          <span><small>{STATUS_LABEL[item.status]}</small><b>{item.title}</b><em>{new Date(item.created_at).toLocaleDateString("vi-VN")}</em></span><ChevronRight/>
        </button>) : <div className={styles.empty}><FlaskConical/><b>Chưa có phép thử.</b><p>Tạo một brief để có ba cách mở bài đầu tiên.</p></div>}
      </aside>

      {selected && <section className={styles.experimentDetail}>
        <header className={styles.experimentHead}>
          <div><p>{STATUS_LABEL[selected.status]} · đọc kết quả {selected.review_on ? new Date(selected.review_on).toLocaleDateString("vi-VN") : "sau 7 ngày"}</p><h2>{selected.title}</h2><span>{selected.hypothesis}</span>{selected.generation_model && <em className={styles.modelBadge}><Sparkles/>{selected.generation_model} tạo nháp · người duyệt quyết định</em>}</div>
          <div>{selected.status === "draft" && <button onClick={() => setExperimentStatus("running")} disabled={saving}><Send/>Bắt đầu thử</button>}{selected.status === "running" && <button onClick={() => setExperimentStatus("review")} disabled={saving}><BarChart3/>Đọc kết quả</button>}</div>
        </header>

        <details className={styles.promptBox}>
          <summary><span><Sparkles/><b>Prompt đang dùng</b><small>Phiên bản {activePrompt.version || 1} · mở để xem và sao chép</small></span><ChevronRight/></summary>
          <pre>{selected.generated_prompt}</pre><button onClick={copyPrompt}><Clipboard/>Sao chép prompt</button>
        </details>

        <div className={styles.variantStack}>{variants.map((variant) => {
          const result = judgeThreadsDraft(editingVariant === variant.id ? draftText : variant.post_text, briefFromRow(selected));
          const link = trackingUrl(variant.tracking_code);
          return <article className={styles.variant} key={variant.id} id={`growth-variant-${variant.id}`}>
            <header><div><small>{VARIANT_STATUS[variant.status]}</small><h3>{variant.label}</h3></div><code>{variant.tracking_code}</code></header>
            <ScoreStrip result={result}/>
            {editingVariant === variant.id ? <div className={styles.draftEditor}><textarea rows="9" value={draftText} onChange={(event) => setDraftText(event.target.value)}/><div><span>{result.characterCount} ký tự</span><button onClick={() => setEditingVariant("")}>Hủy</button><button onClick={() => saveDraft(variant)} disabled={saving}><Save/>Lưu & chấm lại</button></div></div> : <div className={styles.postText}>{variant.post_text.split("\n").map((line, index) => <p key={index}>{line || " "}</p>)}</div>}
            {variant.ai_rationale && <p className={styles.aiRationale}><Sparkles/><span><b>Điều đang được thử</b>{variant.ai_rationale}</span></p>}
            {result.notes.length > 0 && <div className={styles.judgeNotes}><b>Máy đề nghị sửa trước khi đăng</b>{result.notes.slice(0, 3).map((note) => <p key={note}>{note}</p>)}</div>}
            <div className={styles.trackingLink}><Link2/><span><small>Link riêng của bản này</small><code>{link}</code></span><button onClick={() => navigator.clipboard.writeText(link).then(() => setNotice("Đã sao chép link theo dõi."))}><Clipboard/></button></div>
            <div className={styles.variantActions}>
              <button onClick={() => { setEditingVariant(variant.id); setDraftText(variant.post_text); }}><PencilLine/>Sửa bài</button>
              <button onClick={() => copyText(variant)}><Clipboard/>Sao chép để đăng</button>
              {variant.status === "draft" && <button onClick={() => patchVariant(variant, { status: "ready" }, "Bản nháp đã sẵn sàng đăng.")}><Check/>Chốt bản</button>}
            </div>
            <details className={styles.publishPanel} open={variant.status === "published"}>
              <summary><span><Send/><b>{variant.status === "published" ? "Bài đang được đo" : "Sau khi đăng Threads"}</b></span><ChevronRight/></summary>
              <label>URL bài Threads<input defaultValue={variant.threads_post_url} placeholder="https://www.threads.net/@.../post/..." onBlur={(event) => {
                const url = event.target.value.trim();
                if (url && !safeKnowledgeUrl(url).startsWith("https://")) { setError("Đường dẫn bài đăng cần bắt đầu bằng HTTPS và không chứa thông tin đăng nhập."); return; }
                if (url !== variant.threads_post_url) patchVariant(variant, { threads_post_url: url, status: url ? "published" : variant.status, published_at: url && !variant.published_at ? new Date().toISOString() : variant.published_at }, url ? "Đã nối bài Threads với đường chuyển đổi." : "Đã lưu.");
              }}/></label>
              <div className={styles.manualMetrics}>{METRIC_FIELDS.map(([key, label]) => <label key={key}><span>{label}</span><input type="number" min="0" max="1000000000000000" step="1" defaultValue={variant.manual_metrics?.[key] ?? ""} onBlur={(event) => {
                const raw = event.target.value.trim();
                const value = raw ? knowledgeMetric(raw) : null;
                if (raw && (value === null || !Number.isInteger(value))) { setError("Số liệu Threads cần là số nguyên không âm, tối đa 10¹⁵."); return; }
                if (value !== knowledgeMetric(variant.manual_metrics?.[key])) {
                  const metrics = { ...(variant.manual_metrics || {}) };
                  if (value === null) delete metrics[key]; else metrics[key] = value;
                  patchVariant(variant, { manual_metrics: metrics }, "Đã cập nhật insight từ Threads.");
                }
              }}/></label>)}</div>
            </details>
            <Funnel variant={variant}/>
            {safeKnowledgeUrl(variant.threads_post_url) && <a className={styles.external} href={safeKnowledgeUrl(variant.threads_post_url)} target="_blank" rel="noreferrer">Mở bài trên Threads<ExternalLink/></a>}
          </article>;
        })}</div>
      </section>}
    </div>}

    {tab === "learnings" && <section className={styles.learnings}>
      <header><div><p>Vòng lặp có người duyệt</p><h2>Bằng chứng trước, sửa prompt sau.</h2></div><span>Không rút kết luận từ một bài viral.</span></header>
      <div className={styles.learningGrid}>
        <article className={styles.promptVersion}><span>Prompt đang hoạt động</span><b>v{activePrompt.version || 1} · {activePrompt.name || "Bài Threads dẫn tới bộ mẫu"}</b><p>{activePrompt.instruction}</p><small>{activePrompt.change_reason}</small></article>
        {learningRows.map(({ experiment, best, enough }) => <article key={experiment.id} data-ready={enough}>
          <header><span>{STATUS_LABEL[experiment.status]}</span><b>{experiment.title}</b></header>
          {!best ? <p>Chưa có lượt vào trang sample từ link thử nghiệm. Tiếp tục chạy trước khi thay prompt.</p> : !enough ? <p><strong>{best.label}</strong> đang dẫn đầu, nhưng tổng mẫu quan sát còn ít. Giữ nguyên prompt và thu thêm dữ liệu.</p> : <p><strong>{best.label}</strong> đang tạo tỷ lệ yêu cầu mẫu tốt nhất: {percent(best.outcomes?.qualified_requests, best.outcomes?.visitors)}. Đề xuất dùng cách mở này làm giả thuyết cho phép thử tiếp theo—chưa tự thay prompt gốc.</p>}
          <footer><span>{best?.outcomes?.visitors || 0} khách vào trang</span><span>{best?.outcomes?.qualified_requests || 0} yêu cầu phù hợp</span></footer>
        </article>)}
      </div>
    </section>}

    <footer className={styles.footer}><span>Hoàng Long · Phòng tăng trưởng</span><p>Điểm chấm là dự đoán. Sample và đơn hàng mới là kết quả.</p><Link href="/sample" target="_blank">Mở trang sample<ArrowRight/></Link></footer>
  </main>;
}
