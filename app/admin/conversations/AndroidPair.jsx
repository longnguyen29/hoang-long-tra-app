"use client";

import {useEffect,useState} from "react";

async function request(action) {
  const response=await fetch("/api/recorder",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action}),cache:"no-store"});
  if(!response.ok)throw Error("Chưa kết nối được. Kiểm tra mạng và đăng nhập lại.");
  return response.json();
}

export default function AndroidPair(){
  const [device,setDevice]=useState(null), [pending,setPending]=useState(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  useEffect(()=>{
    if(busy)return;
    let active=true;
    async function check(){
      if(pending && Date.now()>pending.until){setPending(null);return;}
      try{
        const current=await request("status");
        if(!active)return;
        setDevice(current);setError("");
        if(pending && current.pairedAt && current.pairedAt!==pending.previous)setPending(null);
      }catch(e){if(active)setError(e.message);}
    }
    check();
    const timer=pending?setInterval(check,4500):null;
    return ()=>{active=false;clearInterval(timer);};
  },[pending,busy]);
  async function action(type){
    if(type==="revoke"&&!confirm("Thu hồi mã và dừng nhận bản ghi từ máy Android đã ghép?"))return;
    setBusy(true);setError("");
    try{
      const result=await request(type);
      if(type==="issue")setPending({code:result.code,until:Date.now()+600000,previous:device?.pairedAt});
      else {setDevice(result);setPending(null);}
    }catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  return <details>
    <summary>Ghép Android {device?.paired?"· Đã kết nối":""}</summary>
    <p>Mở Hoàng Long Sync trên máy ghi âm, chọn Ghép Android rồi nhập mã dưới đây. Khi dừng ghi, máy tự gửi âm thanh qua Wi-Fi hoặc dữ liệu di động vào kho riêng. Máy chủ không tự gọi API. Anh có thể tải bản gốc để gửi vào ChatGPT.</p>
    {device?.paired && <p>Đã ghép lúc {new Date(device.pairedAt).toLocaleString("vi-VN")}. Ghép máy mới sẽ thay thế máy này.</p>}
    {pending && <p role="status"><strong style={{fontSize:20,fontFamily:"monospace"}}>{pending.code}</strong><br/>Mã dùng một lần trong 10 phút. Chỉ nhập trên máy của anh.</p>}
    <button type="button" disabled={busy||!device} onClick={()=>action("issue")}>{pending?"Tạo mã mới":"Tạo mã"}</button>
    {(device?.paired||pending)&&<button type="button" disabled={busy} onClick={()=>action("revoke")}>Ngắt kết nối</button>}
    {error&&<p role="alert">{error}</p>}
  </details>;
}
