"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { topics, matches, wav } from "@/lib/call-digest.mjs";
import Script from "next/script";
import Recorder from "./Recorder";
import {archive, retrieve, clientId} from "./drive";
import s from "./calls.module.css";

async function analyze(body) {
  const res = await fetch("/api/admin/conversations", { method:"POST", body, headers:{"X-Call-Consent":"yes"} });
  if (!res.ok) throw Error(({403:"Đăng nhập lại bằng tài khoản quản trị.",503:"Chưa cấu hình OpenAI.",429:"AI đang quá tải hoặc hết hạn mức."})[res.status] || "Không xử lý được nội dung. Hãy thử lại.");
  return res.json();
}

async function transcribe(file, progress) {
  if (file.size > 80000000) throw Error("Vui lòng chia tệp dưới 80 MB.");
  const ctx = new OfflineAudioContext(1, 1, 16000);
  const buffer = await ctx.decodeAudioData(await file.arrayBuffer()).catch(() => null);
  if (!buffer) throw Error("Không đọc được âm thanh. Thử M4A, MP3 hoặc WAV.");
  if (buffer.duration > 1800) throw Error("Vui lòng chia bản ghi thành các đoạn tối đa 30 phút.");
  const mono = buffer.getChannelData(0).slice();
  for (let c=1; c<buffer.numberOfChannels; c++) {
    const channel = buffer.getChannelData(c);
    for (let i=0; i<mono.length; i++) mono[i] += channel[i];
  }
  const lines = [];
  for (let start=0; start<mono.length;) {
    let end = Math.min(start + 90*16000, mono.length);
    if (end < mono.length) {
      // Prefer a quiet boundary in the last five seconds.
      let best = Infinity; const limit=end-80000;
      for (let i=end; i>limit; i-=1600) {
        let energy=0;
        for (let j=i-1600; j<i; j++) energy+=mono[j]*mono[j];
        if (energy<best) { best=energy; end=i; }
        if (best===0) break;
      }
    }
    progress("Đang chép lời · " + Math.floor(100*start/mono.length) + "%");
    const samples = mono.subarray(start,end);
    if (buffer.numberOfChannels>1) samples.forEach((v,i)=>{samples[i]=v/buffer.numberOfChannels;});
    const {text} = await analyze(wav(samples));
    const seconds = Math.floor(start/16000);
    if (text.trim()) lines.push("["+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")+"] "+text.trim());
    start = end;
  }
  if (!lines.length) throw Error("Không nhận ra lời nói.");
  return lines.join("\n");
}

