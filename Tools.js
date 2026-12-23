import React, { useState } from "react";
import { View, ScrollView, Platform, Share } from "react-native";
import { T, B, Field, s } from "./ui";
import { api, money } from "./store";
import { forget, suspendLock } from "./Device";
import Papa from "papaparse";
import { CameraView, useCameraPermissions } from "expo-camera";
import { getDocumentAsync } from "expo-document-picker";
export const menu = [
  "Reports",
  "Bulk inventory",
  "Purchases",
  "Stock history",
  "Import CSV",
  "Staff",
  "Store rules",
  "System health",
  "Security",
  "Notifications",
];
const num = (x) => {
  if (x == null || String(x).trim() === "") return null;
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};
const matches = (q, ...xs) =>
  xs.join(" ").toLowerCase().includes(q.trim().toLowerCase());
const day = (v) =>
  new Date(new Date(v).getTime() + 19800000).toISOString().slice(0, 10);
function form(v, set) {
  return (key, title, opt = {}) => (
    <Field
      key={key}
      title={title}
      value={String(v[key] ?? "")}
      onChangeText={(x) => set({ ...v, [key]: x })}
      {...opt}
    />
  );
}
const numeric = { keyboardType: "decimal-pad" },
  secret = { secureTextEntry: true, autoCapitalize: "none" };
