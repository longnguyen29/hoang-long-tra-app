"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Camera, Check, ChevronRight, Folder, ImagePlus, Plus, Search, Star, X } from "lucide-react";
import styles from "./SupplierLibrary.module.css";

const BUCKET = "supplier-evidence";
const DEFAULT_CATEGORY = "Chưa phân loại";
const CATEGORIES = ["Bao bì & hộp quà", "Nguyên liệu trà", "Bao bì Phổ Nhĩ", "Túi zip & túi trà", "Hộp thiếc & hũ", "Tem nhãn & in ấn", "Máy móc & thiết bị", "Hoa & hương liệu", "Phụ kiện trà", "Gia công OEM", "Kiểm nghiệm", DEFAULT_CATEGORY];
const TYPES = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","image/avif":"avif"};
const STATUS = {lead:"Chưa liên hệ",contacted:"Đã liên hệ",responded:"Đã phản hồi",inactive:"Tạm dừng",rejected:"Không phù hợp"};
const fold = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d");
const categoryOf = row => row.library_category || DEFAULT_CATEGORY;
const newDraft = row => ({name:row?.name || "", category:row ? categoryOf(row) : DEFAULT_CATEGORY, contact:row?.library_contact || "", note:row?.library_note || "", favorite:!!row?.library_favorite, reviewed:!!row?.library_reviewed});
const errorText = err => /version_conflict/.test(err?.message || "") ? "Hồ sơ vừa được cập nhật ở nơi khác. Đóng biểu mẫu và tải lại trước khi sửa." : /supplier_capture_required/.test(err?.message || "") ? "Thêm tên, liên hệ, ghi chú hoặc ảnh để lưu." : "Không lưu được. Nội dung vẫn còn; hãy thử lại hoặc tải lại dữ liệu.";

function PrivateImage({supabase,path,alt=""}) {
  const [url,setUrl] = useState("");
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    let active=true, objectUrl;
    setUrl(""); setFailed(false);
    supabase.storage.from(BUCKET).download(path).then(({data,error})=>{
      if(!active) return;
      if(error || !data) { setFailed(true); return; }
      objectUrl=URL.createObjectURL(data); setUrl(objectUrl);
    }).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;if(objectUrl) URL.revokeObjectURL(objectUrl);};
  },[supabase,path]);
  return url ? <img src={url} alt={alt} loading="lazy" /> : <div className={styles.placeholder}><Camera size={22}/><small>{failed?"Không tải được ảnh":"Đang tải ảnh…"}</small></div>;
}

