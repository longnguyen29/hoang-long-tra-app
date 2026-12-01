import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = "http://127.0.0.1:3100";
const mock = "http://127.0.0.1:3101";
const product = {id:"qa-tea",line:"everyday",available:true,limited:false,name:{vi:"Trà kiểm thử",en:"Test tea"},notes:{vi:"Trà dùng trong kiểm thử"},pack_size:"500g, 1kg",price:200000,kind:"tea",flavors:[]};
const otherProduct={...product,id:"qa-tea-other",name:{vi:"Trà thứ hai",en:"Second tea"},price:160000,pack_size:"1kg"};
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
        const data=u.pathname.endsWith("/catalog_products")?[product,otherProduct]:u.pathname.endsWith("/catalog_variants")?variants:[];
        return route.fulfill({json:data,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET,POST,OPTIONS"}});
      }
      // Block every external service and every local mutation except explicit mocks.
      if (u.origin!==base) return route.abort();
      if (u.pathname==="/api/retail-order") {
        orders++; payload=route.request().postDataJSON();
        return route.fulfill({json:{orderId:"qa-order-001",total:200000}});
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
    await page.screenshot({path:"qa-screenshots/landing-"+width+".png",fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"landing horizontal overflow "+width);
    await card.getByRole("button",{name:/^Mua ngay/}).click();
    const dialog=page.getByRole("dialog",{name:"Thanh toán"});
    await dialog.waitFor();
    await dialog.getByRole("button",{name:/Thêm địa chỉ nhận hàng/}).click();
    const addressDialog=page.getByRole("dialog",{name:"Địa chỉ nhận hàng"});
    await addressDialog.getByLabel("Họ tên người nhận").fill("QA Test");
    await addressDialog.getByLabel("Số điện thoại hoặc email").fill("invalid");
    await addressDialog.getByRole("button",{name:/Tỉnh \/ Thành phố/}).click();
    const provinceDialog=page.getByRole("dialog",{name:"Chọn tỉnh / thành phố"});
    await provinceDialog.getByLabel("Tìm tỉnh / thành phố").fill("ha noi");
    await provinceDialog.getByRole("button",{name:"Hà Nội",exact:true}).click();
    await addressDialog.getByLabel("Xã / Phường / Đặc khu").fill("Xã kiểm thử");
    await addressDialog.getByLabel("Số nhà, đường, thôn/xóm").fill("12 đường kiểm thử");
    await addressDialog.getByRole("button",{name:"Hoàn thành",exact:true}).click();
    await addressDialog.getByRole("alert").filter({hasText:"Nhập số điện thoại hoặc email hợp lệ"}).waitFor();
    assert.equal(orders,0);
    await addressDialog.getByLabel("Số điện thoại hoặc email").fill("0912345678");
    await addressDialog.getByRole("alert").filter({hasText:"Nhập số điện thoại hoặc email hợp lệ"}).waitFor({state:"hidden"});
    await addressDialog.getByRole("button",{name:"Nhập địa chỉ cũ hoặc tự nhập"}).click();
    assert.equal(await addressDialog.getByLabel("Địa chỉ đầy đủ").inputValue(),"12 đường kiểm thử, Xã kiểm thử, Hà Nội");
    await page.screenshot({path:"qa-screenshots/address-"+width+".png"});
    await addressDialog.getByRole("button",{name:"Hoàn thành",exact:true}).click();
    await dialog.getByRole("checkbox",{name:/Tôi đồng ý/}).check();
    await page.screenshot({path:"qa-screenshots/checkout-"+width+".png"});
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"drawer horizontal overflow "+width);
    await dialog.getByRole("button",{name:"Đặt hàng",exact:true}).click();
    await page.getByRole("heading",{name:"Hoàng Long đã nhận đơn"}).waitFor();
    assert.equal(orders,1);
    assert.deepEqual(payload.cart,{"qa-tea__1kg":1});
    assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem("hl-retail-cart-v2")))["qa-tea__500g"],1);
    assert.equal(payload.expectedTotal,200000);
    assert.equal(payload.customer.address,"12 đường kiểm thử, Xã kiểm thử, Hà Nội");
    assert.equal(payload.customer.consent,true);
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
    await ctx.close();
    console.log("PASS "+width+"px: pack, direct checkout, invalid contact, address fallback, one mocked receipt");
  }
} finally { await browser.close(); }