async function download(name, rows) {
  const csv = Papa.unparse(rows, { escapeFormulae: true });
  if (Platform.OS === "web") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = name + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    return;
  }
  const { File, Paths } = require("expo-file-system"),
    f = new File(Paths.cache, name + ".csv");
  try {
    f.write(csv);
    await require("expo-sharing").shareAsync(f.uri, { mimeType: "text/csv" });
  } finally {
    if (f.exists) f.delete();
  }
}
export function Scan({ found }) {
  return Platform.OS === "web" ? null : <Scanner found={found} />;
}
function Scanner({ found }) {
  const [active, set] = useState(false),
    [perm, request] = useCameraPermissions(),
    [info, note] = useState("");
  return (
    <>
      <B
        alt
        onPress={async () => {
          if (active) return set(false);
          if (perm?.granted || (await request()).granted) {
            suspendLock(60000);
            note("");
            set(true);
          } else note("Allow camera access or search by SKU.");
        }}
      >
        {active ? "Close scanner" : "Scan product label"}
      </B>
      {!!info && <T>{info}</T>}
      {active && (
        <CameraView
          style={{ height: 210 }}
          barcodeScannerSettings={{
            barcodeTypes: ["qr", "code128", "ean13", "ean8", "code39"],
          }}
          onBarcodeScanned={({ data }) => {
            set(false);
            found(data.trim().slice(0, 100));
          }}
        />
      )}
    </>
  );
}
export function Note({ x, save }) {
  const [note, set] = useState(x.note || "");
  return (
    <>
      <Field
        title="Private note"
        maxLength={500}
        value={note}
        onChangeText={set}
      />
      {note !== (x.note || "") && (
        <B
          alt
          onPress={() =>
            save("manage", { action: "note", id: x.id, note }, "Customers")
          }
        >
          Save note
        </B>
      )}
    </>
  );
}
function Bulk({ products, costs, submit, busy, dirty }) {
  const [q, search] = useState(""),
    [rows, edit] = useState({});
  const ids = Object.keys(rows);
  function change(p, patch) {
    if (dirty) dirty.current = true;
    edit({
      ...rows,
      [p.id]: {
        id: p.id,
        version: p.version,
        original: p.stock,
        stock: { ...p.stock },
        price: p.price,
        cost: costs?.[p.id],
        ...rows[p.id],
        ...patch,
      },
    });
  }
  return (
    <>
      <Scan found={search} />
      <Field title="Find SKU" value={q} onChangeText={search} />
      <B
        disabled={!ids.length || busy}
        onPress={() =>
          submit(
            Object.values(rows).map((x) => ({
              ...x,
              price: num(x.price),
              cost: x.cost == null ? undefined : num(x.cost),
              stock: Object.fromEntries(
                Object.entries(x.stock).map(([k, n]) => [k, num(n)]),
              ),
            })),
          )
        }
      >
        {"Save changes · " + ids.length}
      </B>
      <T style={s.small}>
        Showing up to 20 matches. Search to edit other products in the same
        batch.
      </T>
      {products
        .filter((p) => matches(q, p.id, p.name))
        .slice(0, 20)
        .map((p) => {
          const r = rows[p.id] || p;
          return (
            <View key={p.id} style={s.card}>
              <T style={s.price}>
                {p.id} · {p.name}
              </T>
              {!!costs && (
                <View style={s.row}>
                  {["price", "cost"].map((k) => (
                    <View key={k} style={{ flex: 1 }}>
                      <Field
                        title={k === "price" ? "Price" : "Unit cost"}
                        {...numeric}
                        value={String(r[k] ?? costs[p.id] ?? "")}
                        onChangeText={(v) => change(p, { [k]: v })}
                      />
                    </View>
                  ))}
                </View>
              )}
              <View style={s.wrap}>
                {Object.entries(r.stock).map(([k, v]) => (
                  <View key={k} style={{ width: 100 }}>
                    <Field
                      title={k}
                      value={String(v)}
                      {...numeric}
                      onChangeText={(n) =>
                        change(p, { stock: { ...r.stock, [k]: n } })
                      }
                    />
                  </View>
                ))}
              </View>
            </View>
          );
        })}
    </>
  );
}
export function Staff({ exit, run, busy }) {
  const [r, set] = useState({}),
    [v, edit] = useState({}),
    field = form(v, edit);
  function act(action, body = {}) {
    run(async () => {
      const data = await api("team", { ...body, action });
      edit({});
      set(data);
      if (action === "logout") exit();
    });
  }
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.section}
    >
      <T style={s.title}>Staff access</T>
      {!r.user ? (
        <>
          {field("username", "Staff username", { autoCapitalize: "none" })}
          {field("password", "Staff password", secret)}
          {field("code", "Authenticator code (if required)", {
            keyboardType: "number-pad",
            maxLength: 6,
          })}
          <B disabled={busy} onPress={() => act("login", v)}>
            Open workspace
          </B>
          <B alt onPress={exit}>
            Owner sign in
          </B>
        </>
      ) : (
        <>
          <T>
            {r.user.username} · {r.user.role}
          </T>
          <B alt disabled={busy} onPress={() => act("logout")}>
            End shift
          </B>
          <B alt onPress={() => act("session")}>
            Reload tasks
          </B>
          {r.products ? (
            <Bulk
              key={r.products.map((p) => p.version).join("-")}
              products={r.products}
              busy={busy}
              submit={(rows) => act("bulk", { rows })}
            />
          ) : (
            r.orders.map((o) => {
              const next =
                o.status === "shipped"
                  ? "delivered"
                  : o.status === "packed"
                    ? "shipped"
                    : "packed";
              return (
                <View style={s.card} key={o.id}>
                  <T style={s.price}>
                    {o.name} · {o.status}
                  </T>
                  <T selectable>
                    {o.phone} · {o.address} {o.pin}
                  </T>
                  {o.cod && <T>Collect {money(o.total)}</T>}
                  {o.lines.map((l, i) => (
                    <T key={i}>
                      {l.id} · {l.name} · {l.option} × {l.qty}
                    </T>
                  ))}
                  {next === "shipped" && field(o.id, "Tracking")}
                  <B
                    disabled={busy}
                    onPress={() =>
                      act("dispatch", {
                        id: o.id,
                        status: o.status,
                        next,
                        tracking: v[o.id],
                      })
                    }
                  >
                    {"Mark " + next}
                  </B>
                </View>
              );
            })
          )}
        </>
      )}
    </ScrollView>
  );
}
function Reports({ d, save, confirm, run }) {
  const m = d.management,
    [v, set] = useState({ day: day(Date.now()) }),
    field = form(v, set);
  const sales = d.orders.filter(
    (o) =>
      ["paid", "test-paid", "packed", "shipped", "delivered"].includes(
        o.status,
      ) &&
      (!o.cod || o.status === "delivered"),
  );
  const months = [
    ...new Set([
      ...sales.map((o) => day(o.date).slice(0, 7)),
      ...m.expenses.map((x) => x.day.slice(0, 7)),
    ]),
  ]
    .sort()
    .reverse();
  const round2 = (n) => Math.round(n * 100) / 100;
  const data = months.map((month) => {
    const rows = sales.filter((o) => day(o.date).startsWith(month)),
      lines = rows.flatMap((o) => o.lines),
      value = round2(rows.reduce((n, o) => n + o.total, 0)),
      expenses = round2(
        m.expenses
          .filter((x) => x.day.startsWith(month))
          .reduce((n, x) => n + x.amount, 0),
      ),
      cost = round2(
        lines.reduce((n, l) => n + l.units * (l.unitCost || 0), 0),
      );
    return {
      month,
      orders: rows.length,
      value,
      cost,
      expenses,
      profit: lines.some((l) => l.unitCost == null)
        ? "Missing costs"
        : round2(value - cost - expenses),
    };
  });
  return (
    <>
      <T style={s.small}>
        IST · {d.settings?.mode === "demo" ? "Demo sales" : "Sales"} including
        delivery, less recorded product costs and expenses. COD counts at
        delivery. Refunded orders excluded.
      </T>
      {data.map((x) => (
        <View style={s.card} key={x.month}>
          <T style={s.label}>
            {x.month} · {x.orders} orders
          </T>
          <T style={s.title}>{money(x.value)}</T>
          <T>
            Costs {money(x.cost)} · Expenses {money(x.expenses)}
          </T>
          <T style={s.price}>
            Estimated profit ·{" "}
            {typeof x.profit === "number" ? money(x.profit) : x.profit}
          </T>
        </View>
      ))}
      <B
        disabled={!data.length}
        alt
        onPress={() => run(() => download("Monthly-sales", data))}
      >
        Export monthly CSV
      </B>
      <B
        disabled={!d.orders.length}
        alt
        onPress={() =>
          run(() =>
            download(
              "Orders",
              d.orders.map(
                ({ id, status, date, total, shipping, discount }) => ({
                  id,
                  status,
                  date,
                  total,
                  shipping,
                  discount,
                }),
              ),
            ),
          )
        }
      >
        Export orders CSV
      </B>
      <View style={s.card}>
        <T style={s.heading}>Expenses</T>
        {field("label", "Description")}
        {field("amount", "Amount (₹)", numeric)}
        {field("day", "Date (YYYY-MM-DD)")}
        <B
          disabled={!v.label?.trim() || num(v.amount) == null || num(v.amount) <= 0}
          onPress={() =>
            save(
              "manage",
              { ...v, action: "expense", amount: num(v.amount) },
              "Reports",
            )
          }
        >
          Record expense
        </B>
      </View>
      {m.expenses.map((x) => (
        <View key={x.id} style={s.card}>
          <T>
            {x.day} · {x.label} · {money(x.amount)}
          </T>
          <B
            danger
            onPress={() =>
              confirm("Remove expense?", () =>
                save(
                  "manage",
                  { action: "removeExpense", id: x.id },
                  "Reports",
                ),
              )
            }
          >
            Remove expense
          </B>
        </View>
      ))}
    </>
  );
}
const template =
  "id,name,color,price,weight,type,options,quantity\nFAB01,Cotton,Ivory,700,200,fabric,1.5|2|2.5,20";