function Editor({supabase,userId,row,categories,initialCategory,onClose,onSaved}) {
  const [draft,setDraft]=useState(()=>({...newDraft(row),category:row ? categoryOf(row) : initialCategory || DEFAULT_CATEGORY}));
  const [paths,setPaths]=useState(row?.library_images || []);
  const [files,setFiles]=useState([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const lock=useRef(false);
  const field=(key,value)=>setDraft(d=>({...d,[key]:value}));
  function selectFiles(e) {
    const incoming=Array.from(e.target.files || []); e.target.value="";
    if(incoming.some(f=>!TYPES[f.type] || !f.size || f.size>8388608)){setError("Ảnh JPG, PNG, WebP, GIF hoặc AVIF; tối đa 8 MB/ảnh.");return;}
    if(paths.length+files.length+incoming.length>8){setError("Tối đa 8 ảnh cho mỗi đầu mối.");return;}
    setFiles(f=>[...f,...incoming]);setError("");
  }
  async function save(e) {
    e.preventDefault();
    if(lock.current)return;
    if(!draft.name.trim() && (row || !(draft.contact.trim() || draft.note.trim() || paths.length || files.length))){setError("Thêm tên, liên hệ, ghi chú hoặc ảnh để lưu.");return;}
    lock.current=true;setBusy(true);setError("");
    const added=[];
    try {
      for(const file of files){
        const path=userId+"/"+crypto.randomUUID()+"."+TYPES[file.type];
        const {error:failure}=await supabase.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type,cacheControl:"0"});
        if(failure)throw failure;
        added.push(path);
      }
      const next=[...paths,...added];
      const {error:failure}=await supabase.rpc("supplier_library_save",{p_vendor_id:row?.vendor_id || null,p_expected_version:row?.version || 0,p_input:draft,p_images:next});
      if(failure)throw failure;
      const removed=(row?.library_images || []).filter(path=>!next.includes(path));
      if(removed.length) await supabase.storage.from(BUCKET).remove(removed).catch(()=>{});
      onSaved();
    } catch(failure) {
      // The database policy prevents removal of images already linked to a saved record.
      if(added.length)await supabase.storage.from(BUCKET).remove(added).catch(()=>{});
      setError(errorText(failure));
    } finally {lock.current=false;setBusy(false);}
  }
  return <section className={styles.editor} aria-label={row?"Chỉnh sửa đầu mối":"Thêm đầu mối"}>
    <header className={styles.editorHeader}><div><small>KHO NHÀ CUNG CẤP</small><h2>{row?"Chỉnh sửa đầu mối":"Lưu để xem sau"}</h2></div><button type="button" aria-label="Đóng" disabled={busy} onClick={onClose}><X size={20}/></button></header>
    <form onSubmit={save}><fieldset disabled={busy} className={styles.fields}>
      <label className={styles.upload}><ImagePlus size={24}/><strong>Thêm ảnh / screenshot</strong><span>Danh thiếp, sản phẩm, báo giá · tối đa 8 ảnh</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple onChange={selectFiles}/></label>
      {(paths.length>0 || files.length>0) && <div className={styles.attachments}>{paths.map(path=><div key={path}><PrivateImage supabase={supabase} path={path} alt="Ảnh nhà cung cấp"/><button type="button" aria-label="Bỏ ảnh" onClick={()=>setPaths(p=>p.filter(x=>x!==path))}><X size={16}/></button></div>)}{files.map((file,i)=><div className={styles.pending} key={i}><Camera size={20}/><span>{file.name}</span><button type="button" aria-label={"Bỏ "+file.name} onClick={()=>setFiles(f=>f.filter((_,j)=>i!==j))}><X size={16}/></button></div>)}</div>}
      <label>Tên / sản phẩm <input maxLength={200} value={draft.name} onChange={e=>field("name",e.target.value)} placeholder="Tên Facebook, công ty hoặc loại sản phẩm"/></label>
      <label>Danh mục <input list="supplier-library-categories" maxLength={80} value={draft.category} onChange={e=>field("category",e.target.value)} placeholder="Chọn hoặc nhập danh mục mới"/><datalist id="supplier-library-categories">{categories.map(c=><option key={c} value={c}/>)}</datalist></label>
      <label>Liên hệ / đường dẫn <textarea rows={2} maxLength={1000} value={draft.contact} onChange={e=>field("contact",e.target.value)} placeholder="Zalo, số điện thoại, Facebook, WeChat, 1688…"/></label>
      <label>Ghi chú <textarea rows={3} maxLength={4000} value={draft.note} onChange={e=>field("note",e.target.value)} placeholder="Giá tham khảo, cần hỏi gì, lý do lưu…"/></label>
      {row && (row.phone || row.website || row.contact_person || row.notes) && <details className={styles.legacy}><summary>Thông tin hồ sơ đã có</summary><p>{[row.contact_person,row.phone,row.email,row.website,row.notes].filter(Boolean).join(" · ")}</p><Link href="/admin/product-development">Mở hồ sơ phát triển sản phẩm <ChevronRight size={14}/></Link></details>}
      <div className={styles.checks}><label><input type="checkbox" checked={draft.favorite} onChange={e=>field("favorite",e.target.checked)}/> Ưu tiên</label><label><input type="checkbox" checked={draft.reviewed} onChange={e=>field("reviewed",e.target.checked)}/> Đã xem lại</label></div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <footer className={styles.editorFooter}><span>Chỉ cần một thông tin hoặc ảnh.</span><button className={styles.primary} disabled={busy} type="submit">{busy?"Đang lưu…":"Lưu đầu mối"}</button></footer>
    </fieldset></form>
  </section>;
}
export default function SupplierLibrary({supabase,userId}) {
  const [rows,setRows]=useState([]);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("all");
  const [filter,setFilter]=useState("all");
  const [editor,setEditor]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const revision=useRef(0);
  const load=useCallback(async()=>{
    const current=++revision.current;setLoading(true);setError("");
    try {
      const {data,error:failure}=await supabase.rpc("product_development_snapshot");
      if(failure)throw failure;
      const snapshot=Array.isArray(data)?data[0]:data;
      if(!Array.isArray(snapshot?.suppliers))throw Error("invalid_snapshot");
      if(current===revision.current)setRows(snapshot.suppliers);
    }catch{if(current===revision.current)setError("Không tải được kho nhà cung cấp. Hãy thử lại.");}
    finally{if(current===revision.current)setLoading(false);}
  },[supabase]);
  useEffect(()=>{load();return()=>{revision.current++;};},[load]);
  const categories=useMemo(()=>[...new Set([...CATEGORIES,...rows.map(categoryOf)])],[rows]);
  const counts=useMemo(()=>Object.fromEntries(categories.map(c=>[c,rows.filter(r=>categoryOf(r)===c).length])),[categories,rows]);
  const visible=useMemo(()=>rows.filter(r=>(category==="all"||categoryOf(r)===category)&&(filter==="all"||(filter==="later"&&!r.library_reviewed)||(filter==="reviewed"&&r.library_reviewed)||(filter==="favorite"&&r.library_favorite))&&fold([r.name,r.region,r.phone,r.website,r.contact_person,r.email,r.notes,r.library_contact,r.library_note,categoryOf(r),...(r.service_capabilities||[])].join(" ")).includes(fold(query.trim()))).sort((a,b)=>Number(!!b.library_favorite)-Number(!!a.library_favorite)||String(b.updated_at||"").localeCompare(String(a.updated_at||""))),[rows,query,category,filter]);
  const saveDone=()=>{setEditor(null);setNotice("Đã lưu đầu mối.");load();};
  return <main className={styles.page}>
    <header className={styles.header}><div><small>KHO &amp; SẢN XUẤT · NGUỒN GIA CÔNG</small><h1>Kho nhà cung cấp</h1><p>Lưu nhanh những đầu mối và sản phẩm đáng tìm hiểu.</p></div><button className={styles.primary} type="button" onClick={()=>{setNotice("");setEditor({row:null});}} disabled={loading||!!editor}><Plus size={18}/> Thêm đầu mối</button></header>
    <div className={styles.summary}><span><strong>{rows.length}</strong> đầu mối</span><span><strong>{rows.filter(r=>!r.library_reviewed).length}</strong> cần xem lại</span><Link href="/admin/product-development">Hồ sơ & dự án <ChevronRight size={16}/></Link></div>
    {notice && <p className={styles.notice} role="status"><Check size={16}/>{notice}</p>}
    {error && <p className={styles.error} role="alert">{error} <button type="button" onClick={load}>Tải lại</button></p>}
    <div className={styles.filters}><label className={styles.search}><Search size={18}/><input aria-label="Tìm nhà cung cấp" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm tên, sản phẩm, Zalo, Facebook…"/></label><select aria-label="Lọc trạng thái" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tất cả</option><option value="later">Xem sau</option><option value="reviewed">Đã xem lại</option><option value="favorite">Ưu tiên</option></select></div>
    <nav className={styles.categories} aria-label="Danh mục nhà cung cấp"><button type="button" aria-pressed={category==="all"} onClick={()=>setCategory("all")}>Tất cả <span>{rows.length}</span></button>{categories.map(c=><button type="button" key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c} <span>{counts[c]}</span></button>)}</nav>
    {editor && <Editor key={editor.row?.vendor_id || "new"} supabase={supabase} userId={userId} row={editor.row} categories={categories} initialCategory={category==="all"?DEFAULT_CATEGORY:category} onClose={()=>setEditor(null)} onSaved={saveDone}/>}
    {loading?<p role="status" className={styles.empty}>Đang tải đầu mối…</p>:<div className={styles.grid}>{visible.map(r=><button className={styles.card} type="button" key={r.vendor_id} disabled={!!editor} onClick={()=>{setNotice("");setEditor({row:r});window.scrollTo({top:0,behavior:"smooth"});}}>
      <div className={styles.cover}>{r.library_images?.[0]?<PrivateImage supabase={supabase} path={r.library_images[0]} alt="Ảnh sản phẩm"/>:<div className={styles.placeholder}><Folder size={27}/></div>}{r.library_favorite&&<span className={styles.star}><Star size={16} fill="currentColor"/></span>}{r.library_images?.length>1&&<span className={styles.imageCount}>{r.library_images.length} ảnh</span>}</div>
      <div className={styles.cardBody}><small>{categoryOf(r)}</small><strong>{r.name}</strong><p>{r.library_contact||[r.phone,r.website,r.contact_person].filter(Boolean).join(" · ")||r.library_note||r.service_capabilities?.join(" · ")||"Chưa ghi liên hệ"}</p><footer><span>{r.library_reviewed?"Đã xem lại":"Xem sau"}</span><span>{STATUS[r.status]||"Đầu mối"} <ChevronRight size={14}/></span></footer></div>
    </button>)}{!visible.length&&!error&&<div className={styles.empty}><Bookmark size={24}/><p>Chưa có đầu mối phù hợp.</p><button className={styles.primary} type="button" disabled={!!editor} onClick={()=>setEditor({row:null})}><Plus size={16}/> Thêm đầu mối</button></div>}</div>}
  </main>;
}
