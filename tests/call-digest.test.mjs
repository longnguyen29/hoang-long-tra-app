import test from "node:test";
import assert from "node:assert/strict";
import {digestOf,matches,wav} from "../lib/call-digest.mjs";

test("normalizes AI response, never imports completion flags",()=>{
  assert.throws(()=>digestOf({summary:" "}));
  const d=digestOf({summary:"Thử mẫu",tags:["Nhầm","Đơn hàng","Đơn hàng"],tasks:["Gửi mẫu",null,{done:true}]});
  assert.deepEqual(d.tags,["Đơn hàng"]);
  assert.deepEqual(d.tasks,[{text:"Gửi mẫu",done:false}]);
  const row={contact:"Đức",source:"Zalo",transcript:"Hoa nhài",digest:d};
  assert.ok(matches(row,"duc nhai","Đơn hàng",true));
  assert.ok(!matches(row,"duc","Sản xuất",false));
  d.tasks[0].done=true;
  assert.ok(!matches(row,"","",true));
});
test("PCM audio chunk is bounded, 16 kHz mono and clips cleanly",async()=>{
  const clip=wav(new Float32Array([-2,0,1]));
  const data=new DataView(await clip.arrayBuffer());
  assert.equal(data.getUint32(24,true),16000);
  assert.equal(data.getUint16(22,true),1);
  assert.equal(data.getInt16(44,true),-32767);
  assert.equal(data.getInt16(48,true),32767);
  assert.equal(wav(new Float32Array(90*16000)).size,2880044);
});

test("Drive archives original bytes and retrieves by file ID",async t=>{
  const {readFile}=await import("node:fs/promises");
  const code=await readFile(new URL("../app/admin/conversations/drive.js",import.meta.url),"utf8");
  const {archive,retrieve}=await import("data:text/javascript,"+encodeURIComponent(code.replace("process.env.NEXT_PUBLIC_CALLS_GOOGLE_CLIENT_ID", "\"test\"")));
  const file=new File(["original recording"],"call.m4a",{type:"audio/mp4"});
  const prev=global.window;
  t.after(()=>{global.window=prev;});
  global.window={google:{accounts:{oauth2:{initTokenClient(opts){
    assert.equal(opts.scope,"https://www.googleapis.com/auth/drive.file");
    return {requestAccessToken:()=>opts.callback({access_token:"test"})};
  }}}}};
  t.mock.method(global,"fetch",async(url,opts)=>{
    if(opts.method==="POST") return new Response(null,{headers:{Location:"https://www.googleapis.com/session"}});
    if(opts.method==="PUT"){
      assert.equal(opts.body,file);
      return Response.json({id:"audio-id"});
    }
    assert.match(url,/audio-id\?alt=media/);
    return new Response(file);
  });
  const id=await archive(file);
  assert.equal(await (await retrieve(id)).text(),await file.text());
});
