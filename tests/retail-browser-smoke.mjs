import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = "http://127.0.0.1:3100";
const mock = "http://127.0.0.1:3101";
const product = {id:"qa-tea",line:"everyday",available:true,limited:false,name:{vi:"Trà kiểm thử",en:"Test tea"},notes:{vi:"Trà dùng trong kiểm thử"},pack_size:"500g, 1kg",price:200000,kind:"tea",flavors:[]};
const otherProduct={...product,id:"qa-tea-other",name:{vi:"Trà thứ hai",en:"Second tea"},price:160000,pack_size:"1kg"};
const gifts = [
  ["van-may-premium","Vân Mây · Premium",1350000,"Bạch Mẫu Đơn hoặc Bạch Trà Tiên"],
  ["van-may-standard","Vân Mây · Tiêu chuẩn",1000000,"Lục Trà Hoa Sen"],
  ["dong-hong-standard","Đồng Hồng · Tiêu chuẩn",1500000,"Lục Trà Sen và Lục Trà Lài"],
].map(([id,name,price,tea])=>({...product,id:"gift-box-"+id,name:{vi:"Hộp quà "+name},notes:{vi:tea},kind:"goods",line:"reserve",price,pack_size:"1 hộp"}));
const variants = [{product_id:"qa-tea",weight:"500g",price:120000,stock_soc_son:10},{product_id:"qa-tea",weight:"1kg",price:200000,stock_soc_son:10},{product_id:"qa-tea-other",weight:"1kg",price:160000,stock_soc_son:10}];
const browser = await chromium.launch({headless:true});
await mkdir("qa-screenshots",{recursive:true});
try {
  for (const width of [390,1280]) {
    const ctx = await browser.newContext({viewport:{width,height:900},locale:"vi-VN"});
    let orders=0, notifications=0, payload;
    const errors=[];
    await ctx.route("**/*", async route => {
      const u=new URL(route.request().url());
      if (u.origin===mock) {
        const data=u.pathname.endsWith("/catalog_products")?[product,otherProduct,...gifts]:u.pathname.endsWith("/catalog_variants")?variants:[];
        return route.fulfill({json:data,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET,POST,OPTIONS"}});
      }
      // Block every external service and every local mutation except explicit mocks.
      if (u.origin!==base) return route.abort();
      if (u.pathname==="/api/retail-order") {
        orders++; payload=route.request().postDataJSON();
        return route.fulfill({json:{orderId:"qa-order-001",total:payload.expectedTotal}});
      }
      if (u.pathname==="/api/notify-order") {notifications++;return route.fulfill({json:{ok:true}});}
      if (!["GET","HEAD"].includes(route.request().method())) return route.abort();
      return route.continue();
    });
    const page=await ctx.newPage();
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"/shop/uu-dai?lang=vi&tea=qa-tea-other");
    await page.getByRole("heading",{name:"Trà thứ hai",exact:true}).first().waitFor();
    await page.getByRole("button",{name:"Trà kiểm thử",exact:true}).click();
    assert.equal(new URL(page.url()).searchParams.get("tea"),"qa-tea");
    const card=page.locator("article").filter({has:page.getByRole("heading",{name:"Trà kiểm thử",exact:true})});
    await card.getByRole("button",{name:/^Mua ngay/}).waitFor();
    await card.getByRole("button",{name:"Hương vị",exact:true}).click();
    await card.getByRole("heading",{name:"Hương vị của dòng trà"}).waitFor();
    await card.getByRole("button",{name:"Cách pha",exact:true}).click();
    await card.getByRole("heading",{name:"Pha trà theo gu"}).waitFor();
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
    await page.screenshot({path:"qa-screenshots/gallery-"+width+".png"});
    await card.getByRole("button",{name:"Ảnh tiếp theo",exact:true}).click();
    await card.getByRole("button",{name:"Phóng to ảnh",exact:true}).click();
    const photoDialog=page.getByRole("dialog",{name:"Ảnh phóng to"});
    await photoDialog.waitFor();
    await photoDialog.getByRole("button",{name:"Đóng ảnh",exact:true}).click();
    await photoDialog.waitFor({state:"hidden"});
    await card.getByRole("button",{name:"Ảnh trà",exact:true}).click();
    await card.getByRole("button",{name:/^500g/}).click();
    await card.getByRole("button",{name:/Thêm.*vào giỏ/}).click();
    await page.getByRole("button",{name:/Mở giỏ hàng có/}).click();
    const cartDialog=page.getByRole("dialog",{name:"Giỏ hàng"});
    await cartDialog.getByRole("checkbox",{name:"Tất cả",exact:true}).uncheck();
    assert.ok(await cartDialog.getByRole("button",{name:"Mua hàng (0)",exact:true}).isDisabled());
    await cartDialog.getByRole("checkbox",{name:/Chọn Trà kiểm thử/}).check();
    assert.ok(await cartDialog.getByRole("button",{name:"Mua hàng (1)",exact:true}).isEnabled());
    await cartDialog.getByRole("button",{name:"Đóng giỏ hàng"}).click();
    await card.getByRole("button",{name:/^1kg/}).click();
    await card.getByText(/Tiết kiệm.*so với gói nhỏ/).waitFor();
    await card.getByRole("button",{name:/Combo 3 gói/}).click();
    assert.equal(await card.getByLabel("Gói 1",{exact:true}).inputValue(),"qa-tea__1kg");
    assert.equal(await card.getByLabel("Gói 2",{exact:true}).inputValue(),"qa-tea-other__1kg");
    await card.getByLabel("Gói 2",{exact:true}).selectOption("qa-tea-other__1kg");
    await card.getByLabel("Gói 3",{exact:true}).selectOption("qa-tea__500g");
    assert.equal(await card.getByRole("progressbar",{name:"Tiến độ miễn phí giao hàng"}).getAttribute("aria-valuenow"),"2.5");
    await page.screenshot({path:"qa-screenshots/landing-"+width+".png",fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"landing horizontal overflow "+width);
    await card.getByRole("button",{name:/^Mua ngay/}).click();
    const dialog=page.getByRole("region",{name:"ĐẶT HÀNG NGAY"});
    await dialog.waitFor();
    await dialog.getByLabel("Họ tên người nhận").fill("QA Test");
    if(width<768) await card.getByRole("button",{name:/^Mua ngay/}).waitFor({state:"hidden"});
    await dialog.getByLabel("Số điện thoại hoặc email").fill("invalid");
    await dialog.getByLabel("Tỉnh / Thành phố").selectOption("Hà Nội");
    await dialog.getByLabel("Xã / Phường / Đặc khu").fill("Xã kiểm thử");
    await dialog.getByLabel("Số nhà, đường, thôn/xóm").fill("12 đường kiểm thử");
    await dialog.getByRole("checkbox",{name:/Tôi đồng ý/}).check();
    await dialog.getByRole("button",{name:"Đặt hàng",exact:true}).click();
    await dialog.getByRole("alert").filter({hasText:"Nhập số điện thoại hoặc email hợp lệ"}).waitFor();
    assert.equal(orders,0);
    await dialog.getByLabel("Số điện thoại hoặc email").fill("0912345678");
    await dialog.getByRole("alert").filter({hasText:"Nhập số điện thoại hoặc email hợp lệ"}).waitFor({state:"hidden"});
    await dialog.getByRole("button",{name:"Nhập địa chỉ cũ hoặc tự nhập"}).click();
    assert.equal(await dialog.getByLabel("Địa chỉ đầy đủ").inputValue(),"12 đường kiểm thử, Xã kiểm thử, Hà Nội");
    await card.getByLabel("Gói 3",{exact:true}).selectOption("qa-tea__1kg");
    assert.equal(await dialog.getByLabel("Họ tên người nhận").inputValue(),"QA Test");
    assert.equal(await dialog.getByLabel("Địa chỉ đầy đủ").inputValue(),"12 đường kiểm thử, Xã kiểm thử, Hà Nội");
    await card.getByLabel("Gói 3",{exact:true}).selectOption("qa-tea__500g");
    await dialog.getByRole("radio",{name:/Tiền mặt.*Thu hộ/}).check();
    if(width<768) await card.getByRole("button",{name:/^Mua ngay/}).waitFor({state:"hidden"});
    await dialog.screenshot({path:"qa-screenshots/checkout-"+width+".png"});
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"inline form overflow "+width);
    await dialog.getByRole("button",{name:"Đặt hàng",exact:true}).click();
    await page.getByRole("heading",{name:"Hoàng Long đã nhận đơn"}).waitFor();
    assert.equal(orders,1);
    assert.deepEqual(payload.cart,{"qa-tea__1kg":1,"qa-tea-other__1kg":1,"qa-tea__500g":1});
    assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem("hl-retail-cart-v2")))["qa-tea__500g"],1);
    assert.equal(payload.expectedTotal,480000);
    assert.equal(payload.customer.address,"12 đường kiểm thử, Xã kiểm thử, Hà Nội");
    assert.equal(payload.customer.consent,true);
    assert.equal(payload.customer.payment,"cash");
    await page.getByRole("heading",{name:"Tiếp theo là gì?"}).waitFor();
    assert.deepEqual(errors,[]);
    await page.screenshot({path:"qa-screenshots/receipt-"+width+".png"});
    await page.goto(base+"/shop/qa-tea?lang=vi");
    await page.getByRole("button",{name:"Mua ngay",exact:true}).click();
    const sheet=page.getByRole("dialog",{name:"Chọn phân loại"});
    await sheet.waitFor();
    await sheet.locator('label:has(input[value="qa-tea__1kg"])').click();
    await sheet.getByRole("button",{name:"Tăng số lượng"}).click();
    await page.screenshot({path:"qa-screenshots/variant-"+width+".png"});
    await sheet.getByRole("button",{name:"Mua ngay",exact:true}).click();
    const productCheckout=page.getByRole("dialog",{name:"Thanh toán"});
    await productCheckout.waitFor();
    assert.ok(await productCheckout.getByText("×2",{exact:true}).isVisible());
    await productCheckout.getByRole("button",{name:"Đóng giỏ hàng"}).click();
    assert.equal(orders,1);
    assert.deepEqual(errors,[]);
    await page.goto(base+"/shop?lang=vi");
    await page.getByRole("group",{name:"Lọc theo nhóm trà"}).getByRole("link",{name:"Hộp quà trà"}).click();
    const designs=page.getByRole("group",{name:"Chọn mẫu hộp"});
    await designs.waitFor();
    assert.equal(await designs.getByRole("button").count(),4);
    assert.equal(await page.getByRole("radio").count(),2);
    await designs.getByRole("button",{name:"Vân Gỗ"}).click();
    await page.getByRole("status").filter({hasText:/3\.000\.000/}).waitFor();
    await page.getByRole("radio",{name:/Premium/}).check();
    await page.getByText("Lục Trà Dệt Gạo Sen · Ướp thủ công 3 lần",{exact:true}).waitFor();
    assert.equal(await page.getByText(/xác nhận số lần ướp/).count(),0);
    await page.getByRole("status").filter({hasText:/5\.000\.000/}).waitFor();
    for (const name of ["Huyền Kim", "Vân Mây"]) {
      await designs.getByRole("button",{name}).click();
      await page.getByText(name+" · 15–20 gói × 10 g · 150–200 g trà",{exact:true}).waitFor();
      await page.getByRole("radio",{name:/Premium.*Bạch Mẫu Đơn hoặc Bạch Trà Tiên/,checked:true}).waitFor();
      await page.getByText("Hoàng Long sẽ xác nhận loại trà trong hộp khi chốt đơn.").waitFor();
    }
    assert.equal(new URL(page.url()).searchParams.get("tier"),"premium");
    await page.getByRole("button",{name:"Tăng số hộp"}).click();
    assert.equal(new URL(page.url()).searchParams.get("box"),"van-may");
    await page.reload();
    await page.getByRole("heading",{name:"Vân Mây"}).waitFor();
    const addGift=page.getByRole("button",{name:"Thêm vào giỏ hàng",exact:true});
    await addGift.click();
    await page.getByRole("radio",{name:/Tiêu chuẩn/}).check();
    await addGift.click();
    await designs.getByRole("button",{name:"Đồng Hồng"}).click();
    await addGift.click();
    await addGift.click();
    await page.getByRole("button",{name:"Xem giỏ hàng (6)"}).waitFor();
    await page.reload();
    await page.getByRole("button",{name:"Xem giỏ hàng (6)"}).click();
    await cartDialog.getByText("Hộp quà Vân Mây · Premium",{exact:true}).waitFor();
    await cartDialog.getByText(/Bạch Mẫu Đơn hoặc Bạch Trà Tiên/).waitFor();
    assert.equal(await cartDialog.getByText("15–20 gói × 10 g · 150–200 g trà",{exact:true}).count(),2);
    await cartDialog.getByText(/Lục Trà Hoa Sen/).waitFor();
    await cartDialog.getByText(/Lục Trà Sen và Lục Trà Lài/).waitFor();
    await cartDialog.getByRole("button",{name:/Bớt Hộp quà Đồng Hồng/}).click();
    await cartDialog.getByRole("button",{name:"Mua hàng (5)"}).click();
    await productCheckout.getByText(/5\.320\.000/).first().waitFor();
    await productCheckout.getByRole("button",{name:/Thêm địa chỉ nhận hàng/}).click();
    const address=page.getByRole("dialog",{name:"Địa chỉ nhận hàng"});
    await address.getByLabel("Họ tên người nhận").fill("QA Test");
    await address.getByLabel("Số điện thoại hoặc email").fill("0912345678");
    await address.getByRole("button",{name:"Nhập địa chỉ cũ hoặc tự nhập"}).click();
    await address.getByLabel("Địa chỉ đầy đủ").fill("12 đường kiểm thử, Hà Nội");
    await address.getByRole("button",{name:"Hoàn thành"}).click();
    await productCheckout.getByRole("checkbox",{name:/Tôi đồng ý/}).check();
    await productCheckout.getByRole("button",{name:"Đặt hàng",exact:true}).click();
    await page.getByRole("heading",{name:"Hoàng Long đã nhận đơn"}).waitFor();
    assert.equal(orders,2);
    assert.deepEqual(payload.cart,{"qa-tea__500g":1,"gift-box-van-may-premium":2,"gift-box-van-may-standard":1,"gift-box-dong-hong-standard":1});
    assert.equal(payload.expectedTotal,5320000);
    assert.ok(payload.expectedLines.filter(line=>line.key.startsWith("gift-box-")).every(line=>line.unit==="hộp"));
    assert.deepEqual(errors,[]);
    await ctx.close();
    console.log("PASS "+width+"px: retail checkout and multi-edition gift cart with mocked orders");
  }
} finally { await browser.close(); }
