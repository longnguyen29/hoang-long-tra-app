"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { topics, matches, wav } from "@/lib/call-digest.mjs";
import Script from "next/script";
import AndroidPair from "./AndroidPair";
import Recorder from "./Recorder";
import {archive, retrieve, clientId} from "./drive";
import s from "./calls.module.css";

async function analyze(body,progress,attempt=0) {
  const stage=typeof body==="string"?"Tóm tắt":"Chép lời";
  const res=await fetch("/api/admin/conversations",{method:"POST",body,headers:{"X-Call-Consent":"yes"}})
    .catch(()=>{throw Error(stage+" bị gián đoạn. Kiểm tra mạng rồi thử lại.");});
  if(res.ok)return res.json();
  const {code,retryAfter}=await res.json().catch(()=>({}));
  if(code==="rate" && retryAfter>0 && retryAfter<=15 && attempt<2){
    progress(stage+" tạm giới hạn. Tự thử lại sau "+retryAfter+" giây…");
    await new Promise(resolve=>setTimeout(resolve,retryAfter*1000));
    progress("Đang thử lại…");
    return analyze(body,progress,attempt+1);
  }
  const reason={
    quota:"OpenAI API đã hết hạn mức hoặc chạm giới hạn chi tiêu. Kiểm tra Billing và Limits của dự án trước khi thử lại.",
    rate:"Đang giới hạn tốc độ. Thử lại sau "+retryAfter+" giây.",
    unknown_limit:"OpenAI trả lỗi 429 chưa rõ nguyên nhân. Hãy lưu bản ghi trước.",
    credentials:"Cần kiểm tra khóa và quyền truy cập OpenAI của máy chủ.",
    model:"Máy chủ chưa truy cập được mô hình AI đã chọn.",
    size:"Tệp vượt giới hạn xử lý của AI.",
    invalid:"OpenAI từ chối dữ liệu. Kiểm tra định dạng và thời lượng."
  }[code] || ({403:"Đăng nhập lại bằng tài khoản quản trị.",503:"Chưa cấu hình OpenAI."})[res.status];
  throw Error(stage+" chưa xong. "+(reason||"Dịch vụ chưa phản hồi. Thử lại sau."));
}

async function transcribe(file,progress,checkpoint) {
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
  if(checkpoint.next>=mono.length){checkpoint.next=0;checkpoint.lines=[];}
  const lines = checkpoint.lines;
  for (let start=checkpoint.next; start<mono.length;) {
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
    const {text} = await analyze(wav(samples),progress);
    const seconds = Math.floor(start/16000);
    if (text.trim()) lines.push("["+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")+"] "+text.trim());
    checkpoint.next=end;
    start = end;
  }
  if (!lines.length) {checkpoint.next=0;throw Error("Không nhận ra lời nói.");}
  return lines.join("\n");
}

