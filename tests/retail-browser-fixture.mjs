import { createServer } from "node:http";
const product = {id:"qa-tea",line:"everyday",available:true,limited:false,name:{vi:"Trà kiểm thử",en:"Test tea"},notes:{vi:"Trà dùng trong kiểm thử"},pack_size:"500g, 1kg",price:200000,kind:"tea",flavors:[]};
const variants = [{product_id:"qa-tea",weight:"500g",price:120000,stock_soc_son:10},{product_id:"qa-tea",weight:"1kg",price:200000,stock_soc_son:10}];
createServer((req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1:3101").pathname;
  res.setHeader("Content-Type","application/json");
  if (req.method==="GET" && path==="/rest/v1/catalog_products") return res.end(JSON.stringify([product]));
  if (req.method==="GET" && path==="/rest/v1/catalog_variants") return res.end(JSON.stringify(variants));
  res.statusCode=404;res.end(JSON.stringify({message:"fixture only"}));
}).listen(3101,"127.0.0.1");
