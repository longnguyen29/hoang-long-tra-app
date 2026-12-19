import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import {recording,tokenOf,hash,secret,waiting} from "../lib/recorder-sync.mjs";

const source=fs.readFileSync(new URL("../app/api/recorder/route.js",import.meta.url),"utf8")
  .replace(/^import .*$/gm,"").replaceAll("export ","");
const route=Function("createClient","staffPageSession","callAI","recording","tokenOf","hash","secret","waiting",source+"\nreturn POST;");
const clip={id:"9c3a1b72-4a82-43aa-9bd2-89cdfd630417",calledAt:1760000000000,contact:"Trà thử",consent:true,size:100,source:"Zalo"};
test("recording metadata never trusts an owner or path from Android",()=>{
  assert.equal(recording({...clip,id:"../outside"}),null);
  assert.equal(recording({...clip,consent:false}),null);
  assert.equal(recording({...clip,owner_id:"other"}).owner_id,undefined);
  assert.equal(recording({...clip,size:50000001}),null);
});
test("single-use pairing, private upload, duplicate delivery, AI retry, revocation",async()=>{
  const tables={staff_roles:[{role:"admin",user_id:"admin"}],hl_recorder_devices:[],private_conversations:[]};
  let files=[],transcribes=0,summaries=0;
  const db={storage:{from:()=>({
    list:async()=>({data:files}),createSignedUploadUrl:async path=>({data:{signedUrl:"signed/"+path}}),
    download:async()=>({data:new Blob(["0000ftyp"+"0".repeat(92)])})
  })},from(name){
    const rows=tables[name],filters=[];
    let mode,values;
    return {select(){return this;},eq(k,v){filters.push(x=>x[k]===v);return this;},
      gt(k,v){filters.push(x=>x[k]>v);return this;},or(){return this;},
      update(data){mode="update";values=data;return this;},delete(){mode="delete";return this;},
      upsert(data){
        if(!rows.length)rows.push({sync_attempts:0,...data});
        return Promise.resolve({data:null});
      },
      single(){return this.maybeSingle();},
      maybeSingle(){
        const found=rows.find(x=>filters.every(f=>f(x)));
        if(found && mode==="update")Object.assign(found,values);
        if(found && mode==="delete")rows.splice(rows.indexOf(found),1);
        return Promise.resolve({data:found?{...found}:null});
      },then(fn){return this.maybeSingle().then(fn);}
    };
  }};
  const post=route(()=>db,async()=>({user:{id:"admin"},staff:{role:"admin"}}),async input=>{
    if(typeof input!=="string"){transcribes++;return Response.json({text:"Trà nhài"});}
    if(!summaries++)return Response.json({}, {status:503});
    return Response.json({summary:"Thử"});
  },recording,tokenOf,hash,secret,waiting);
  function send(body,token){
    return post(new Request("https://example.com/api/recorder",{method:"POST",headers:{
      "content-type":"application/json",origin:"https://example.com",authorization:"Bearer "+token},body:JSON.stringify(body)}));
  }
  const code=(await (await send({action:"issue"})).json()).code.replaceAll("-","");
  const claim={action:"claim",code};
  const {token}=await (await send(claim)).json();
  assert.equal((await send(claim)).status,403);
  const prepare={...clip,action:"prepare"},finish={...clip,action:"finish"};
  assert.equal((await send(prepare)).status,401);
  assert.equal((await (await send(prepare,token)).json()).url,"signed/admin/android/"+clip.id+".m4a");
  files.push({name:clip.id+".m4a"});
  assert.equal((await (await send(prepare,token)).json()).status,"uploaded");
  assert.equal((await (await send(finish,token)).json()).status,"pending");
  assert.equal(tables.private_conversations[0].transcript,"Trà nhài");
  for(let i=0;i<2;i++)assert.equal((await (await send(finish,token)).json()).status,"done");
  assert.equal(transcribes,1);
  assert.equal(summaries,2);
  assert.equal(tables.private_conversations.length,1);
  await send({action:"revoke"});
  assert.equal((await send(prepare,token)).status,403);
});
