const { chromium } = require("playwright"),
  { spawn } = require("child_process"),
  fs = require("fs"),
  { once } = require("events"),
  path = require("path"),
  assert = require("node:assert/strict");
const folder = path.join(__dirname, "web-build"),
  dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "lkb-admin-")),
  store =
    process.env.LKB_TEST_STORE ||
    [path.resolve(__dirname, "../LKB-Mobile/backend"), path.resolve(__dirname, "../store")].find((d) =>
      fs.existsSync(path.join(d, "server.mjs")),
    ) ||
    path.resolve(__dirname, "../store"),
  origin = "http://127.0.0.1:4192";
let server, gateway, customerGateway, b, p;
async function main() {
  server = spawn(process.execPath, [path.join(store, "server.mjs")], {
    env: {
      ...process.env,
      PORT: "4192",
      SHOP_DB: path.join(dir, "test.sqlite"),
      SHOP_MODE: "demo",
      NODE_ENV: "test",
      PUBLIC_ORIGIN: "",
      LKB_TEST_MAILBOX: path.join(dir, "mail"),
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await once(server.stdout, "data");
  async function call(url, body) {
    const r = await fetch(origin + "/api/" + url, {
      method: body ? "POST" : "GET",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const x = await r.json();
    if (x.error) throw Error(x.error);
    return x;
  }
  const password = require("crypto").randomUUID();
  await call("admin/login", { setup: true, password });
  gateway = require("./gateway.cjs")({
    api: 4192,
    folder,
    pcAddress: "127.0.0.1:4193",
  }).listen(4193, "127.0.0.1");
  b = await chromium.launch({ channel: "msedge" });
  p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(3500);
  p.on("pageerror", (e) => console.log(e.message.slice(0, 160)));
  const btn = (name) => p.getByRole("button", { name, exact: true }).click(),
    fill = (l, v) => p.getByLabel(l, { exact: true }).fill(v),
    seen = (t) => p.getByText(t).first().waitFor(),
    stock = async () => (await call("storefront")).products[0];
  await p.goto("http://127.0.0.1:4193");
  await fill("Admin password", password);
  await btn("Sign in");
  await seen("Recent orders");
  await btn("Products");
  await btn("Add product");
  const file = await Promise.all([
    p.waitForEvent("filechooser"),
    btn("Choose cover"),
  ]);
  await file[0].setFiles(path.join(__dirname, "icon.png"));
  await seen("Replace cover");
  await fill("SKU", "DEMO1");
  await fill("Product name", "Handloom cotton");
  await fill("Colour", "Ivory");
  await fill("Price per metre (₹)", "800");
  await fill("Weight (g)", "250");
  await fill("Roll stock (m)", "15");
  await p.getByLabel("Visible to customers").click();
  await btn("Save product");
  await seen("Product saved");
  assert.equal((await stock()).price, 800);
  await btn("Edit DEMO1");
  await fill("Price per metre (₹)", "750");
  await fill("Roll stock (m)", "12");
  await btn("Save product");
  await seen("Product saved");
  assert.equal((await stock()).price, 750);
  console.log("Login, photo upload, create, update, storefront sync OK");
  const shop =
    process.env.LKB_CUSTOMER_APP || path.resolve(__dirname, "../LKB-App");
  customerGateway = require(path.join(shop, "gateway.cjs"))({
    api: 4192,
    folder: path.join(shop, "web-build"),
    pcAddress: "127.0.0.1:4194",
  }).listen(4194, "127.0.0.1");
  const customer = await b.newPage({
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
  });
  customer.setDefaultTimeout(5000);
  const customerBtn = (name) =>
    customer.getByRole("button", { name, exact: true }).click();
  await customer.goto("http://127.0.0.1:4194");
  await customerBtn("Shop");
  await customer.getByTestId("item-DEMO1").click();
  await customerBtn("2 m");
  await customer.getByTestId("add").click();
  const checkout = () => customer.getByTestId("checkout").click();
  await checkout();
  for (const [label, value] of [
    ["Full name", "Demo Buyer"],
    ["Mobile number", "9000000000"],
    ["Street, city and state", "Test Street, Delhi, Delhi"],
    ["PIN code", "110001"],
  ])
    await customer.getByLabel(label, { exact: true }).fill(value);
  await checkout();
  const [response] = await Promise.all([
    customer.waitForResponse((r) => r.url().endsWith("/api/orders")),
    checkout(),
  ]);
  const order = await response.json();
  await customer.getByText("Test order placed").waitFor();
  assert.equal((await stock()).stock.roll, 10);
  await btn("Today");
  await btn("Refresh");
  await seen("Demo Buyer");
  await p.screenshot({ path: path.join(dir, "dashboard.jpg") });
  console.log(dir);
  for (const next of ["packed", "shipped", "delivered", "refunded"]) {
    await btn("Orders");
    await btn("Order " + order.id);
    if (next === "shipped")
      await fill("Courier and tracking", "Demo courier #100");
    await btn("Mark " + next);
    await btn("Confirm");
    await seen("Order updated");
    await customerBtn("Refresh status");
    await customer
      .getByText(next[0].toUpperCase() + next.slice(1), { exact: true })
      .waitFor();
    assert.equal(
      (await call("status/" + order.id)).status,
      next === "refunded" ? "test-refunded" : next,
    );
  }
  console.log("Guest order to delivery and demo refund OK");
  async function buyer(route, body) {
    const r = await p.request.post(origin + "/api/" + route, {
      headers: { Origin: origin },
      data: body,
    });
    const x = await r.json();
    if (x.error) throw Error(x.error);
    return x;
  }
  const member = await buyer("member", {
    action: "register",
    username: "testmobile",
    password: require("crypto").randomUUID(),
  });
  const purchase = () =>
    buyer("orders", {
      name: "Member Buyer",
      phone: "9000000000",
      address: "Test Street, Delhi, Delhi",
      pin: "110001",
      items: [{ id: "DEMO1", option: "2", qty: 1, price: 750 }],
      accountId: member.user.id,
      result: "success",
      shipping: 0,
      discount: 0,
      fromCart: true,
    });
  const a = await purchase();
  await buyer("member", {
    action: "request",
    kind: "cancel",
    reason: "Changed my mind",
    id: a.id,
  });
  await btn("Inbox");
  await btn("Refresh");
  await seen("Changed my mind");
  for (const state of ["approved", "completed"]) {
    await btn("Mark " + state);
    await btn("Confirm");
    await seen("Saved");
  }
  assert.equal((await call("status/" + a.id)).status, "cancelled");
  const b2 = await purchase();
  await btn("Orders");
  await btn("Refresh");
  for (const next of ["packed", "shipped", "delivered"]) {
    await btn("Order " + b2.id);
    if (next === "shipped")
      await fill("Courier and tracking", "Courier example");
    await btn("Mark " + next);
    await btn("Confirm");
    await seen("Order updated");
  }
  await buyer("member", {
    action: "review",
    id: "DEMO1",
    stars: 5,
    body: "Lovely handloom texture",
  });
  await btn("Inbox");
  await btn("Refresh");
  await btn("Publish");
  await btn("Confirm");
  await seen("Saved");
  assert.equal((await stock()).reviews.length, 1);
  await btn("Hide");
  await btn("Confirm");
  await seen("Saved");
  assert.equal((await stock()).reviews.length, 0);
  console.log("Member cancellation, review approval and hiding OK");
  await seen("No open requests.");
  await btn("Store");
  await btn("Shop details & checkout");
  await fill("Delivery fee (₹)", "50");
  await btn("Save settings");
  await btn("Confirm");
  await seen("Settings saved");
  assert.equal((await call("storefront")).settings.shipping, 50);
  await btn("Featured products");
  await btn("DEMO1 · Handloom cotton");
  await btn("Save selection");
  await seen("Slider saved");
  await btn("Coupons");
  await fill("Code", "SAVE10");
  await fill("Discount (%)", "10");
  await fill("Expiry (YYYY-MM-DD)", "2035-12-31");
  await btn("Save offer");
  await btn("Confirm");
  await seen("Offer saved");
  await btn("Remove offer");
  await btn("Confirm");
  await seen("Saved");
  await btn("Products");
  await btn("Add product");
  await btn("Ready-made");
  for (const action of ["Choose cover", "Add gallery photo"]) {
    const [chooser] = await Promise.all([
      p.waitForEvent("filechooser"),
      btn(action),
    ]);
    await chooser.setFiles(path.join(__dirname, "icon.png"));
    await seen(action === "Choose cover" ? "Replace cover" : "Remove photo");
  }
  await fill("SKU", "DEMO2");
  await fill("Product name", "Cotton kurta");
  await fill("Unit price (₹)", "1400");
  await fill("Weight (g)", "300");
  for (const k of ["S", "M", "L", "XL"]) await fill("Stock · " + k, "3");
  await btn("Save product");
  await seen("Product saved");
  assert.equal((await call("storefront")).products.length, 1);
  await btn("Hidden");
  await btn("Edit DEMO2");
  await p.getByLabel("Visible to customers").click();
  await btn("Save product");
  await seen("Product saved");
  const shirt = (await call("storefront")).products.find(
    (x) => x.id === "DEMO2",
  );
  assert.equal(shirt.stock.M, 3);
  assert.equal(shirt.gallery.length, 1);
  await btn("Edit DEMO2");
  await fill("Product name", "Unsaved name");
  await btn("Orders");
  await btn("Go back");
  await btn("Orders");
  await btn("Confirm");
  await seen("To do");
  console.log(
    "Ready-made sizes, gallery, visibility and unsaved edit warning OK",
  );
  await btn("Store");
  await btn("Store rules");
  await fill("Low stock threshold", "4");
  await btn("Save rules");
  await btn("Confirm");
  await seen("Saved");
  await btn("Store");
  await btn("Purchases");
  await fill("Product SKU", "DEMO1");
  await btn("roll");
  await fill("Supplier", "Test weaver");
  await fill("Quantity", "5");
  await fill("Unit cost (₹)", "300");
  await btn("Receive stock");
  await btn("Confirm");
  await seen("Saved");
  await btn("Store");
  await btn("Stock history");
  await seen("DEMO1");
  await btn("Store");
  await btn("Bulk inventory");
  await fill("Find SKU", "DEMO1");
  await fill("Price", "780");
  await btn("Save changes · 1");
  await btn("Confirm");
  await seen("Saved");
  assert.equal(
    (await call("storefront")).products.find((x) => x.id === "DEMO1").price,
    780,
  );
  await btn("Store");
  await btn("Import CSV");
  await fill(
    "CSV rows",
    "id,name,color,price,weight,type,options,quantity\nDEMO3,Green wrap,Sage,200,20,fabric,1.5|2,10",
  );
  await btn("Review import");
  await btn("Confirm");
  await seen("Saved");
  await btn("Products");
  await btn("Hidden");
  await seen("Green wrap");
  await btn("Store");
  await btn("Reports");
  await fill("Description", "Transport");
  await fill("Amount (₹)", "80");
  await btn("Record expense");
  await seen("Transport");
  const download = p.waitForEvent("download");
  await btn("Export monthly CSV");
  assert.equal((await download).suggestedFilename(), "Monthly-sales.csv");
  await btn("Remove expense");
  await btn("Confirm");
  await seen("Saved");
  console.log(
    "Policy, purchases, stock, bulk edits, CSV import and export, reports OK",
  );
  for (const k of ["Notifications", "System health", "Security"]) {
    await btn("Store");
    await btn(k);
    await seen(k);
  }
  await btn("Store");
  await btn("Customer directory");
  await fill("Private note", "Demo note");
  await btn("Save note");
  await seen("Saved");
  const staffPassword = require("crypto").randomUUID();
  for (const role of ["stock", "dispatch"]) {
    await btn("Store");
    await btn("Staff");
    await fill("New staff username", role + "qa");
    await fill("Temporary password · 12+ characters", staffPassword);
    await btn(role);
    await btn("Create staff");
    await btn("Confirm");
    await seen(role + "qa");
  }
  await btn("Store");
  await btn("Sign out");
  await seen("Owner sign in");
  await p.reload();
  await seen("Owner sign in");
  console.log("Inbox, settings, slider, offers, logout OK");
  const shipment = await call("orders", {
    name: "Dispatch Buyer",
    phone: "9000000000",
    address: "Test Street, Delhi, Delhi",
    pin: "110001",
    items: [{ id: "DEMO2", option: "M", qty: 1, price: 1400 }],
    accountId: null,
    result: "success",
    shipping: 50,
    discount: 0,
    fromCart: true,
  });
  for (const role of ["stock", "dispatch"]) {
    await btn("Staff sign in");
    await fill("Staff username", role + "qa");
    await fill("Staff password", staffPassword);
    await btn("Open workspace");
    await seen("End shift");
    if (role === "stock") {
      await fill("Find SKU", "DEMO1");
      await fill("roll", "19");
      await btn("Save changes · 1");
      await p.waitForFunction(() =>
        document.body.innerText.includes("Save changes · 0"),
      );
    }
    if (role === "dispatch") {
      await btn("Mark packed");
      await fill("Tracking", "Example courier 345");
      await btn("Mark shipped");
      await btn("Mark delivered");
      await p
        .getByText("Dispatch Buyer", { exact: false })
        .waitFor({ state: "hidden" });
      assert.equal((await call("status/" + shipment.id)).status, "delivered");
    }
    await btn("End shift");
    await seen("Owner sign in");
  }
  assert.equal(
    (await call("storefront")).products.find((x) => x.id === "DEMO1").stock
      .roll,
    19,
  );
  console.log("Stock and dispatch staff sign-in, stock sync, sign-out OK");
}
main()
  .catch(async (e) => {
    console.log(e.message.slice(0, 320));
    if (p) console.log((await p.locator("body").innerText()).slice(0, 400));
    process.exitCode = 1;
  })
  .finally(async () => {
    await b?.close();
    gateway?.close();
    customerGateway?.close();
    server?.kill();
  });
