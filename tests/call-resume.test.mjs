import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {wav} from "../lib/call-digest.mjs";
const code=fs.readFileSync(new URL("../app/admin/conversations/Conversations.jsx",import.meta.url),"utf8");
const transcriber=Function("OfflineAudioContext","wav","fetch","setTimeout",code.slice(code.indexOf("async function analyze"),code.indexOf("const localTime"))+";return transcribe;");
class Audio{
  async decodeAudioData(){return {duration:100,numberOfChannels:1,getChannelData:()=>new Float32Array(1600000)};}
}
test("quota stops immediately; resuming keeps completed audio chunks",async()=>{
  let calls=0;
  const run=transcriber(Audio,wav,async()=>++calls===2?Response.json({code:"quota"},{status:402}):Response.json({text:String(calls)}));
  const state={next:0,lines:[]};
  const input=new Blob(["x"]);
  await assert.rejects(run(input,()=>{},state),/Billing/);
  assert.equal(calls,2);
  assert.equal(await run(input,()=>{},state),"[0:00] 1\n[1:30] 3");
  assert.equal(calls,3);
});
test("temporary limit retries only the affected chunk with a cap",async()=>{
  let calls=0;
  const run=transcriber(Audio,wav,async()=>{calls++;return Response.json({code:"rate",retryAfter:2},{status:429});},fn=>fn());
  await assert.rejects(run(new Blob(["x"]),()=>{},{next:0,lines:[]}),/2 giây/);
  assert.equal(calls,3);
});
