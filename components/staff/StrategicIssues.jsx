"use client";
import { useEffect, useState } from "react";
import styles from "./StrategicIssues.module.css";

const priorities={critical:"Khẩn cấp",high:"Cao",medium:"Trung bình",low:"Thấp"};
const statuses={open:"Chưa xử lý",investigating:"Đang tìm hiểu",planned:"Đã lập kế hoạch",in_progress:"Đang thực hiện",blocked:"Bị vướng",resolved:"Đã giải quyết",archived:"Lưu trữ"};
const closed=i=>["resolved","archived"].includes(i.status);
const empty=rank=>({id:null,title:"",category:"",rank,priority:"high",status:"open",owner:"",impact:"",plan:"",next_action:"",success_criteria:"",target_date:"",version:null});
const fields=[["title","Tên vấn đề",160],["category","Nhóm vấn đề",80],["owner","Người phụ trách",160],["impact","Điểm nghẽn / tác động",3000],["plan","Kế hoạch giải quyết",5000],["next_action","Bước tiếp theo",1000],["success_criteria","Điều kiện hoàn thành",2000]];

export default function StrategicIssues({supabase,role}) {
  const allowed=["admin","manager"].includes(role);
  const [issues,setIssues]=useState(null),[draft,setDraft]=useState(null),[filter,setFilter]=useState("active"),[query,setQuery]=useState(""),[error,setError]=useState(""),[saving,setSaving]=useState(false),[reload,setReload]=useState(0);
  async function request(options={}) {
    const {data:{session}}=await supabase.auth.getSession();
    if (!session?.access_token) throw Error("unauthorized");
    return fetch("/api/staff/business-plan/issues",{...options,cache:"no-store",headers:{Authorization:"Bearer "+session.access_token,"Content-Type":"application/json"}});
  }
  useEffect(()=>{
    if (!allowed) return;
    const controller=new AbortController();
    setIssues(null); setError("");
    request({signal:controller.signal}).then(async response=>{
      const data=await response.json();
      if (!response.ok || !Array.isArray(data.issues)) throw Error();
      if (!controller.signal.aborted) setIssues(data.issues);
    }).catch(()=>{if (!controller.signal.aborted) setError("Không tải được danh sách. Hãy thử lại.");});
    return ()=>controller.abort();
  },[supabase,allowed,reload]);
  const change=(key,value)=>setDraft(current=>({...current,[key]:value}));
  async function save(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);setError("");
    try {
      const response=await request({method:"PUT",body:JSON.stringify({...draft,rank:Number(draft.rank),target_date:draft.target_date||null})});
      const data=await response.json();
      if (response.status===409) {setError("Vấn đề vừa được cập nhật trên thiết bị khác. Sao lưu nội dung nháp trước khi tải lại.");return;}
      if (!response.ok || !data.issue) throw Error();
      setIssues(current=>[...current.filter(i=>i.id!==data.issue.id),data.issue].sort((a,b)=>a.rank-b.rank||a.id.localeCompare(b.id)));
      setDraft(null);
    } catch {setError("Chưa lưu được. Nội dung nháp vẫn ở đây.");}
    finally {setSaving(false);}
  }
  function start(item) {
    if (draft && !window.confirm("Bỏ chỉnh sửa chưa lưu?")) return;
    setError(""); setDraft(item);
  }
  if (!allowed) return <p>Mục này dành cho quản lý.</p>;
  const active=issues?.filter(i=>!closed(i))||[];
  const shown=(issues||[]).filter(i=>(filter==="all"||(filter==="active"?!closed(i):closed(i)))&&[i.title,i.category,i.owner].join(" ").toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi")));
  return <section className={styles.root}>
    <header className={styles.heading}><div><h2>Vấn đề chiến lược</h2><p>Nhận diện điểm nghẽn, lập kế hoạch và theo dõi đến khi giải quyết.</p></div><button disabled={!issues||saving} onClick={()=>start(empty(Math.min(9999,Math.max(0,...issues.map(i=>i.rank))+1)))}>+ Thêm vấn đề</button></header>
    {error&&<p role="alert" className={styles.error}>{error} {!draft&&<button onClick={()=>setReload(n=>n+1)}>Tải lại</button>}</p>}
    {issues&&<div className={styles.stats}><div><small>Đang mở</small><strong>{active.length}</strong></div><div><small>Khẩn cấp</small><strong>{active.filter(i=>i.priority==="critical").length}</strong></div><div><small>Đang thực hiện</small><strong>{active.filter(i=>i.status==="in_progress").length}</strong></div><div><small>Đã giải quyết / lưu trữ</small><strong>{issues.filter(closed).length}</strong></div></div>}
    {draft&&<form className={styles.editor} onSubmit={save}>
      <h3>{draft.id?"Chỉnh sửa vấn đề":"Thêm vấn đề"}</h3>
      <div className={styles.grid}>{fields.map(([key,label,max])=><label key={key} className={max>160?styles.wide:undefined}>{label}{max>160?<textarea rows={3} maxLength={max} value={draft[key]} disabled={saving} onChange={e=>change(key,e.target.value)}/>:<input required={key==="title"} maxLength={max} value={draft[key]} disabled={saving} onChange={e=>change(key,e.target.value)}/>}</label>)}
      <label>Thứ tự ưu tiên<input type="number" min="1" max="9999" required value={draft.rank} disabled={saving} onChange={e=>change("rank",e.target.value)}/></label>
      <label>Mức ưu tiên<select value={draft.priority} disabled={saving} onChange={e=>change("priority",e.target.value)}>{Object.entries(priorities).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label>Trạng thái<select value={draft.status} disabled={saving} onChange={e=>change("status",e.target.value)}>{Object.entries(statuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label>Hạn xử lý<input type="date" value={draft.target_date||""} disabled={saving} onChange={e=>change("target_date",e.target.value)}/></label></div>
      <div className={styles.actions}><button type="button" disabled={saving} onClick={()=>setDraft(null)}>Hủy</button><button type="submit" disabled={saving}>{saving?"Đang lưu…":"Lưu vấn đề"}</button></div>
    </form>}
    <div className={styles.filters}><input aria-label="Tìm vấn đề" placeholder="Tìm vấn đề…" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Lọc trạng thái" value={filter} onChange={e=>setFilter(e.target.value)}><option value="active">Đang mở</option><option value="closed">Đã giải quyết / lưu trữ</option><option value="all">Tất cả</option></select></div>
    {!issues&&!error&&<p role="status">Đang tải danh sách…</p>}
    {issues&&!shown.length&&<p>Không có vấn đề phù hợp.</p>}
    {shown.map(item=><article className={styles.issue} key={item.id}><div className={styles.issueHead}><span className={styles.rank}>{item.rank}</span><div><h3>{item.title}</h3><small>{[item.category,priorities[item.priority],statuses[item.status]].filter(Boolean).join(" · ")}</small></div><button disabled={saving} onClick={()=>start(item)}>Sửa</button></div>
      {item.impact&&<p>{item.impact}</p>}{item.next_action&&<p><b>Bước tiếp theo:</b> {item.next_action}</p>}
      <details><summary>Kế hoạch & tiêu chí hoàn thành</summary><p>{item.plan||"Chưa lập kế hoạch."}</p><p><b>Hoàn thành khi:</b> {item.success_criteria||"Chưa xác định."}</p></details>
      <footer>{item.owner||"Chưa giao người phụ trách"}{item.target_date&&" · Hạn: "+item.target_date}</footer></article>)}
  </section>;
}
