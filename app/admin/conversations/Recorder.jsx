"use client";
import {useEffect,useRef,useState} from "react";

export default function Recorder({onFile,lock,consent}) {
  const active=useRef(null);
  const [state,set]=useState("");
  const [error,report]=useState("");
  useEffect(()=>()=>{const r=active.current;if(r){r.onstop=null;r.stream.getTracks().forEach(t=>t.stop());}},[]);
  async function start() {
    let stream;
    set("Đang mở mic…");report("");lock(true);
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const r=new MediaRecorder(stream,{audioBitsPerSecond:128000});
      active.current=r;
      const chunks=[];
      r.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
      const timer=setTimeout(()=>{if(r.state!=="inactive")r.stop();},1799000);
      r.onerror=()=>report("Ghi âm bị gián đoạn. Kiểm tra phần đã thu.");
      r.onstop=()=>{
        clearTimeout(timer);
        stream.getTracks().forEach(t=>t.stop());
        active.current=null;lock(false);set("");
        if (!chunks.length) return report("Không có âm thanh.");
        const type=chunks[0].type || r.mimeType;
        const ext=type.includes("mp4")?"m4a":type.includes("ogg")?"ogg":"webm";
        onFile(new File(chunks,"call."+ext,{type}));
      };
      r.start(1000);set("Dừng ghi");
    } catch {
      stream?.getTracks().forEach(t=>t.stop());active.current=null;
      set("");lock(false);report("Không mở được mic. Kiểm tra quyền và dùng HTTPS.");
    }
  }
  return <div>
    <p>Ghi âm phòng hoặc loa ngoài của thiết bị khác. Giữ màn hình mở. Tự dừng sau 30 phút.</p>
    <button type="button" disabled={state ? state!=="Dừng ghi" : !consent} onClick={()=>state?active.current?.stop():start()}>{state||"Ghi âm bằng mic"}</button>
    {error && <p role="alert">{error}</p>}
  </div>;
}
