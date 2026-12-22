import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const adminUrl='data:text/javascript,'+encodeURIComponent('let client;export function setClient(value){client=value}export function createAdminClient(){return client}');
registerHooks({resolve(specifier,context,next){if(specifier==='@/lib/supabase/admin')return{url:adminUrl,shortCircuit:true};if(specifier.startsWith('@/'))return next(pathToFileURL(path.resolve(specifier.slice(2)+'.js')).href,context);return next(specifier,context);}});
const {setClient}=await import(adminUrl);
const {POST}=await import('../app/api/quick-enquiries/route.js');
const {quickEnquiryVisible}=await import('../lib/quick-enquiry.js');
const raw={requestId:'12345678-1234-4123-8123-123456789abc',need:'gift',scale:'20-100',name:'Chị Lan',phone:'0901234567',website:'',consent:true,page:'/xuc-tien'};
const send=(body,origin='https://www.hoanglongtra.com')=>POST(new Request('https://www.hoanglongtra.com/api/quick-enquiries',{method:'POST',headers:{origin,'content-type':'application/json','x-vercel-forwarded-for':'192.0.2.10'},body:JSON.stringify(body)}));

test('three answers become one CRM enquiry with an idempotent receipt',async()=>{
  process.env.NODE_ENV='production';process.env.SUPABASE_SERVICE_ROLE_KEY='test-only';process.env.NEXT_PUBLIC_SUPABASE_URL='https://database.example.test';
  const calls=[];setClient({async rpc(name,args){calls.push({name,args});return{data:{request_id:args.p_request_id,is_new:calls.length===1},error:null};}});
  const first=await send(raw),retry=await send(raw);
  assert.equal(first.status,201);assert.equal(retry.status,200);
  assert.deepEqual(await first.json(),{ok:true,reference:'HL-E-12345678',requestId:raw.requestId});
  const args=calls[0].args;
  assert.equal(calls[0].name,'submit_event_enquiry');
  assert.equal(args.p_intent,'quote');assert.equal(args.p_contact,raw.phone);assert.equal(args.p_name,'Chị Lan');
  assert.equal(args.p_note,'[hoi-nhanh] | Nhu cầu: Quà tặng cơ quan, doanh nghiệp | Quy mô: 20–100 hộp | Liên hệ qua Zalo | Trang: /xuc-tien');
});

test('bad answers, bots and foreign origins never reach the CRM',async()=>{
  const calls=[];setClient({async rpc(...args){calls.push(args);return{};}});
  assert.equal((await send(raw,'https://attacker.test')).status,403);
  for(const patch of [{consent:false},{need:'other'},{scale:'gt50'},{phone:'abc'},{phone:'123'},{name:' '},{website:'bot'},{requestId:'bad'}])
    assert.equal((await send({...raw,...patch})).status,400,JSON.stringify(patch));
  const err=await (await send({...raw,phone:'abc'})).json();assert.equal(err.error,'invalid_contact');
  assert.equal(calls.length,0);
});

test('widget stays off staff, checkout and pages with their own forms',()=>{
  for(const p of ['/','/xuc-tien','/gioi-thieu','/en','/story/abc'])assert.equal(quickEnquiryVisible(p),true,p);
  for(const p of ['/admin','/admin/work','/shop','/shop/123','/mua-rieng/x','/sample','/partners/portal'])assert.equal(quickEnquiryVisible(p),false,p);
});