const localTime = () => new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
export default function Conversations({userId}) {
  const db = useMemo(()=>createClient(),[]);
  const [version,refresh]=useState(0);
  const [rows,setRows] = useState(null), [error,setError] = useState(""), [busy,setBusy] = useState("");
  const [q,query] = useState(""), [tag,filter] = useState(""), [pending,toggle] = useState(false);
  const [open,show] = useState(false), [text,write] = useState(""), [file,pick] = useState(null);
  const [draft,review] = useState(null), [consent,agree] = useState(false);
  const [recording,lock]=useState(false), [driveId,link]=useState("");
  const [session,reset]=useState(0);
  const [checkpoint,resetCheckpoint]=useState({next:0,lines:[]});
  const [keep,setKeep]=useState(true);
  const storage=db.storage.from("hl-call-audio");
  function selectFile(f) {
    resetCheckpoint({next:0,lines:[]});pick(f);write("");review(null);link("");setKeep(true);
    const match=f?.name?.match(/^HL-(?:Sync-)?(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/);
    if(match)document.getElementById("call-editor").elements.time.value=match[1]+"-"+match[2]+"-"+match[3]+"T"+match[4]+":"+match[5];
  }
  async function original(r) {
    if(!r.audio_path)return retrieve(r.drive_id);
    const {data,error}=await storage.download(r.audio_path);
    if(error)throw Error("Không tải được bản ghi. Kiểm tra mạng hoặc chọn lại tệp gốc.");
    return new File([data],r.audio_path.split("/").pop(),{type:data.type});
  }
  function rescan(r) {
    run(async()=>{
      const audio=await original(r);
      selectFile(audio);link(r.drive_id||"");agree(false);show(true);
      if(Number.isInteger(r.digest.resumeAt) && r.digest.resumeAt>0){
        resetCheckpoint({next:r.digest.resumeAt,lines:r.transcript==="Chưa chép lời"?[]:[r.transcript]});
      }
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
  },[db,userId,version]);
  useEffect(()=>{
    if(!rows || busy || open)return;
    let active=true,checking=false;
    async function poll(){
      if(checking||document.hidden)return;
      checking=true;
      try{
        const {data,error}=await db.from("private_conversations").select("id,sync_state").eq("owner_id",userId)
          .not("recorder_id","is",null).order("called_at",{ascending:false}).order("id").limit(100);
        if(!active||error)return;
        const known=rows.filter(r=>r.recorder_id).slice(0,100);
        if(data.length!==known.length||data.some((r,i)=>r.id!==known[i].id||r.sync_state!==known[i].sync_state))refresh(x=>x+1);
      }finally{checking=false;}
    }
    const timer=setInterval(poll,15000);
    document.addEventListener("visibilitychange",poll);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",poll);};
  },[rows,busy,open,db,userId]);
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
    const onlySave=e.nativeEvent?.submitter?.value==="archive";
    if(!onlySave && !draft && !confirm("Gửi nội dung cho OpenAI để xử lý? API tính phí riêng. Chọn Hủy để quay lại lưu bản gốc."))return;
    const wordsToSave=text.trim() || (checkpoint.lines.length?checkpoint.lines.join("\n"):"Chưa chép lời");
    const finalDraft=onlySave?{resumeAt:!text.trim() && checkpoint.lines.length?checkpoint.next:0,awaitingSummary:!!text.trim(),summary:text.trim()?"Đã lưu lời thoại · chưa tóm tắt":"Đã lưu bản gốc. Tải tệp để gửi vào ChatGPT khi cần.",tags:[],decisions:[],check:[],tasks:[]}:draft;
    run(async()=>{
      if (!onlySave && !text.trim() && file) {
        const words=await transcribe(file,setBusy,checkpoint);
        write(words);
        setBusy("Đang tóm tắt và phân loại…");
        review(await analyze(words,setBusy));
        return;
      }
      if ((!onlySave && !text.trim()) || wordsToSave.length>100000) throw Error("Cần lời thoại từ 1 đến 100.000 ký tự.");
      if (!finalDraft) {setBusy("Đang tóm tắt…");review(await analyze(text,setBusy));return;}
      let path=null;
      if (file && keep) {
        if(file.size>50000000)throw Error("Kho riêng nhận tối đa 50 MB. Lưu bản gốc trên máy rồi bỏ chọn lưu âm thanh để tiếp tục.");
        setBusy("Đang lưu bản ghi vào kho riêng…");
        const ext=file.name?.split(".").pop().toLowerCase();
        const type=file.type.split(";")[0] || ({mp4:"video/mp4",m4a:"audio/mp4",wav:"audio/wav",mp3:"audio/mpeg"})[ext];
        path=userId+"/"+crypto.randomUUID()+"."+(/^[a-z0-9]{2,5}$/.test(ext||"")?ext:"m4a");
        const upload=await storage.upload(path,file.slice(0,file.size,type),{contentType:type,upsert:false});
        if(upload.error)throw Error("Chưa lưu được âm thanh. Giữ bản gốc trên máy, thử lại hoặc bỏ chọn lưu âm thanh.");
      }
      const row={audio_path:path,owner_id:userId,contact:form.get("contact").trim(),source:form.get("source"),
        called_at:new Date(form.get("time")).toISOString(),transcript:wordsToSave,drive_id:driveId||null,digest:{...finalDraft,
          tasks:finalDraft.tasks.filter(t=>t.text.trim()), decisions:finalDraft.decisions.filter(Boolean),check:finalDraft.check.filter(Boolean)}};
      const {data,error}=await db.from("private_conversations").insert(row).select().single();
      if (error) {
        if(path && error.code) await storage.remove([path]);
        throw Error("Không xác nhận được việc lưu. Kiểm tra tên người gọi và kết nối.");
      }
      setRows(old=>[data,...old].sort((a,b)=>Date.parse(b.called_at)-Date.parse(a.called_at)));
      reset(v=>v+1);show(false);selectFile(null);agree(false);query("");filter("");toggle(false);
    });
  }
  function change(row,digest) {
    run(async()=>{
      if(!digest && row.audio_path) {
        const deleted=await storage.remove([row.audio_path]);
        if(deleted.error)throw Error("Chưa xóa được âm thanh. Vui lòng thử lại.");
      }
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
    <AndroidPair/>
    <p>Bản ghi Android chỉ lưu vào kho riêng. Để phân tích trong ChatGPT, tải bản gốc rồi đính kèm vào cuộc trò chuyện.</p>
    {error && <div role="alert"><p>{error}</p>
      {checkpoint.next>0 && !text && <p>Đã giữ {Math.floor(checkpoint.next/16000)} giây trong trang này. Bấm tiếp tục để chép phần còn lại.</p>}
      {file && keep && file.size<=50000000 && !draft && <p>Chọn “Lưu bản gốc” để nghe hoặc xử lý lại sau.</p>}
    </div>}
    <div role="status">{busy || (!rows && !error ? "Đang tải…":"")}</div>
    <form id="call-editor" key={session} hidden={!open} onSubmit={submit}>
      <label><input type="checkbox" disabled={recording||!!busy} checked={consent} onChange={e=>agree(e.target.checked)}/> Tôi đã có sự đồng ý để ghi âm và lưu nội dung. </label>
      {!file && !text && <Recorder consent={consent && !busy} lock={lock} onFile={selectFile}/>}
      <fieldset disabled={!!busy||recording}>
      <label>Người trao đổi<input name="contact" required maxLength={160} pattern=".*\S.*" placeholder="Tên hoặc công ty"/></label>
      <label>Kênh<select name="source"><option>Zalo</option><option>Điện thoại</option><option>Gặp trực tiếp</option><option>Khác</option></select></label>
      <label>Thời điểm<input required type="datetime-local" name="time" defaultValue={localTime()}/></label>
      <label>Bản ghi · tối đa 30 phút và 80 MB<input type="file" accept="audio/*,video/mp4,.mp4,.m4a,.mp3,.wav" onChange={e=>{selectFile(e.target.files[0]);}}/></label>
      {file && <>
        <audio controls src={url}/>
        <a download={file.name||"call"} href={url}>Tải bản gốc</a>
        {driveId ? <a href={"https://drive.google.com/open?id="+encodeURIComponent(driveId)} target="_blank" rel="noreferrer">Đã lưu trên Drive ↗</a> :
          clientId ? <button type="button" disabled={!consent} onClick={()=>run(async()=>{setBusy("Đang lưu bản gốc…");link(await archive(file));})}>Lưu bản gốc lên Google Drive</button> :
          <p>Trên Android, chọn Chia sẻ → Drive trong ứng dụng Ghi âm Hoàng Long để lưu thêm một bản.</p>}
        <label><input type="checkbox" checked={keep} onChange={e=>setKeep(e.target.checked)}/> Lưu bản gốc vào kho riêng Hoàng Long khi xác nhận (tối đa 50 MB) để nghe và chép lại.</label>
        {!keep && <p>Hãy tải bản gốc trước khi rời trang.</p>}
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
      {!draft && (text.trim() || file) && <button type="button" disabled={!consent} onClick={()=>{
        if(!text.trim())write("Chưa chép lời");
        review({summary:"",tasks:[],tags:[],decisions:[],check:[]});
      }}>Tự nhập tóm tắt</button>}
      {!draft && file && keep && file.size<=50000000 && <button type="submit" value="archive" className={s.archive} disabled={!consent}>Lưu bản gốc</button>}
      <button type="submit" className={draft?s.archive:undefined} disabled={!consent || (!file&&!text.trim()) || (draft&&!draft.summary.trim())}>{draft?"Xác nhận và lưu":text.trim()?"Tóm tắt bằng API có phí":checkpoint.next?"Tiếp tục chép bằng API có phí":"Chép lời bằng API có phí"}</button>
    </fieldset></form>
    {rows && <>
      <input type="search" aria-label="Tìm cuộc gọi" value={q} onChange={e=>query(e.target.value)} placeholder="Tìm tên, sản phẩm, lời thoại…"/>
      <nav><select aria-label="Chủ đề" value={tag} onChange={e=>filter(e.target.value)}><option value="">Mọi chủ đề</option>{topics.map(t=><option key={t}>{t}</option>)}</select>
        <button aria-pressed={pending} onClick={()=>toggle(!pending)}>Còn việc cần làm</button></nav>
      <p>{visible.length} cuộc gọi · {visible.flatMap(r=>r.digest.tasks).filter(t=>!t.done).length} việc chưa xong</p>
      {!visible.length && <article>{rows.length?"Không có kết quả phù hợp.":"Bấm “+ Thêm cuộc gọi” để ghi âm hoặc nhập tệp. Với máy Android, chọn Tệp → Music → HoangLong → bản ghi M4A. Trên iPhone, chia sẻ bản ghi từ Ghi chú vào Tệp rồi chọn tại đây."}</article>}
      {visible.map(r=><article key={r.id}>
        <small>{new Date(r.called_at).toLocaleString("vi-VN")} · {r.source}{r.recorder_id?" · Android":""}</small>
        <h2>{r.contact}</h2><small>{r.digest.tags.join("　·　")}</small>
        <p>{r.digest.summary}</p>
        {r.sync_state==="done" && <small>AI tóm tắt · Kiểm tra số lượng, đơn giá và cam kết trước khi sử dụng.</small>}
        {r.digest.tasks.map((t,i)=><label key={i}><input type="checkbox" disabled={!!busy} checked={t.done} onChange={()=>change(r,{...r.digest,tasks:r.digest.tasks.map((v,j)=>j===i?{...v,done:!v.done}:v)})}/>{t.done?<s>{t.text}</s>:t.text}</label>)}
        {r.digest.decisions.map((v,i)=><p key={i}><b>Đã thống nhất · </b>{v}</p>)}
        {r.digest.check.map((v,i)=><p key={i}><b>Cần xác minh · </b>{v}</p>)}
        {(r.audio_path || r.drive_id) && <div>
          {r.audio_path && <Playback storage={storage} path={r.audio_path} date={r.called_at}/>}
          {r.drive_id && <a target="_blank" rel="noreferrer" href={"https://drive.google.com/open?id="+encodeURIComponent(r.drive_id)}>Nghe trên Drive ↗</a>}
          <button disabled={!!busy || recording || !!file || !!text || open} onClick={()=>rescan(r)}>{r.digest.resumeAt?"Tiếp tục chép thành bản mới":"Chép lại thành bản mới"}</button>
        </div>}
        {r.digest.awaitingSummary && <button disabled={!!busy} onClick={()=>run(async()=>{const d=await analyze(r.transcript,setBusy);const {error}=await db.from("private_conversations").update({digest:d}).eq("id",r.id).eq("owner_id",userId).select("id").single();if(error)throw Error("Chưa lưu được tóm tắt.");setRows(old=>old.map(v=>v.id===r.id?{...v,digest:d}:v));})}>Tóm tắt bằng API có phí</button>}
        <details><summary>Lời thoại</summary><p style={{whiteSpace:"pre-wrap"}}>{r.transcript}</p>
          <button disabled={!!busy} onClick={()=>{if(confirm("Xóa âm thanh trong kho riêng, lời thoại và ghi chú này? Bản gốc trên Drive vẫn được giữ."))change(r,null);}}>Xóa cuộc gọi</button></details>
      </article>)}
    </>}
  </main>;
}

function Playback({storage,path,date}) {
  const [url,setUrl]=useState("");
  const [status,setStatus]=useState("");
  const suffix=path.split(".").pop();
  const filename="HoangLong-"+new Date(date).toISOString().replace(/[:.]/g,"-")+"."+suffix;
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
  async function load(download){
    setStatus("Đang tải…");
    try{
      const {data,error}=await storage.download(path);
      if(error)throw error;
      const href=URL.createObjectURL(data);
      setUrl(href);setStatus("");
      if(download){
        const link=document.createElement("a");
        link.href=href;link.download=filename;
        document.body.append(link);link.click();link.remove();
      }
    }catch{setStatus("Không tải được. Kiểm tra mạng rồi thử lại.");}
  }
  return url?<><audio controls src={url}/><a download={filename} href={url}>Tải bản gốc</a></>:<>
    <button type="button" disabled={status==="Đang tải…"} onClick={()=>load(false)}>Nghe bản gốc</button>
    <button type="button" disabled={status==="Đang tải…"} onClick={()=>load(true)}>Tải bản gốc</button>
    {status && <span role="status">{status}</span>}
  </>;
}
