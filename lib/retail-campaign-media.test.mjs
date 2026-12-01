import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignPhotoSources, campaignPackValue, campaignShippingProgress } from './retail-campaign-media.js';

test('photo fallback uses only exact known catalogue identity',()=>{
  assert.deepEqual(campaignPhotoSources({id:'hong-tra-shan-mat',photoUrl:'/photo.jpg'}),['/photo.jpg','/export/core-hong-tra-shan-mat.jpeg']);
  assert.deepEqual(campaignPhotoSources({id:'luc-tra-shan-moc'}),['/export/core-luc-tra-shan-moc.jpeg']);
  assert.deepEqual(campaignPhotoSources({id:'op1'}),[]);
  assert.deepEqual(campaignPhotoSources({id:'hong-tra-shan-mat',photoUrl:'/export/core-hong-tra-shan-mat.jpeg'}),['/export/core-hong-tra-shan-mat.jpeg']);
});
const tea={id:'a',kind:'tea',line:'everyday'};
const small={product:tea,weight:'500g',unit:'pack',orderable:true,price:120000};
const big={product:tea,weight:'1kg',unit:'pack',orderable:true,price:200000};
test('comparison uses actual current prices per kilogram of the same tea',()=>{
  assert.deepEqual(campaignPackValue(big,[small,big]),{perKg:200000,savings:40000});
  assert.deepEqual(campaignPackValue(small,[small,big]),{perKg:240000,savings:0});
  assert.deepEqual(campaignPackValue(big,[{...small,product:{...tea,id:'b'},price:300000},{...small,orderable:false}]),{perKg:200000,savings:0});
  assert.equal(campaignPackValue({...big,weight:'20 viên'},[]),null);
});
test('shipping progress derives from existing weight policy, caps at 100%',()=>{
  assert.deepEqual(campaignShippingProgress({teaGrams:2500}),{percent:50,kg:2.5,goalKg:5});
  assert.deepEqual(campaignShippingProgress({teaGrams:6000}),{percent:100,kg:6,goalKg:5});
});

test('same-weight savings exclude fractional pack comparisons and insufficient stock',()=>{
  assert.deepEqual(campaignPackValue(big,[{...small,weight:'300g'}]),{perKg:200000,savings:0});
  assert.deepEqual(campaignPackValue(big,[{...small,stock:1}]),{perKg:200000,savings:0});
  assert.deepEqual(campaignPackValue(big,[{...small,stock:2}]),{perKg:200000,savings:40000});
});
