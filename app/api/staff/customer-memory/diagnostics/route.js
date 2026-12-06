import { authenticateManagerRequest } from "@/lib/staff-api-auth";
import { buildMemoryPrompt, parseAiJson } from "@/lib/customer-memory-core";
import { callClaude, claudeConfigured, claudeModel } from "@/lib/claude";

export const runtime="nodejs";
export const maxDuration=60;
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});

export async function POST(request) {
  const staff=await authenticateManagerRequest(request).catch(()=>null);
  if(!staff) return reply({error:"not_authenticated"},401);
  if(staff.role!=="admin") return reply({error:"admin_required"},403);
  if(!claudeConfigured()) return reply({status:"not_configured"});
  const model=claudeModel("memory");
  const ai=await callClaude(buildMemoryPrompt({
    name:"Khách thử nghiệm",model,facts:[],summary:"",
    messages:[{direction:"inbound",body:"Xin chào, tôi muốn hỏi về trà.",occurred_at:"2026-01-01T00:00:00Z"}],
  }));
  if(ai.code==="ai_unreachable") return reply({status:"unreachable"});
  if(!ai.ok) {
    const known=["rate_limit_error","overloaded_error","authentication_error","permission_error","invalid_request_error"];
    return reply({status:"provider_error",http_status:ai.status,code:known.includes(ai.providerCode)?ai.providerCode:"other"});
  }
  try {
    const result=parseAiJson(ai.payload);
    return reply({status:result.reply?"ok":"empty_reply",model,response_status:ai.payload.stop_reason||"unknown",incomplete_reason:null});
  }catch{
    return reply({status:"invalid_response",model,response_status:ai.payload?.stop_reason||"unknown",
      incomplete_reason:ai.payload?.stop_reason==="max_tokens"?"max_output_tokens":null});
  }
}