const localTime = () => new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
export default function Conversations({userId}) {
  const db = useMemo(()=>createClient(),[]);
  const [rows,setRows] = useState(null), [error,setError] = useState(""), [busy,setBusy] = useState("");
  const [q,query] = useState(""), [tag,filter] = useState(""), [pending,toggle] = useState(false);
  const [open,show] = useState(false), [text,write] = useState(""), [file,pick] = useState(null);
  const [draft,review] = useState(null), [consent,agree] = useState(false);
  const [recording,lock]=useState(false), [driveId,link]=useState("");
  const [session,reset]=useState(0);
  function selectFile(f) {pick(f);write("");review(null);link("");}
  function rescan(r) {
    run(async()=>{
      const audio=await retrieve(r.drive_id);
      selectFile(audio);link(r.drive_id);agree(false);show(true);
      const form=document.getElementById("call-editor");
      form.elements.contact.value=r.contact;
      form.elements.source.value=r.source;
      const date=new Date(r.called_at);
      form.elements.time.value=new Date(date-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
      window.scrollTo(0,0);
    });
  }
  const [url,preview] = useState("");
  useEffect(()=>{
    if (!file) return;
    const src=URL.createObjectURL(file);
    preview(src);
    return ()=>URL.revokeObjectURL(src);
  },[file]);
  useEffect(()=>{
    let active=true;
    async function load() {
      const all=[];
      for (;;) {
        const {data,error} = await db.from("private_conversations").select("*").eq("owner_id",userId)
          .order("called_at",{ascending:false}).order("id").range(all.length,all.length+99);
        if (!active) return;
        if (error) {setError("Không mở được thư viện. Kiểm tra kết nối và bảng private_conversations.");return;}
        all.push(...data);
        if (data.length<100) {setRows(all);return;}
      }
    }
    load().catch(()=>{if(active)setError("Không tải được dữ liệu.");});
    return ()=>{active=false;};
  },[db,userId]);
  const visible=useMemo(()=>(rows||[]).filter(r=>matches(r,q,tag,pending)),[rows,q,tag,pending]);

  async function run(job) {
    setError("");setBusy("Đang xử lý…");
    try { await job(); } catch(e) { setError(e.message || "Thử lại sau."); }
    finally {setBusy("");}
  }
  function submit(e) {
    e.preventDefault();
    if (recording || busy || !consent) return;
    const form=new FormData(e.currentTarget);
    run(async()=>{
      if (!text.trim() && file) {write(await transcribe(file,setBusy));return;}
      if (!text.trim() || text.length>100000) throw Error("Cần lời thoại từ 1 đến 100.000 ký tự.");
      if (!draft) {setBusy("Đang tóm tắt…");review(await analyze(text));return;}
      if (file && !driveId && !confirm("Chưa lưu lên Drive. Bạn đã giữ bản gốc và muốn tiếp tục?")) return;
      const row={owner_id:userId,contact:form.get("contact").trim(),source:form.get("source"),
        called_at:new Date(form.get("time")).toISOString(),transcript:text,drive_id:driveId||null,digest:{...draft,
          tasks:draft.tasks.filter(t=>t.text.trim()), decisions:draft.decisions.filter(Boolean),check:draft.check.filter(Boolean)}};
      const {data,error}=await db.from("private_conversations").insert(row).select().single();
      if (error) throw Error("Không lưu được. Kiểm tra tên người gọi và kết nối.");
      setRows(old=>[data,...old].sort((a,b)=>Date.parse(b.called_at)-Date.parse(a.called_at)));
      reset(v=>v+1);link("");show(false);write("");pick(null);review(null);agree(false);query("");filter("");toggle(false);
    });
  }
  function change(row,digest) {
    run(async()=>{
      const table=db.from("private_conversations");
      const {error}=await (digest?table.update({digest}):table.delete()).eq("id",row.id).eq("owner_id",userId).select("id").single();
      if(error) throw Error("Chưa cập nhật được. Tải lại trang để thử lại.");
      setRows(old=>digest?old.map(r=>r.id===row.id?{...r,digest}:r):old.filter(r=>r.id!==row.id));
    });
  }
  return <main className={s.page}>
    {clientId && <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive"/>}
    <header><div><small>HOÀNG LONG　/　RIÊNG TƯ</small><h1>Cuộc gọi</h1></div>
      <button disabled={!!busy || recording || !rows} onClick={()=>show(!open)}>{open?"Thu gọn":"+ Thêm cuộc gọi"}</button></header>
    {error && <p role="alert">{error}</p>}
    <div role="status">{busy || (!rows && !error ? "Đang tải…":"")}</div>
    <form id="call-editor" key={session} hidden={!open} onSubmit={submit}>
      <label><input type="checkbox" disabled={recording||!!busy} checked={consent} onChange={e=>agree(e.target.checked)}/> Tôi đã có sự đồng ý để ghi âm và xử lý bằng OpenAI. Chỉ lưu âm thanh lên Google Drive khi bấm lưu bản gốc.</label>
      {!file && !text && <Recorder consent={consent && !busy} lock={lock} onFile={selectFile}/>}
      <fieldset disabled={!!busy||recording}>
      <label>Người trao đổi<input name="contact" required maxLength={160} pattern=".*\S.*" placeholder="Tên hoặc công ty"/></label>
      <label>Kênh<select name="source"><option>Zalo</option><option>Điện thoại</option><option>Gặp trực tiếp</option><option>Khác</option></select></label>
      <label>Thời điểm<input required type="datetime-local" name="time" defaultValue={localTime()}/></label>
      <label>Bản ghi · tối đa 30 phút và 80 MB<input type="file" accept="audio/*,.m4a,.mp3,.wav" onChange={e=>{selectFile(e.target.files[0]);}}/></label>
      {file && <>
        <audio controls src={url}/>
        <a download={file.name||"call"} href={url}>Tải bản gốc</a>
        {driveId ? <a href={"https://drive.google.com/open?id="+encodeURIComponent(driveId)} target="_blank" rel="noreferrer">Đã lưu trên Drive ↗</a> :
          clientId ? <button type="button" disabled={!consent} onClick={()=>run(async()=>{setBusy("Đang lưu bản gốc…");link(await archive(file));})}>Lưu bản gốc lên Google Drive</button> :
          <p>Chưa cấu hình Drive. Tải bản gốc trước khi lưu ghi chú.</p>}
        {!driveId && <p>Âm thanh sẽ mất khỏi trình duyệt khi lưu hoặc rời trang.</p>}
      </>}
      <label>Lời thoại<textarea rows={5} value={text} placeholder="Dán lời thoại hoặc chọn bản ghi phía trên." onChange={e=>{write(e.target.value);review(null);}}/></label>
      {draft && <>
        <strong>Kiểm tra giá, số lượng và cam kết trước khi lưu</strong>
        <textarea aria-label="Tóm tắt" rows={3} value={draft.summary} onChange={e=>review({...draft,summary:e.target.value})}/>
        <div>{topics.map(t=><button type="button" key={t} aria-pressed={draft.tags.includes(t)} onClick={()=>review({...draft,tags:draft.tags.includes(t)?draft.tags.filter(v=>v!==t):[...draft.tags,t]})}>{t}</button>)}</div>
        {Object.entries({decisions:"Đã thống nhất",tasks:"Việc cần làm",check:"Cần xác minh"}).map(([key,label])=>
          <label key={key}>{label} · mỗi dòng một mục<textarea rows={2} value={draft[key].map(v=>v.text??v).join("\n")} onChange={e=>review({...draft,[key]:e.target.value.split("\n").map(v=>key==="tasks"?{text:v,done:false}:v)})}/></label>)}
      </>}
      <button type="button" onClick={()=>{if(confirm("Bỏ bản nháp? Tệp trên Drive vẫn được giữ.")){reset(v=>v+1);selectFile(null);agree(false);show(false);}}}>Bỏ bản nháp</button>
      <button disabled={!consent || (!file&&!text.trim()) || (draft&&!draft.summary.trim())}>{draft?"Xác nhận và lưu":text.trim()?"Tóm tắt bằng AI":"Chép lời bản ghi"}</button>
    </fieldset></form>
    {rows && <>
      <input type="search" aria-label="Tìm cuộc gọi" value={q} onChange={e=>query(e.target.value)} placeholder="Tìm tên, sản phẩm, lời thoại…"/>
      <nav><select aria-label="Chủ đề" value={tag} onChange={e=>filter(e.target.value)}><option value="">Mọi chủ đề</option>{topics.map(t=><option key={t}>{t}</option>)}</select>
        <button aria-pressed={pending} onClick={()=>toggle(!pending)}>Còn việc cần làm</button></nav>
      <p>{visible.length} cuộc gọi · {visible.flatMap(r=>r.digest.tasks).filter(t=>!t.done).length} việc chưa xong</p>
      {!visible.length && <article>{rows.length?"Không có kết quả phù hợp.":"Thêm cuộc gọi đầu tiên từ Ghi chú trên iPhone, máy ghi âm hoặc lời thoại đã có."}</article>}
      {visible.map(r=><article key={r.id}>
        <small>{new Date(r.called_at).toLocaleString("vi-VN")} · {r.source}</small>
        <h2>{r.contact}</h2><small>{r.digest.tags.join("　·　")}</small>
        <p>{r.digest.summary}</p>
        {r.digest.tasks.map((t,i)=><label key={i}><input type="checkbox" disabled={!!busy} checked={t.done} onChange={()=>change(r,{...r.digest,tasks:r.digest.tasks.map((v,j)=>j===i?{...v,done:!v.done}:v)})}/>{t.done?<s>{t.text}</s>:t.text}</label>)}
        {r.digest.decisions.map((v,i)=><p key={i}><b>Đã thống nhất · </b>{v}</p>)}
        {r.digest.check.map((v,i)=><p key={i}><b>Cần xác minh · </b>{v}</p>)}
        {r.drive_id && <div>
          <a target="_blank" rel="noreferrer" href={"https://drive.google.com/open?id="+encodeURIComponent(r.drive_id)}>Nghe trên Drive ↗</a>
          <button disabled={!!busy || recording || !!file || !!text || open} onClick={()=>rescan(r)}>Chép lại thành bản mới</button>
        </div>}
        <details><summary>Lời thoại</summary><p style={{whiteSpace:"pre-wrap"}}>{r.transcript}</p>
          <button disabled={!!busy} onClick={()=>{if(confirm("Xóa vĩnh viễn lời thoại và ghi chú này? Bản gốc trên Drive vẫn được giữ."))change(r,null);}}>Xóa cuộc gọi</button></details>
      </article>)}
    </>}
  </main>;
}
