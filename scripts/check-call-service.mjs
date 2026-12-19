// Opt in for a production diagnosis only with a marked deployment commit.
// No customer recordings, response text or credentials are logged.
import {callAI} from "../lib/call-ai.mjs";
import {wav} from "../lib/call-digest.mjs";
if(process.env.VERCEL_ENV==="production" && process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes("[check-call-ai]")){
  try{
    const res=await callAI(wav(new Float32Array(16000)));
    console.log("HL audio probe",res.status,res.ok?"ok":(await res.json()).code);
    if(res.ok){
      const summary=await callAI("Cuộc gọi thử. Không có đơn hàng.");
      console.log("HL summary probe",summary.status,summary.ok?"ok":(await summary.json()).code);
    }
  }catch{console.log("HL audio probe unavailable");}
}