test('gift box quotes carry each selected design into the CRM', async () => {
  const calls = [];
  setClient({async rpc(name, args) {
    calls.push(args);
    return {data: {request_id: args.p_request_id, is_new: true}, error: null};
  }});
  const input = {...raw, page: '/shop/hop-qua'};
  const boxes = [
    ['dong-hong', 'Đồng Hồng (Hộp vàng lớn)'],
    ['van-go', 'Vân Gỗ (Hộp gỗ có ẩm kế)'],
    ['van-may', 'Vân Mây (Hộp gỗ ngăn kéo)'],
    ['huyen-kim', 'Huyền Kim (Nắp xanh lục đậm)'],
  ];
  for (const [giftBox, description] of boxes) {
    assert.equal((await send({...input, requestId: crypto.randomUUID(), giftBox})).status, 201);
    assert.ok(calls.at(-1).p_note.includes('Hộp quà ' + description));
    assert.match(calls.at(-1).p_note, /20–100 hộp/);
  }
  assert.equal((await send({...input, giftBox: 'unknown'})).status, 400);
  assert.equal((await send({...input, giftBox: 'van-go', need: 'wholesale', scale: 'lt10'})).status, 400);
  assert.equal(calls.length, boxes.length);
});

test('configured gifts keep exact counts, trusted tea details and customer notes separate', async () => {
  const calls = [];
  setClient({async rpc(name, args) {
    calls.push(args);
    return {data: {request_id: args.p_request_id, is_new: true}, error: null};
  }});
  const input = {...raw, scale: undefined, page: '/shop/hop-qua', giftBox: 'van-go',
    giftTea: 'mong-rong', giftQuantity: 2, giftNote: '  Giao tại\nHà Nội ', price: 12};
  for (const patch of [{giftTea:'unknown'}, {giftSet:'bad'}, {giftSet:'dong-shan'}, {giftQuantity:0}, {giftQuantity:1.5}, {giftQuantity:'2'},
    {giftQuantity:10000}, {giftBox:undefined}, {giftNote:'x'.repeat(201)}, {scale:'lt20'}, {need:'retail'}]) {
    assert.equal((await send({...input, ...patch})).status, 400);
  }
  assert.equal(calls.length, 0);
  assert.equal((await send(input)).status, 201);
  assert.equal(calls[0].p_intent, 'quote');
  assert.match(calls[0].p_note, /Hộp quà Vân Gỗ.*Số lượng: 2 hộp.*300 g trà.*Trà móng rồng.*6\.000\.000\s₫.*Ghi chú của khách: Giao tại Hà Nội$/);
  assert.doesNotMatch(calls[0].p_note, /12/);
  assert.equal((await send({...input, requestId: crypto.randomUUID(), giftTea:'pho-nhi-2002',giftQuantity:9999})).status, 201);
  assert.match(calls[1].p_note, /9999 hộp.*Phổ Nhĩ chín 2002.*20\.000\.000\s₫\/bánh.*Tổng dự kiến .*Chờ báo giá/);
});

test('gift estimates use the selected portion and tea rate for all five suggestions and a tea swap', async () => {
  const calls = [];
  setClient({rpc: async (_, args) => {
    calls.push(args);
    return {data: {request_id: args.p_request_id, is_new: true}, error: null};
  }});
  for (const [giftBox, giftSet, giftTea, pack, total] of [
    ['dong-hong', 'dong-shan', 'shan-co-thu', '200 g trà', '2.260.000'],
    ['van-go', 'go-mong-rong', 'mong-rong', '300 g trà', '6.000.000'],
    ['van-go', 'go-sen', 'sen-3-lan', '230 g trà', '9.900.000'],
    ['van-may', 'may-tien', 'bach-tra-tien', '12 gói × 10 g · 120 g trà', '2.128.000'],
    ['huyen-kim', 'luc-sen', 'luc-tra-sen', '12 gói × 10 g · 120 g trà', '1.060.000'],
    ['huyen-kim', 'luc-sen', 'sen-7-lan', '12 gói × 10 g · 120 g trà', '7.900.000'],
  ]) {
    const input = {...raw, requestId: crypto.randomUUID(), page: '/shop/hop-qua', scale: undefined,
      giftBox, giftSet, giftQuantity: 2, giftTea, giftTotal: '100.000', grams: 15, shell: 1};
    assert.equal((await send(input)).status, 201);
    const note = calls.at(-1).p_note;
    assert.ok(note.includes(pack));
    assert.ok(note.includes('Tổng dự kiến (hộp và trà): ' + total));
    assert.ok(!note.includes(input.giftTotal));
  }
});
