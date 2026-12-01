import assert from 'node:assert/strict';
import test from 'node:test';
import { campaignSelection, defaultCampaignMix } from './retail-campaign-selection.js';
import { retailVolumeBenefits } from './retail-volume-policy.js';

const a={key:'tea-a__1kg',orderable:true,stock:5,price:200000,unit:'kg',product:{kind:'tea',line:'everyday'}};
const b={key:'tea-b__500g',orderable:true,stock:2,price:120000,unit:'pack',weight:'500g',product:{kind:'tea',line:'everyday'}};
test('mixed offer combines repeated packs, resolves current prices and computes actual total',()=>{
  const result=campaignSelection([{key:a.key,qty:1,price:1},{key:b.key,qty:1},{key:a.key,qty:1}],[a,b]);
  assert.deepEqual(result.cart,{[a.key]:2,[b.key]:1});
  assert.equal(retailVolumeBenefits(result.lines).total,520000);
});
test('combined offer never exceeds stock or cumulative saved cart capacity',()=>{
  assert.equal(campaignSelection([{key:b.key,qty:1},{key:b.key,qty:2}],[a,b]),null);
  assert.equal(campaignSelection([{key:a.key,qty:3}],[a,b],{[a.key]:3}),null);
  assert.ok(campaignSelection([{key:a.key,qty:5}],[a,b]));
});
test('unknown, sold-out and invalid quantity are rejected, not silently removed',()=>{
  for(const entries of [[],[{key:'missing',qty:1}],[{key:a.key,qty:0}],[{key:b.key,qty:1.5}],[{key:b.key,qty:-1}],[{key:a.key,qty:1001}]])assert.equal(campaignSelection(entries,[a,b]),null);
  assert.equal(campaignSelection([{key:a.key,qty:1}],[{...a,orderable:false}]),null);
});
test('existing policy alone determines free shipping and discount',()=>{
  const result=campaignSelection([{key:a.key,qty:5}],[a,b]);
  assert.equal(retailVolumeBenefits(result.lines).freeShippingEligible,true);
  assert.equal(retailVolumeBenefits(result.lines).discount,0);
});

test('suggested combo retains requested pack and prefers distinct teas at comparable weight',()=>{
  const options=[
    {...a,product:{...a.product,id:'hong-tra-shan-mat'}},
    {...b,product:{...b.product,id:'hong-tra-shan-mat'}},
    {...a,key:'green-1kg',product:{...a.product,id:'luc-tra-shan-moc'}},
    {...a,key:'floral-1kg',product:{...a.product,id:'luc-tra-ngoc-lan'}},
  ];
  assert.deepEqual(defaultCampaignMix(options[0],options),[a.key,'green-1kg','floral-1kg']);
  assert.ok(campaignSelection(defaultCampaignMix(options[0],options).map(key=>({key,qty:1})),options));
});
test('suggested combo never exceeds limited stock and cannot promise unavailable third pack',()=>{
  const only={...a,stock:2,product:{...a.product,id:'a'}};
  assert.deepEqual(defaultCampaignMix(only,[only]),[a.key,a.key]);
  const second={...b,stock:1,product:{...b.product,id:'b'}};
  const mix=defaultCampaignMix(only,[only,second]);
  assert.equal(mix.length,3);
  assert.ok(campaignSelection(mix.map(key=>({key,qty:1})),[only,second]));
});
