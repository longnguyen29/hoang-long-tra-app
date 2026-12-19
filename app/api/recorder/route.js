import { createClient } from "@supabase/supabase-js";
import { staffPageSession } from "@/lib/staff-page-session";
import { callAI } from "@/lib/call-ai.mjs";
import { hash, secret, tokenOf, recording, waiting } from "@/lib/recorder-sync.mjs";

export const maxDuration=300;
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const fail=status=>reply({error:true},status);
async function checked(query){
  const {data,error}=await query;
  if(error)throw new Error("Database operation failed");
  return data;
}

export async function POST(request) {
  try {
    if(!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length"))>4096)return fail(400);
    const raw=await request.text();
    if(raw.length>4096)return fail(400);
    const input=JSON.parse(raw);
    const {action}=input;
    const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,
      {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    const devices=()=>db.from("hl_recorder_devices");
    if(["status","issue","revoke"].includes(action)){
      if(request.headers.get("origin")!==new URL(request.url).origin &&
         request.headers.get("origin")!=="https://"+request.headers.get("host"))return fail(403);
      const {user,staff}=await staffPageSession();
      if(!user||staff?.role!=="admin")return fail(403);
      if(action==="revoke"){
        await checked(devices().delete().eq("owner_id",user.id));
        return reply({paired:false});
      }
      if(action==="issue"){
        const code=secret(8);
        await checked(devices().upsert({owner_id:user.id,code_hash:hash(code),
          expires_at:new Date(Date.now()+600000).toISOString()},{onConflict:"owner_id"}));
        return reply({code:code.match(/.{4}/g).join("-")});
      }
      const device=await checked(devices().select("paired_at").eq("owner_id",user.id).maybeSingle());
      return reply({paired:!!device?.paired_at,pairedAt:device?.paired_at||null});
    }
    if(action==="claim"){
      if(typeof input.code!=="string"||!/^[a-f0-9]{16}$/.test(input.code))return fail(400);
      const token=secret(32),now=new Date().toISOString();
      const claimed=await checked(devices().update({code_hash:null,expires_at:null,token_hash:hash(token),paired_at:now})
        .eq("code_hash",hash(input.code)).gt("expires_at",now).select("owner_id").maybeSingle());
      return claimed?reply({token}):fail(403);
    }

    const token=tokenOf(request.headers.get("authorization"));
    if(!token)return fail(401);
    const device=await checked(devices().select("owner_id").eq("token_hash",hash(token)).maybeSingle());
    if(!device)return fail(403);
    const owner=device.owner_id;
    const admin=await checked(db.from("staff_roles").select("role").eq("user_id",owner).maybeSingle());
    if(admin?.role!=="admin")return fail(403);
    const meta=recording(input);
    if(!meta||!["prepare","finish"].includes(action))return fail(400);
    const calls=()=>db.from("private_conversations");
    const owned=q=>q.eq("owner_id",owner).eq("recorder_id",meta.recorder_id);
    const bucket=db.storage.from("hl-call-audio");
    const path=owner+"/android/"+meta.recorder_id+".m4a";
    let row=await checked(owned(calls().select("sync_state,sync_attempts,lease_until,transcript")).maybeSingle());
    if(row?.sync_state==="done"||row?.sync_state==="manual")return reply({status:row.sync_state});
    if(action==="prepare"){
      if(row)return reply({status:"pending"});
      const files=await checked(bucket.list(owner+"/android",{search:meta.recorder_id,limit:1}));
      if(files.some(f=>f.name===meta.recorder_id+".m4a"))return reply({status:"uploaded"});
      const {signedUrl}=await checked(bucket.createSignedUploadUrl(path));
      return reply({url:signedUrl});
    }

    if(row?.lease_until && Date.parse(row.lease_until)>Date.now())return reply({status:"pending"});
    const audio=await checked(bucket.download(path));
    if(audio.size!==input.size || await audio.slice(4,8).text()!=="ftyp")return fail(422);
    if(!row){
      const state=audio.size>25000000?"manual":"pending";
      await checked(calls().upsert({...meta,owner_id:owner,audio_path:path,transcript:"Chưa chép lời",
        digest:waiting(state),sync_state:state},{onConflict:"recorder_id",ignoreDuplicates:true}));
      row=await checked(owned(calls().select("sync_state,sync_attempts,lease_until,transcript")).single());
      if(row.sync_state!=="pending")return reply({status:row.sync_state});
    }
    const attempts=row.sync_attempts+1;
    const lease=new Date(Date.now()+310000).toISOString();
    const locked=await checked(owned(calls().update({sync_attempts:attempts,lease_until:lease}))
      .eq("sync_state","pending").eq("sync_attempts",row.sync_attempts)
      .or("lease_until.is.null,lease_until.lt."+new Date().toISOString()).select("id").maybeSingle());
    if(!locked)return reply({status:"pending"});
    const save=values=>checked(owned(calls().update(values)).eq("lease_until",lease).select("id").single());
    let transcript=row.transcript;
    let blocked=false;
    async function requireAI(input){
      const res=await callAI(input);
      if(!res.ok){
        const {code}=await res.json().catch(()=>({}));
        blocked=["quota","credentials","model","size"].includes(code);
        throw Error();
      }
      return res.json();
    }
    try{
      if(transcript==="Chưa chép lời"){
        transcript=(await requireAI(audio)).text.trim();
        if(!transcript || transcript.length>100000)throw Error();
        await save({transcript});
      }
      const digest=await requireAI(transcript);
      await save({digest,sync_state:"done",lease_until:null});
      return reply({status:"done"});
    }catch{
      const status=blocked||attempts>=3?"manual":"pending";
      const digest=waiting(status);
      if(blocked)digest.summary="Bản gốc đã lưu. Kiểm tra hạn mức và cấu hình OpenAI trước khi chạy lại.";
      if(status==="manual" && transcript && transcript!=="Chưa chép lời")digest.awaitingSummary=true;
      await save({digest,sync_state:status,lease_until:null});
      return reply({status});
    }
  }catch(error){return fail(error instanceof SyntaxError?400:503);}
}
