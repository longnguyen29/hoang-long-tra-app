import { authenticateManagerRequest } from "@/lib/staff-api-auth";

const columns = "id,title,category,rank,priority,status,owner,impact,plan,next_action,success_criteria,target_date,version,updated_at";
const limits = {title:160, category:80, owner:160, impact:3000, plan:5000, next_action:1000, success_criteria:2000};
const priorities = ["critical","high","medium","low"];
const statuses = ["open","investigating","planned","in_progress","blocked","resolved","archived"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (body, status=200) => Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});

export async function GET(request) {
  const staff=await authenticateManagerRequest(request);
  if (!staff) return json({error:"unauthorized"},401);
  const {data,error}=await staff.admin.from("strategic_issues").select(columns).order("rank").order("id");
  return error ? json({error:"load_failed"},500) : json({issues:data});
}

export async function PUT(request) {
  const staff=await authenticateManagerRequest(request);
  if (!staff) return json({error:"unauthorized"},401);
  const body=await request.json().catch(()=>null);
  if (!body || typeof body!=="object") return json({error:"invalid"},400);
  const payload={};
  for (const [key,max] of Object.entries(limits)) {
    if (typeof body[key]!=="string" || body[key].trim().length>max) return json({error:"invalid"},400);
    payload[key]=body[key].trim();
  }
  if (!payload.title || !Number.isInteger(body.rank) || body.rank<1 || body.rank>9999 || !priorities.includes(body.priority) || !statuses.includes(body.status)) return json({error:"invalid"},400);
  if (body.target_date!==null) {
    if (typeof body.target_date!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.target_date)) return json({error:"invalid"},400);
    const date=new Date(body.target_date+"T00:00:00Z");
    if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0,10)!==body.target_date) return json({error:"invalid"},400);
  }
  Object.assign(payload,{rank:body.rank,priority:body.priority,status:body.status,target_date:body.target_date,updated_by:staff.user.id,updated_at:new Date().toISOString()});
  const table=staff.admin.from("strategic_issues");
  let mutation;
  if (body.id===null) mutation=table.insert(payload);
  else {
    if (typeof body.id!=="string" || !uuid.test(body.id) || !Number.isInteger(body.version) || body.version<1 || body.version>=2147483647) return json({error:"invalid"},400);
    mutation=table.update({...payload,version:body.version+1}).eq("id",body.id).eq("version",body.version);
  }
  const {data,error}=await mutation.select(columns).maybeSingle();
  if (error) return json({error:"save_failed"},500);
  if (!data) return json({error:"conflict"},409);
  return json({issue:data});
}
