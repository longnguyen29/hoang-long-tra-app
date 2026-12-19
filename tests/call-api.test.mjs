import fs from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import {wav,digestOf,topics} from "../lib/call-digest.mjs";
const code=fs.readFileSync(new URL("../app/api/admin/conversations/route.js", import.meta.url),"utf8").replace(/^import .*$/gm,"").replaceAll("export ","");
const ai=fs.readFileSync(new URL("../lib/call-ai.mjs",import.meta.url),"utf8").replace(/^import .*$/gm,"").replaceAll("export ","");
const route=(session,digest,labels,fetch,env)=>Function("staffPageSession","callAI",code+"\nreturn POST;")(
  session,Function("digestOf","topics","fetch","process",ai+"\nreturn callAI;")(digest,labels,fetch,env));
const request=(body="Trà",consent="yes",origin="https://example.com")=>new Request("https://example.com/api/admin/conversations",{method:"POST",headers:{origin,"x-call-consent":consent},body});
test("restrict call processing and verify the audio-to-digest handoff offline",async()=>{
  let role="manager";
  const post=route(async()=>({user:{},staff:{role}}),digestOf,topics,async(url,{body})=>{
    if(url.includes("audio/")){
      assert.ok(body.get("file").size>44);
      return Response.json({text:"Thử"});
    }
    assert.equal(JSON.parse(body).store,false);
    return Response.json({choices:[{message:{content:'{"summary":"Thử"}'}}]});
  },{env:{OPENAI_API_KEY:"mock"}});
  assert.equal((await post(request())).status,403);
  role="admin";
  assert.equal((await post(request("test","no"))).status,403);
  assert.equal((await post(request("test","yes","https://other.example"))).status,403);
  assert.equal((await (await post(request(wav(new Float32Array(3))))).json()).text,"Thử");
  assert.equal((await (await post(request())).json()).summary,"Thử");
});