export function Tools(props) {
  const { d, screen: k, save, run, confirm, busy, dirty, note, load } = props,
    m = d.management;
  const [v, edit] = useState(
      k === "Store rules"
        ? { ...m.policy, pins: m.policy.pins.join(", ") }
        : { role: "stock" },
    ),
    [q, search] = useState(""),
    [raw, text] = useState(""),
    [totp, setTotp] = useState(""),
    [limit, more] = useState(30);
  const field = form(v, (x) => {
    dirty.current = true;
    edit(x);
  });
  const send = (action, body) => save("manage", { ...body, action }, k);
  function page() {
    switch (k) {
      case "Reports":
        return <Reports {...props} />;
      case "Bulk inventory":
        return (
          <>
            <B
              alt
              onPress={() =>
                run(() =>
                  download(
                    "Inventory",
                    d.products.flatMap((p) =>
                      Object.entries(p.stock).map(([variant, stock]) => ({
                        sku: p.id,
                        name: p.name,
                        variant,
                        stock,
                        price: p.price,
                        cost: m.costs[p.id],
                      })),
                    ),
                  ),
                )
              }
            >
              Export inventory CSV
            </B>
            <Bulk
              products={d.products}
              dirty={dirty}
              costs={m.costs}
              busy={busy}
              submit={(rows) =>
                confirm("Update " + rows.length + " products?", () =>
                  send("bulk", { rows }),
                )
              }
            />
          </>
        );
      case "Purchases":
      case "Stock history": {
        const purchases = k === "Purchases",
          p = d.products.find((x) => x.id === q.toUpperCase().trim()),
          rows = (purchases ? m.purchases : m.movements).filter((x) =>
            matches(q, x.sku, x.supplier),
          );
        return (
          <>
            <Scan found={search} />
            <Field
              title="Product SKU"
              value={q}
              onChangeText={(x) => {
                search(x);
                edit({});
              }}
            />
            {purchases &&
              (p ? (
                <View style={s.card}>
                  <T>{p.name}</T>
                  <View style={s.wrap}>
                    {Object.keys(p.stock).map((x) => (
                      <B
                        key={x}
                        alt={v.variant !== x}
                        onPress={() => edit({ ...v, variant: x })}
                      >
                        {x}
                      </B>
                    ))}
                  </View>
                  {field("supplier", "Supplier")}
                  {field("qty", "Quantity", numeric)}
                  {field("cost", "Unit cost (₹)", numeric)}
                  <B
                    disabled={!v.variant}
                    onPress={() =>
                      confirm("Increase stock and update cost?", () =>
                        send("purchase", {
                          ...v,
                          id: p.id,
                          qty: num(v.qty),
                          cost: num(v.cost),
                        }),
                      )
                    }
                  >
                    Receive stock
                  </B>
                </View>
              ) : (
                <T>Enter the exact SKU to receive stock.</T>
              ))}
            {rows.slice(0, limit).map((x, i) => (
              <View style={s.card} key={i}>
                <T style={s.price}>
                  {x.sku} · {x.variant}
                </T>
                <T>
                  {purchases
                    ? x.supplier + " · " + x.qty + " × " + money(x.cost)
                    : x.before + " → " + x.after}
                </T>
                <T style={s.small}>{new Date(x.at).toLocaleString()}</T>
              </View>
            ))}
            {rows.length > limit && (
              <B alt onPress={() => more(limit + 30)}>
                Load more
              </B>
            )}
          </>
        );
      }
      case "Import CSV":
        return (
          <>
            <T>
              Import up to 100 hidden drafts. Use fabric or garment. Separate
              sizes and matching quantities with |. Add covers before
              publishing.
            </T>
            <T selectable style={s.small}>
              {template}
            </T>
            <B
              alt
              onPress={() =>
                run(async () => {
                  suspendLock(60000);
                  const r = await getDocumentAsync({
                    type: "*/*",
                    copyToCacheDirectory: true,
                  });
                  if (r.canceled) return;
                  const f = r.assets[0];
                  if (f.size > 180000)
                    throw Error("Choose a CSV under 180 KB.");
                  text(
                    Platform.OS === "web"
                      ? await f.file.text()
                      : await new (require("expo-file-system").File)(
                          f.uri,
                        ).text(),
                  );
                })
              }
            >
              Choose CSV
            </B>
            <Field
              title="CSV rows"
              multiline
              maxLength={180000}
              value={raw}
              onChangeText={text}
            />
            <B
              disabled={!raw}
              onPress={() =>
                run(async () => {
                  if (raw.length > 180000)
                    throw Error("CSV text exceeds 180 KB limit.");
                  const result = Papa.parse(
                    raw.replace(/^\uFEFF/, "").trim(),
                    {
                      header: true,
                      skipEmptyLines: true,
                      delimiter: ",",
                      transformHeader: (h) => h.trim(),
                    },
                  );
                  if (
                    result.errors.length ||
                    result.meta.fields.join(",") !== template.split("\n")[0] ||
                    !result.data.length ||
                    result.data.length > 100
                  )
                    throw Error("Check header and row count.");
                  const rows = result.data.map((r, i) => {
                    const price = num(r.price),
                      weight = num(r.weight),
                      options = String(r.options || "")
                        .split("|")
                        .map((o) => o.trim())
                        .filter(Boolean),
                      quantity = String(r.quantity || "")
                        .split("|")
                        .map(num);
                    if (
                      !["fabric", "garment"].includes(r.type) ||
                      !Number.isInteger(price) ||
                      price <= 0 ||
                      !Number.isInteger(weight) ||
                      weight < 0 ||
                      !options.length ||
                      quantity.length !==
                        (r.type === "fabric" ? 1 : options.length) ||
                      quantity.some((q) => q == null || q < 0)
                    )
                      throw Error(
                        `Check row ${i + 2}: type, price, weight, options and quantities.`,
                      );
                    return {
                      id: r.id,
                      name: r.name,
                      color: r.color,
                      type: r.type,
                      price,
                      weight,
                      options,
                      quantity,
                    };
                  });
                  confirm("Import " + rows.length + " hidden drafts?", () =>
                    send("import", { rows }),
                  );
                })
              }
            >
              Review import
            </B>
          </>
        );
      case "Staff":
        return (
          <>
            <T>
              Stock staff can edit quantities. Dispatch staff can fulfil orders.
            </T>
            {field("username", "New staff username")}
            {field("password", "Temporary password · 12+ characters", secret)}
            <View style={s.row}>
              {["stock", "dispatch"].map((role) => (
                <B
                  key={role}
                  alt={v.role !== role}
                  onPress={() => edit({ ...v, role })}
                >
                  {role}
                </B>
              ))}
            </View>
            <B
              disabled={busy}
              onPress={() =>
                confirm("Create " + v.role + " account?", () =>
                  run(async () => {
                    const res = await api("manage", { ...v, action: "staff" });
                    if (res.setup) setTotp(res.setup);
                    edit({ role: v.role });
                    dirty.current = false;
                    await load();
                    note(
                      res.setup
                        ? "Staff created — copy authenticator key below"
                        : "Saved",
                    );
                  }),
                )
              }
            >
              Create staff
            </B>
            {!!totp && (
              <View style={s.card}>
                <T style={s.heading}>Staff authenticator setup key</T>
                <T selectable>{totp}</T>
                <T style={s.small}>
                  Save this key in the staff member's authenticator app now—it
                  will not be shown again.
                </T>
                <B alt onPress={() => setTotp("")}>
                  Done
                </B>
              </View>
            )}
            {m.staff.map((x) => (
              <View key={x.id} style={s.card}>
                <T>
                  {x.username} · {x.role}
                </T>
                <B
                  danger
                  onPress={() =>
                    confirm("Revoke " + x.username + " access?", () =>
                      send("revoke", { id: x.id }),
                    )
                  }
                >
                  Revoke access
                </B>
              </View>
            ))}
          </>
        );
      case "Store rules":
        return (
          <>
            {[
              ["threshold", "Low stock threshold"],
              ["limit", "COD limit (₹) · 0 disables"],
              ["days", "Return window in days"],
              ["tax", "Tax (%)"],
            ].map(([key, l]) => field(key, l, numeric))}
            {field("pins", "COD PIN codes, comma separated")}
            {field("gstin", "GSTIN")}
            {field("seller", "Seller details")}
            <B
              onPress={() =>
                confirm("Update store rules?", () =>
                  send("policy", {
                    ...v,
                    threshold: num(v.threshold),
                    limit: num(v.limit),
                    days: num(v.days),
                    tax: num(v.tax),
                    pins: v.pins
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  }),
                )
              }
            >
              Save rules
            </B>
          </>
        );
      case "Security":
        return (
          <>
            <T>Authenticator · {d.security.mfa ? "Enabled" : "Off"}</T>
            {field("password", "Current password", secret)}
            {field("newPassword", "New password", secret)}
            {field("again", "Repeat new password", secret)}
            {d.security.mfa && field("code", "Authenticator code")}
            <B
              disabled={!v.newPassword || v.newPassword !== v.again}
              onPress={() =>
                confirm("Change password and invalidate other sessions?", () =>
                  run(async () => {
                    await api("password", v);
                    await forget();
                    edit({});
                    dirty.current = false;
                    note("Password updated");
                  }),
                )
              }
            >
              Change password
            </B>
            <T style={s.heading}>Recent activity</T>
            {d.security.events.map((x, i) => (
              <View style={s.card} key={i}>
                <T>{x.event}</T>
                <T style={s.small}>
                  {new Date(x.at).toLocaleString()} · {x.reference}
                </T>
              </View>
            ))}
          </>
        );
      case "Notifications":
        return (
          <>
            <T>
              Push queue · {m.jobs.queued} pending · {m.jobs.retrying} retrying
            </T>
            <T>Abandoned bags · {m.abandoned}</T>
            {m.cartMailStats.map((x) => (
              <T key={x.state}>
                {x.state} · {x.n}
              </T>
            ))}
            <T>Email backlog · {m.metrics.mail}</T>
            {d.orders
              .filter((o) => o.mailPending)
              .map((o) => (
                <B
                  alt
                  key={o.id}
                  onPress={() =>
                    confirm("Retry queued emails?", () =>
                      save("retry-mail", { id: o.id }, k),
                    )
                  }
                >
                  {"Retry email · " + o.id.slice(0, 8)}
                </B>
              ))}
            <T>WhatsApp queue · {m.waPending}</T>
            {m.waReview.map((x) => (
              <B
                alt
                key={x.oid + x.state}
                onPress={() =>
                  confirm("Mark message resolved?", () =>
                    send("resolveMessage", { id: x.oid, state: x.state }),
                  )
                }
              >
                {x.oid.slice(0, 8) + " · " + x.state}
              </B>
            ))}
          </>
        );
      case "System health":
        return (
          <>
            <View style={s.card}>
              <T>Uptime · {m.metrics.minutes} minutes</T>
              <T>
                Requests · {m.metrics.requests} · Errors · {m.metrics.failures}
              </T>
              <T>
                Backup ·{" "}
                {m.metrics.backupError
                  ? "Check server logs"
                  : m.backup || "No backup recorded"}
              </T>
              <T>Products ready · {m.readiness.ready}</T>
            </View>
            {[false, true].map((visible) => (
              <B
                key={String(visible)}
                alt
                onPress={() =>
                  confirm("Change visibility for all samples?", () =>
                    save("sample-visibility", { visible }, k),
                  )
                }
              >
                {visible ? "Show samples" : "Hide samples"}
              </B>
            ))}
            {m.readiness.issues.map((x) => (
              <T key={x.id}>
                {x.id} · {x.reasons.join(", ")}
              </T>
            ))}
          </>
        );
    }
  }
  return (
    <>
      <T style={s.title}>{k}</T>
      {page()}
    </>
  );
}
