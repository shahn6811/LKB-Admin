import React, { useState, useRef, useEffect } from "react";
import {
  Privacy,
  QuickLogin,
  Device,
  device,
  forget,
  remember,
  useAlerts,
  suspendLock,
  isLockSuspended,
} from "./Device";
import { Tools, Staff, Note, menu, Scan } from "./Tools";
import {
  View,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  BackHandler,
  AppState,
  ActivityIndicator,
  Linking,
  Share,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";

import {
  T,
  B,
  Banner,
  Badge,
  EmptyState,
  statusTone,
  s,
  Icon,
  green,
  paper,
  line,
  lineSoft,
  clay,
  gold,
  goldActive,
  heroRule,
  heroTile,
  heroBorder,
  backdrop,
} from "./ui";
import { api } from "./store";
class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    console.error("App render error", error?.message);
  }
  render() {
    if (this.state.error)
      return (
        <View style={s.center}>
          <T style={s.heading}>Something went wrong</T>
          <T style={s.small}>
            {this.state.error?.message || "Unexpected display error."}
          </T>
          <B onPress={() => this.setState({ error: null })}>Try again</B>
        </View>
      );
    return this.props.children;
  }
}
export default function App() {
  const [fonts, err] = useFonts({
    Display: require("@expo-google-fonts/cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf"),
    Sans: require("@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf"),
    Bold: require("@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf"),
  });
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {fonts || err ? (
        <ErrorBoundary>
          <Privacy>
            <Store />
          </Privacy>
        </ErrorBoundary>
      ) : (
        <ActivityIndicator />
      )}
    </SafeAreaProvider>
  );
}

import {
  ScrollView,
  FlatList,
  RefreshControl,
  Image,
  Switch,
  Modal,
  TextInput,
} from "react-native";
import { Field } from "./ui";
import { money, base } from "./store";
import { Editor, Settings, Promotion } from "./Forms";
const tabs = ["Today", "Products", "Orders", "Inbox", "Store"];
const icons = ["Home", "Shop", "Bag", "Bell", "Account"];
const pending = [
  "paid",
  "test-paid",
  "cod-due",
  "packed",
  "cod-review",
  "refund-review",
  "refund-failed",
];
const labels = {
  pending: "Awaiting payment",
  failed: "Payment failed",
  expired: "Expired",
  submitting: "Booking shipment",
  paid: "New order",
  "test-paid": "New order",
  refunding: "Refunding",
  refunded: "Refunded",
  "test-refunded": "Refunded",
  "refund-review": "Refund review",
  "refund-failed": "Refund failed",
  "cod-due": "COD confirmed",
  "cod-review": "Check COD",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const date = (v) =>
  new Date(v).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
function Login({ session, run, load, busy, team }) {
  const [saveLogin, setSave] = useState(false);
  const [password, set] = useState(""),
    [code, pin] = useState("");
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        s.section,
        { flexGrow: 1, justifyContent: "center" },
      ]}
    >
      <View style={hero}>
        <T style={tag}>Linen Khadi / Bhandar</T>
        <T style={[s.title, white]}>Store management</T>
        <T style={white}>
          Your catalogue, orders and customer care in one place.
        </T>
      </View>
      {session?.setup ? (
        <T>Finish owner setup on the web dashboard first.</T>
      ) : session ? (
        <View style={s.card}>
          <T style={s.heading}>Owner sign in</T>
          <Field
            title="Admin password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            value={password}
            onChangeText={set}
          />
          {session.mfa && (
            <Field
              title="Authenticator code"
              keyboardType="number-pad"
              maxLength={6}
              value={code}
              onChangeText={pin}
            />
          )}
          <QuickLogin
            run={run}
            save={saveLogin}
            setSave={setSave}
            login={async (x) => {
              await api("login", { ...x, code, setup: false });
              await load();
            }}
          />
          <B
            disabled={!password || busy}
            onPress={() =>
              run(async () => {
                await api("login", { password, code, setup: false });
                set("");
                await load();
                if (saveLogin) await remember({ password });
              })
            }
          >
            Sign in
          </B>
          <B alt onPress={team}>
            Staff sign in
          </B>
        </View>
      ) : (
        <View style={s.card}>
          <T style={s.heading}>Connect to store</T>
          <T style={s.small}>
            {busy
              ? "Waking up store server, this can take a moment..."
              : "Could not reach the store yet. Tap below to retry."}
          </T>
          <B disabled={busy} onPress={() => run(load)}>
            {busy ? "Connecting..." : "Connect to store"}
          </B>
        </View>
      )}
      <T style={[s.small, { textAlign: "center" }]}>
        Linen Khadi Bhandar · Store administration
      </T>
    </ScrollView>
  );
}
const hero = {
    backgroundColor: green,
    borderRadius: 22,
    padding: 22,
    gap: 12,
    borderWidth: 1,
    borderColor: heroBorder,
    ...s.heroShadow,
  },
  white = { color: paper },
  tag = [s.label, { color: gold }];
function Store() {
  const [staff, team] = useState(false);
  const [d, data] = useState(null),
    [session, auth] = useState(null),
    [busy, wait] = useState(false),
    [screen, page] = useState("Today"),
    [selection, select] = useState(null),
    [query, search] = useState(""),
    [mode, filter] = useState("All"),
    [dialog, ask] = useState(null),
    [limit, more] = useState(24),
    [msg, setMsg] = useState(""),
    [msgKind, setMsgKind] = useState("error");
  const note = (text, kind) => {
    setMsg(text || "");
    if (!text) return;
    setMsgKind(
      kind ||
        (/^(Saved|Product saved|Order updated|Settings saved|Slider saved|Offer saved|Password updated|Refund requested|Shipment booked|Staff created)/i.test(
          text,
        )
          ? "ok"
          : "error"),
    );
  };
  const lock = useRef(false),
    dirty = useRef(false),
    width = Math.min(620, useWindowDimensions().width);
  function nav(k, id = null, f = "All") {
    dirty.current = false;
    search("");
    filter(f);
    more(24);
    select(id);
    page(k);
    note("");
  }
  function confirm(title, fn) {
    ask({ title, fn });
  }
  function go(...args) {
    if (busy) return;
    if (dirty.current) confirm("Discard unsaved edits?", () => nav(...args));
    else nav(...args);
  }
  function clear() {
    data(null);
    auth(null);
    ask(null);
    nav("Today");
  }
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    note("");
    try {
      await fn();
    } catch (e) {
      if (e.expired) clear();
      note(e.message);
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  async function load() {
    const a = await api("session");
    if (!a.signed) {
      clear();
      auth(a);
      return;
    }
    const r = await api("data");
    if (!["demo", "test", "live"].includes(r.settings.mode)) {
      clear();
      throw Error("Unexpected store mode: " + r.settings.mode);
    }
    auth(a);
    data(r);
  }
  const refresh = () => run(load);
  useEffect(() => {
    refresh();
  }, []);
  const stateRef = useRef({});
  stateRef.current = { d, screen, parent, go, run, load };
  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      const cur = stateRef.current;
      if (!cur.d || cur.screen === "Today") return false;
      cur.go(cur.parent);
      return true;
    });
    const a = AppState.addEventListener("change", (v) => {
      const cur = stateRef.current;
      if (v === "active" && !lock.current && !isLockSuspended())
        cur.run(async () => {
          if (!dirty.current) return cur.load();
          if (!(await api("session")).signed) clear();
        });
    });
    return () => {
      h.remove();
      a.remove();
    };
  }, []);
  function save(path, body, target, text = "Saved") {
    return run(async () => {
      await api(path, body);
      nav(target);
      await load();
      note(text, "ok");
    });
  }
  const parent =
    {
      Edit: "Products",
      Detail: "Orders",
      Settings: "Store",
      Featured: "Store",
      Coupons: "Store",
      Customers: "Store",
    }[screen] || (menu.includes(screen) ? "Store" : "Today");
  const {
    products = [],
    orders = [],
    management: m = {},
    settings: c = {},
  } = d || {};
  const low = (p) =>
    p.active &&
    (p.fabric
      ? p.stock.roll < Math.min(...p.options.map(Number)) ||
        p.stock.roll <= (m.policy?.threshold ?? 3)
      : p.options.some((k) => p.stock[k] <= (m.policy?.threshold ?? 3)));
  const queue = orders.filter((o) => pending.includes(o.status)),
    issues = (m.cases || []).filter((x) =>
      ["approved", "open"].includes(x.state),
    ),
    reviews = m.reviews || [],
    alerts =
      issues.length +
      reviews.filter((r) => !["approved", "hidden"].includes(r.status)).length;
  const today = orders.filter(
    (o) =>
      date(o.date) === date(Date.now()) &&
      ![
        "cancelled",
        "refunding",
        "refunded",
        "test-refunded",
        "refund-review",
        "refund-failed",
        "pending",
        "failed",
        "expired",
      ].includes(o.status),
  );
  const live = c.mode === "live",
    modeLabel = live ? "Live" : c.mode === "test" ? "Test store" : "Private demo";
  const match = (...a) =>
    a.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const items = products.filter(
    (p) =>
      match(p.name, p.color, p.id) &&
      (mode === "All" ||
        (mode === "Low stock"
          ? low(p)
          : mode === "Hidden"
            ? !p.active
            : mode === "Fabric"
              ? p.fabric
              : !p.fabric)),
  );
  const list = orders.filter(
    (o) =>
      match(o.id, o.name, o.phone, o.status) &&
      (mode === "All" ||
        (mode === "To do"
          ? pending.includes(o.status)
          : o.status === mode.toLowerCase())),
  );
  const order = orders.find((o) => o.id === selection);
  const ctx = { d, save, go, busy, run, confirm, dirty, note, load };
  useAlerts((event) => {
    if (!dirty.current) {
      nav(
        event === "low" ? "Products" : "Orders",
        null,
        event === "low" ? "Low stock" : "All",
      );
      refresh();
    }
  });
  function controls(opts, hint) {
    return (
      <>
        <Field placeholder={hint} value={query} onChangeText={search} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 7 }}
        >
          {opts.map((k) => (
            <B
              key={k}
              style={s.chip}
              selected={mode === k}
              alt={mode !== k}
              onPress={() => filter(k)}
            >
              {k}
            </B>
          ))}
        </ScrollView>
      </>
    );
  }
  function row(o) {
    return (
      <Pressable
        key={o.id}
        accessibilityRole="button"
        accessibilityLabel={"Order " + o.id}
        onPress={() => go("Detail", o.id)}
        style={({ pressed }) => [
          s.card,
          { gap: 8, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <View style={s.between}>
          <T style={[s.price, { flex: 1 }]} numberOfLines={1}>
            {o.name}
          </T>
          <T style={[s.price, { fontVariant: ["tabular-nums"] }]}>
            {money(o.total)}
          </T>
        </View>
        <View style={s.between}>
          <T style={s.small}>
            #{o.id.slice(0, 7)} · {date(o.date)}
            {o.pickup ? " · Pickup" : ""}
          </T>
          <Badge tone={statusTone(o.status)}>
            {o.pickup && o.status === "shipped"
              ? "Ready for pickup"
              : o.pickup && o.status === "delivered"
                ? "Picked up"
                : labels[o.status] || o.status}
          </Badge>
        </View>
      </Pressable>
    );
  }
  function moreRows(n) {
    return n === 0 ? (
      <EmptyState
        icon="Package"
        title="Nothing here yet"
        body="Try clearing your search or choosing another filter."
      />
    ) : n > limit ? (
      <B alt onPress={() => more(limit + 24)}>
        Show more
      </B>
    ) : null;
  }
  const isForm = ["Edit", "Settings", "Featured", "Coupons", "Detail"].includes(
    screen,
  );
  function content() {
    if (menu.includes(screen)) return <Tools {...ctx} screen={screen} />;
    switch (screen) {
      case "Today":
        return (
          <>
            <View style={hero}>
              <View style={s.between}>
                <T style={tag}>Today · IST</T>
                <T style={[s.small, white]}>{date(Date.now())}</T>
              </View>
              <T
                style={[
                  s.title,
                  white,
                  {
                    fontSize: 42,
                    lineHeight: 48,
                    fontVariant: ["tabular-nums"],
                  },
                ]}
              >
                {money(today.reduce((a, o) => a + o.total, 0))}
              </T>
              <T style={white}>
                {c.mode === "demo" ? "Demo order value" : "Order value"} ·{" "}
                {today.length} {today.length === 1 ? "order" : "orders"}
              </T>
              <View style={{ height: 1, backgroundColor: heroRule }} />
              <View style={[s.row, { alignItems: "stretch", gap: 9 }]}>
                {[
                  [queue.length, "To pack or ship", "Orders", "To do"],
                  [
                    products.filter(low).length,
                    "Low stock",
                    "Products",
                    "Low stock",
                  ],
                  [alerts, "Inbox", "Inbox", "All"],
                ].map(([n, l, k, f]) => (
                  <Pressable
                    key={l}
                    accessibilityRole="button"
                    accessibilityLabel={`${n} ${l}`}
                    onPress={() => go(k, null, f)}
                    style={({ pressed }) => ({
                      flex: 1,
                      gap: 3,
                      paddingVertical: 11,
                      paddingHorizontal: 10,
                      borderRadius: 14,
                      backgroundColor: heroTile,
                      opacity: pressed ? 0.78 : 1,
                    })}
                  >
                    <T
                      style={[
                        s.heading,
                        white,
                        { fontVariant: ["tabular-nums"] },
                      ]}
                    >
                      {n}
                    </T>
                    <T style={[s.small, white, { fontSize: 12, lineHeight: 16 }]}>
                      {l}
                    </T>
                  </Pressable>
                ))}
              </View>
            </View>
            {c.paused && <Badge tone="danger">Checkout is paused</Badge>}
            <View style={s.row}>
              <B style={{ flex: 1 }} onPress={() => go("Edit")}>
                ＋ Product
              </B>
              <B style={{ flex: 1 }} alt onPress={() => go("Orders")}>
                All orders
              </B>
            </View>
            <B alt onPress={() => go("Counter sale")}>
              Counter sale · walk-in stock
            </B>
            <View style={s.between}>
              <T style={s.heading}>Recent orders</T>
              <Badge tone="neutral">
                {products.length}{" "}
                {products.length === 1 ? "product" : "products"}
              </Badge>
            </View>
            {orders.slice(0, 5).map(row)}
            {!orders.length && (
              <EmptyState
                icon="Bag"
                title="No orders yet"
                body="New orders placed in the store will appear here right away."
              />
            )}
          </>
        );
      case "Products":
        return (
          <>
            <Scan
              found={(x) => {
                filter("All");
                search(x);
              }}
            />
            <View style={s.between}>
              <T style={s.heading}>{items.length} products</T>
              <B onPress={() => go("Edit")}>Add product</B>
            </View>
            {controls(
              ["All", "Low stock", "Fabric", "Ready-made", "Hidden"],
              "Search name, colour or SKU",
            )}
            {items.slice(0, limit).map((p) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Edit " + p.id}
                key={p.id}
                style={[s.card, s.row, { padding: 10 }]}
                onPress={() => go("Edit", p)}
              >
                {p.image && (
                  <Image
                    source={{ uri: base + p.image }}
                    style={[s.img, { width: 72, height: 94 }]}
                  />
                )}
                <View style={{ flex: 1, gap: 5 }}>
                  <View style={[s.row, { gap: 6, flexWrap: "wrap" }]}>
                    <T style={s.small}>{p.id}</T>
                    <Badge tone={p.active ? "ok" : "neutral"}>
                      {p.active ? "Listed" : "Hidden"}
                    </Badge>
                    {low(p) && <Badge tone="danger">Low stock</Badge>}
                  </View>
                  <T style={s.price} numberOfLines={2}>
                    {p.name}
                  </T>
                  <T>
                    {money(p.price)} ·{" "}
                    {p.fabric
                      ? p.stock.roll + " m"
                      : p.options.reduce((a, k) => a + p.stock[k], 0) + " pcs"}
                  </T>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Share " + p.id}
                  hitSlop={8}
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    Share.share({
                      message:
                        p.name +
                        " (" +
                        p.id +
                        ") — " +
                        money(p.price) +
                        (p.fabric ? " / m" : "") +
                        "\nIn stock: " +
                        (p.fabric
                          ? p.stock.roll + " m"
                          : p.options.reduce((a, k) => a + p.stock[k], 0) +
                            " pcs") +
                        (c.brand ? "\n" + c.brand : "") +
                        (c.location ? " · " + c.location : ""),
                    }).catch(() => {});
                  }}
                  style={{ paddingHorizontal: 8, paddingVertical: 10 }}
                >
                  <T style={[s.link, { fontSize: 13 }]}>Share</T>
                </Pressable>
                <Icon name="Next" size={18} />
              </Pressable>
            ))}
            {moreRows(items.length)}
          </>
        );
      case "Orders":
        return (
          <>
            <T style={s.title}>Orders</T>
            {controls(
              ["All", "To do", "Packed", "Shipped", "Delivered", "Cancelled"],
              "Search order, name or phone",
            )}
            {list.slice(0, limit).map(row)}
            {moreRows(list.length)}
          </>
        );
      case "Detail":
        return order ? <Order {...ctx} o={order} /> : <T>Order unavailable</T>;
      case "Edit":
        return <Editor {...ctx} p={selection} />;
      case "Settings":
      case "Featured":
        return <Settings {...ctx} featured={screen === "Featured"} />;
      case "Coupons":
        return <Promotion {...ctx} />;
      case "Inbox":
        return (
          <>
            <T style={s.title}>Customer care</T>
            <T style={s.heading}>Requests · {issues.length}</T>
            {issues.map((x) => (
              <Request key={x.id} {...ctx} x={x} />
            ))}
            {!issues.length && (
              <EmptyState
                icon="Check"
                title="All caught up"
                body="No open customer requests."
              />
            )}
            <T style={s.heading}>Reviews · {reviews.length}</T>
            {reviews.slice(0, limit).map((r) => (
              <View key={r.member + r.sku} style={s.card}>
                <T style={s.label}>
                  {r.sku} · {r.status}
                </T>
                <T>
                  {"★".repeat(r.stars)} {r.body}
                </T>
                {!!r.photo && (
                  <Image
                    source={{
                      uri:
                        base +
                        r.photo.replace("/photos/", "/api/admin/review/"),
                    }}
                    style={[s.img, { height: 170 }]}
                  />
                )}
                <View style={s.row}>
                  {["approved", "hidden"].map((k) => (
                    <B
                      key={k}
                      disabled={k === r.status}
                      alt={k === "hidden"}
                      onPress={() =>
                        confirm("Set review to " + k + "?", () =>
                          save(
                            "manage",
                            {
                              action: "moderate",
                              status: k,
                              member: r.member,
                              id: r.sku,
                              at: r.at,
                            },
                            "Inbox",
                          ),
                        )
                      }
                    >
                      {k === "approved" ? "Publish" : "Hide"}
                    </B>
                  ))}
                </View>
              </View>
            ))}
            {moreRows(reviews.length)}
          </>
        );
      case "Customers":
        return (
          <>
            <T style={s.title}>Customers</T>
            <Field
              placeholder="Find customer"
              value={query}
              onChangeText={search}
            />
            {m.customers
              .filter((x) => match(x.username, x.email))
              .map((x) => (
                <View key={x.id} style={s.card}>
                  <T style={s.price}>{x.username}</T>
                  <T selectable>{x.email || "No verified email"}</T>
                  <Note x={x} save={save} />
                </View>
              ))}
          </>
        );
      case "Store":
        return (
          <>
            <T style={s.title}>Store</T>
            <View style={hero}>
              <T style={tag}>{modeLabel} · Owner</T>
              <T style={[s.heading, white]}>{c.brand}</T>
              <T style={white}>
                {products.filter((p) => p.active).length} listed ·{" "}
                {m.customers.length} customers
              </T>
            </View>
            {[
              [
                "Shop",
                [
                  ["Settings", "Shop details & checkout"],
                  ["Featured", "Featured products"],
                  ["Coupons", "Coupons"],
                  ["Customers", "Customer directory"],
                ],
              ],
              [
                "Inventory & team",
                [
                  ["Counter sale", "Counter sale (walk-in)"],
                  ["Reports", "Reports"],
                  ["Bulk inventory", "Bulk inventory"],
                  ["Purchases", "Purchases"],
                  ["Stock history", "Stock history"],
                  ["Import CSV", "Import CSV"],
                  ["Staff", "Staff"],
                ],
              ],
              [
                "System",
                [
                  ["Store rules", "Store rules"],
                  ["System health", "System health"],
                  ["Security", "Security"],
                  ["Notifications", "Notifications"],
                ],
              ],
            ].map(([group, rows]) => (
              <View key={group} style={{ gap: 8 }}>
                <T style={[s.label, { paddingLeft: 4 }]}>{group}</T>
                <View style={[s.card, { padding: 0, gap: 0, overflow: "hidden" }]}>
                  {rows.map(([k, l], idx) => (
                    <Pressable
                      key={k}
                      accessibilityRole="button"
                      accessibilityLabel={l}
                      onPress={() => go(k)}
                      style={({ pressed }) => [
                        s.between,
                        {
                          paddingHorizontal: 16,
                          paddingVertical: 15,
                          minHeight: 54,
                          borderTopWidth: idx ? 1 : 0,
                          borderColor: lineSoft,
                          backgroundColor: pressed ? "#f5f2e9" : "transparent",
                        },
                      ]}
                    >
                      <T style={s.price}>{l}</T>
                      <Icon name="Next" size={18} color={clay} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
            <B
              danger
              onPress={() =>
                run(async () => {
                  await api("logout", { device: await device() });
                  await forget();
                  clear();
                  await load();
                })
              }
            >
              Sign out
            </B>
            <Device run={run} />
          </>
        );
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, width, alignSelf: "center" }}
      >
        <View
          style={[
            s.between,
            { padding: 15, borderBottomWidth: 1, borderColor: line },
          ]}
        >
          {d && !tabs.includes(screen) && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              hitSlop={10}
              onPress={() => go(parent)}
            >
              <Icon name="Back" />
            </Pressable>
          )}
          <View>
            <T style={s.heading}>Linen Khadi</T>
            <T style={s.label}>Admin · {d ? modeLabel : "Store"}</T>
          </View>
          {busy ? (
            <ActivityIndicator />
          ) : d && !isForm ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh"
              hitSlop={10}
              onPress={refresh}
            >
              <T style={s.link}>Refresh ↻</T>
            </Pressable>
          ) : (
            <Icon name="Shop" />
          )}
        </View>
        <Banner text={msg} kind={msgKind} onDismiss={() => note("")} />
            {!d ? (
          staff ? (
            <Staff run={run} busy={busy} exit={() => team(false)} />
          ) : (
            <Login {...{ session, run, load, busy }} team={() => team(true)} />
          )
        ) : (
          <>
            {screen === "Products" ? (
              <FlatList
                key="Products"
                data={items.slice(0, limit)}
                keyExtractor={(p) => p.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={s.section}
                ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
                refreshControl={
                  <RefreshControl refreshing={busy} onRefresh={refresh} />
                }
                ListHeaderComponent={
                  <View style={{ gap: 14, marginBottom: 14 }}>
                    <Scan
                      found={(x) => {
                        filter("All");
                        search(x);
                      }}
                    />
                    <View style={s.between}>
                      <T style={s.heading}>{items.length} products</T>
                      <B onPress={() => go("Edit")}>Add product</B>
                    </View>
                    {controls(
                      ["All", "Low stock", "Fabric", "Ready-made", "Hidden"],
                      "Search name, colour or SKU",
                    )}
                  </View>
                }
                renderItem={({ item: p }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={"Edit " + p.id}
                    style={[s.card, s.row, { padding: 10 }]}
                    onPress={() => go("Edit", p)}
                  >
                    {p.image && (
                      <Image
                        source={{ uri: base + p.image }}
                        style={[s.img, { width: 72, height: 94 }]}
                      />
                    )}
                    <View style={{ flex: 1, gap: 5 }}>
                      <View style={[s.row, { gap: 6, flexWrap: "wrap" }]}>
                        <T style={s.small}>{p.id}</T>
                        <Badge tone={p.active ? "ok" : "neutral"}>
                          {p.active ? "Listed" : "Hidden"}
                        </Badge>
                        {low(p) && <Badge tone="danger">Low stock</Badge>}
                      </View>
                      <T style={s.price} numberOfLines={2}>
                        {p.name}
                      </T>
                      <T>
                        {money(p.price)} ·{" "}
                        {p.fabric
                          ? p.stock.roll + " m"
                          : p.options.reduce((a, k) => a + p.stock[k], 0) +
                            " pcs"}
                      </T>
                    </View>
                    <Icon name="Next" size={18} />
                  </Pressable>
                )}
                ListFooterComponent={
                  <View style={{ marginTop: 14 }}>
                    {moreRows(items.length)}
                  </View>
                }
              />
            ) : screen === "Orders" ? (
              <FlatList
                key="Orders"
                data={list.slice(0, limit)}
                keyExtractor={(o) => o.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={s.section}
                ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
                refreshControl={
                  <RefreshControl refreshing={busy} onRefresh={refresh} />
                }
                ListHeaderComponent={
                  <View style={{ gap: 14, marginBottom: 14 }}>
                    <T style={s.title}>Orders</T>
                    {controls(
                      [
                        "All",
                        "To do",
                        "Packed",
                        "Shipped",
                        "Delivered",
                        "Cancelled",
                      ],
                      "Search order, name or phone",
                    )}
                  </View>
                }
                renderItem={({ item: o }) => row(o)}
                ListFooterComponent={
                  <View style={{ marginTop: 14 }}>
                    {moreRows(list.length)}
                  </View>
                }
              />
            ) : (
              <ScrollView
                key={screen}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={s.section}
                refreshControl={
                  isForm ? undefined : (
                    <RefreshControl refreshing={busy} onRefresh={refresh} />
                  )
                }
              >
                {content()}
              </ScrollView>
            )}
            <View accessibilityRole="tablist" style={s.tabBar}>
              {tabs.map((k, i) => {
                const active =
                  k === screen || (!tabs.includes(screen) && parent === k);
                const color = active ? goldActive : paper;
                return (
                  <Pressable
                    key={k}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active, disabled: busy }}
                    accessibilityLabel={
                      k === "Inbox" && alerts ? `${k}, ${alerts} pending` : k
                    }
                    disabled={busy}
                    onPress={() => go(k)}
                    style={s.tab}
                  >
                    {active && <View style={s.tabDot} />}
                    <Icon name={icons[i]} color={color} />
                    {k === "Inbox" && alerts > 0 && (
                      <View style={s.tabBadge}>
                        <T
                          style={{
                            fontFamily: "Bold",
                            fontSize: 10,
                            lineHeight: 12,
                            color: green,
                          }}
                        >
                          {alerts > 9 ? "9+" : alerts}
                        </T>
                      </View>
                    )}
                    <T
                      style={{
                        fontFamily: active ? "Bold" : "Sans",
                        fontSize: 12,
                        color,
                      }}
                    >
                      {k}
                    </T>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
        <Modal
          animationType="fade"
          transparent
          visible={!!dialog}
          onRequestClose={() => ask(null)}
        >
          <View style={[s.center, { backgroundColor: backdrop }]}>
            <View style={[s.card, { width: "100%", maxWidth: 420 }]}>
              <T style={s.heading}>{dialog?.title}</T>
              <B
                onPress={() => {
                  ask(null);
                  dialog.fn();
                }}
              >
                Confirm
              </B>
              <B alt onPress={() => ask(null)}>
                Go back
              </B>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
function Order({ o, save, confirm, d, go, run }) {
  const [tracking, set] = useState(""),
    [packedItems, setPacked] = useState({}),
    [box, setBox] = useState({ length: "", breadth: "", height: "", weight: "" });
  const demo = d.settings?.mode === "demo",
    live = d.settings?.mode === "live",
    showChecklist = ["paid", "test-paid", "cod-due", "packed"].includes(o.status),
    stepIndex =
      o.status === "delivered"
        ? 3
        : o.status === "shipped"
          ? 2
          : o.status === "packed"
            ? 1
            : ["paid", "test-paid", "cod-due", "cod-review"].includes(o.status)
              ? 0
              : -1;
  const options = {
    paid: ["packed"],
    "test-paid": ["packed", "cancelled", "test-refunded"],
    "cod-review": ["cod-due", "cancelled"],
    "cod-due": ["packed", "cancelled"],
    packed: demo || o.cod ? ["shipped", "cancelled"] : ["shipped"],
    shipped: ["delivered"],
    delivered: demo ? ["test-refunded"] : [],
  };
  const waiting = d.management.cases.some(
    (x) => x.oid === o.id && ["open", "approved"].includes(x.state),
  );
  return (
    <>
      <T style={s.label}>
        #{o.id.slice(0, 8)} · {date(o.date)}
      </T>
      <T style={s.title}>
        {o.pickup && o.status === "shipped"
          ? "Ready for pickup"
          : o.pickup && o.status === "delivered"
            ? "Picked up"
            : labels[o.status] || o.status}
      </T>
      {o.pickup && <Badge tone="ok">Store pickup · Free</Badge>}
      {stepIndex >= 0 && (
        <View style={[s.row, { gap: 6 }]}>
          {(o.pickup
            ? ["Placed", "Packed", "Ready", "Picked up"]
            : ["Placed", "Packed", "Shipped", "Delivered"]
          ).map((lbl, idx) => (
            <View key={lbl} style={{ flex: 1, gap: 4 }}>
              <View
                style={{
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: idx <= stepIndex ? green : line,
                }}
              />
              <T
                style={{
                  fontSize: 11,
                  fontFamily: idx <= stepIndex ? "Bold" : "Sans",
                  color: idx <= stepIndex ? green : "#53685e",
                }}
              >
                {lbl}
              </T>
            </View>
          ))}
        </View>
      )}
      <View style={s.card}>
        <T style={s.price}>{o.name}</T>
        <T selectable>
          {[o.address, o.city, o.state, o.pin].filter(Boolean).join(", ")}
        </T>
        <T selectable>{o.phone}</T>
        {!!o.email && <T selectable>{o.email}</T>}
        {!!o.note && <T>Note · {o.note}</T>}
        {o.gift && <T>Gift · {o.message}</T>}
        {!!o.tracking && <T>{o.tracking}</T>}
        {!!o.phone && (
          <View style={s.row}>
            <B
              alt
              style={{ flex: 1, minHeight: 42 }}
              onPress={() => run(() => Linking.openURL("tel:" + o.phone))}
            >
              Call
            </B>
            <B
              alt
              style={{ flex: 1, minHeight: 42 }}
              onPress={() =>
                run(() =>
                  Linking.openURL(
                    "https://wa.me/91" +
                      String(o.phone).replace(/\D/g, "").slice(-10),
                  ),
                )
              }
            >
              WhatsApp
            </B>
          </View>
        )}
      </View>
      <View style={[s.card, { gap: 10 }]}>
        <T style={s.label}>
          {showChecklist
            ? `Pack checklist · ${Object.values(packedItems).filter(Boolean).length}/${o.lines.length}`
            : "Items"}
        </T>
        {o.lines.map((l, i) => {
          const checked = !!packedItems[i];
          return (
            <Pressable
              key={i}
              disabled={!showChecklist}
              accessibilityRole={showChecklist ? "checkbox" : "text"}
              accessibilityState={showChecklist ? { checked } : undefined}
              onPress={() =>
                setPacked({ ...packedItems, [i]: !packedItems[i] })
              }
              style={[
                s.between,
                { paddingVertical: 6, opacity: checked ? 0.55 : 1 },
              ]}
            >
              <View style={[s.row, { flex: 1 }]}>
                {showChecklist && (
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      borderWidth: 1.5,
                      borderColor: green,
                      backgroundColor: checked ? green : "transparent",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {checked && <Icon name="Check" size={14} color={paper} />}
                  </View>
                )}
                <T
                  style={{
                    flex: 1,
                    textDecorationLine: checked ? "line-through" : "none",
                  }}
                >
                  {l.name} · {l.option} × {l.qty}
                </T>
              </View>
              <T style={{ fontVariant: ["tabular-nums"] }}>
                {money(l.price * l.units)}
              </T>
            </Pressable>
          );
        })}
      </View>
      <T>
        {o.pickup ? "Store pickup · Free" : "Delivery " + money(o.shipping || 0)}{" "}
        · Discount {money(o.discount || 0)}
      </T>
      <T style={s.price}>
        Total {money(o.total)} ·{" "}
        {o.cod ? (o.pickup ? "Pay at counter" : "COD") : "Prepaid"}
      </T>
      <B
        alt
        onPress={() =>
          run(async () => {
            const escape = (v) =>
              String(v ?? "")
                .replaceAll("&", "&amp;")
                .replaceAll("<", "&lt;")
                .replaceAll(">", "&gt;")
                .replaceAll('"', "&quot;")
                .replaceAll("'", "&#39;");
            const html =
              '<html><head><meta charset="utf-8"></head><body style="padding:32px;font:18px sans-serif;color:#153f34"><h1>' +
              escape(o.brand) +
              "</h1><h2>" +
              (d.settings?.mode === "live" ? "Invoice" : "Practice invoice") +
              "</h2><p>" +
              [
                o.invoice?.seller,
                o.invoice?.gstin ? "GSTIN: " + o.invoice.gstin : "",
                "Order: " + o.id,
                "Date: " + date(o.date),
                "Status: " + (labels[o.status] || o.status),
                "Payment: " + (o.cod ? (o.pickup ? "Pay at counter" : "COD") : "Prepaid"),
                o.pickup ? "Fulfilment: Store pickup" : "",
                o.note ? "Note: " + o.note : "",
                o.name,
                [o.address, o.city, o.state, o.pin].filter(Boolean).join(", "),
                o.phone,
                o.email,
              ]
                .filter(Boolean)
                .map(escape)
                .join("<br>") +
              "</p><hr>" +
              o.lines
                .map(
                  (l) =>
                    "<p>" +
                    escape(l.name) +
                    " · " +
                    escape(l.option) +
                    " × " +
                    l.qty +
                    " · " +
                    money(l.units * l.price) +
                    "</p>",
                )
                .join("") +
              "<hr>Delivery " +
              money(o.shipping || 0) +
              " · Discount " +
              money(o.discount || 0) +
              (o.invoice?.tax ? " · Tax " + escape(o.invoice.tax) + "%" : "") +
              "<h2>Total " +
              money(o.total) +
              "</h2></body></html>";
            if (Platform.OS === "web") {
              const w = window.open("", "_blank");
              if (!w) throw Error("Allow the print window.");
              w.document.write(html);
              w.document.close();
              w.print();
            } else {
              suspendLock(30000);
              await require("expo-print").printAsync({ html });
            }
          })
        }
      >
        {d.settings?.mode === "live" ? "Print invoice" : "Print practice invoice"}
      </B>
      {waiting ? (
        <B onPress={() => go("Inbox")}>Resolve customer request</B>
      ) : (
        <>
          {o.status === "packed" && !o.pickup && (
            <>
              <Field
                title="Courier and tracking"
                value={tracking}
                onChangeText={set}
              />
              {live && !o.shipment && (
                <View style={s.card}>
                  <T style={s.heading}>Book Shiprocket shipment</T>
                  {[
                    ["length", "Length (cm)"],
                    ["breadth", "Breadth (cm)"],
                    ["height", "Height (cm)"],
                    ["weight", "Weight (kg)"],
                  ].map(([k, label]) => (
                    <Field
                      key={k}
                      title={label}
                      keyboardType="decimal-pad"
                      value={box[k]}
                      onChangeText={(x) => setBox({ ...box, [k]: x })}
                    />
                  ))}
                  <B
                    alt
                    disabled={Object.values(box).some(
                      (v) => !v.trim() || !Number.isFinite(Number(v)),
                    )}
                    onPress={() =>
                      confirm("Book Shiprocket courier pickup?", () =>
                        save(
                          "operations",
                          {
                            id: o.id,
                            task: "shipment",
                            box: Object.fromEntries(
                              Object.entries(box).map(([k, v]) => [
                                k,
                                Number(v),
                              ]),
                            ),
                          },
                          "Orders",
                          "Shipment booked",
                        ),
                      )
                    }
                  >
                    Book shipment
                  </B>
                </View>
              )}
            </>
          )}
          {o.status === "packed" && o.pickup && (
            <Field
              title="Pickup note (optional)"
              placeholder="Ready at counter"
              value={tracking}
              onChangeText={set}
            />
          )}
          {(options[o.status] || []).map((next, i) => {
            const nextLabel = o.pickup
              ? next === "shipped"
                ? "ready for pickup"
                : next === "delivered"
                  ? "picked up"
                  : labels[next].toLowerCase()
              : labels[next].toLowerCase();
            return (
              <B
                key={next}
                alt={!!i}
                disabled={next === "shipped" && !o.pickup && !tracking.trim()}
                onPress={() =>
                  confirm(
                    "Mark #" + o.id.slice(0, 8) + " as " + nextLabel + "?",
                    () =>
                      save(
                        "order",
                        {
                          id: o.id,
                          status: o.status,
                          next,
                          tracking:
                            o.pickup && next === "shipped"
                              ? tracking.trim() || "Ready for store pickup"
                              : tracking,
                        },
                        "Orders",
                        "Order updated",
                      ),
                  )
                }
              >
                {"Mark " + nextLabel}
              </B>
            );
          })}
          {!demo &&
            !o.cod &&
            [
              "paid",
              "packed",
              "shipped",
              "delivered",
              "refund-review",
            ].includes(o.status) && (
              <B
                alt
                onPress={() =>
                  confirm(
                    "Issue full Razorpay refund of " +
                      money(o.total) +
                      " for #" +
                      o.id.slice(0, 8) +
                      "?",
                    () =>
                      save(
                        "operations",
                        { id: o.id, task: "refund" },
                        "Orders",
                        "Refund requested",
                      ),
                  )
                }
              >
                Issue Razorpay refund
              </B>
            )}
        </>
      )}
    </>
  );
}
function Request({ x, save, confirm, go, d }) {
  const [note, set] = useState("");
  const target = d.orders.find((o) => o.id === x.oid);
  const needsRefund =
    d.settings?.mode !== "demo" &&
    x.kind !== "exchange" &&
    target &&
    !target.cod &&
    target.status !== "refunded";
  return (
    <View style={s.card}>
      <T style={s.label}>
        {x.kind} · {x.state}
      </T>
      <T>{x.reason}</T>
      {x.jobs.map((j) => (
        <T key={j.kind}>
          {j.kind} · {j.state} · {j.ref}
        </T>
      ))}
      <B alt onPress={() => go("Detail", x.oid)}>
        {"Order #" + x.oid.slice(0, 8)}
      </B>
      {needsRefund && (
        <T style={s.small}>
          Prepaid order: open the order above and issue the Razorpay refund
          before marking this request completed.
        </T>
      )}
      <Field title="Customer note" value={note} onChangeText={set} />
      {x.kind === "return" &&
        x.state === "approved" &&
        d.orders.find((o) => o.id === x.oid)?.cod &&
        !x.jobs.some((j) => j.kind === "refund") && (
          <B
            onPress={() =>
              confirm(
                d.settings?.mode === "live"
                  ? "Confirm inspection and issue COD refund?"
                  : "Confirm inspection and simulate COD refund?",
                () =>
                  save(
                    "manage",
                    { action: "codRefund", id: x.id, note, inspected: true },
                    "Inbox",
                  ),
              )
            }
          >
            {d.settings?.mode === "live"
              ? "Issue COD refund"
              : "Simulate COD refund"}
          </B>
        )}
      {[x.state === "open" ? "approved" : "completed", "declined"].map(
        (next, i) => (
          <B
            key={next}
            alt={!!i}
            onPress={() =>
              confirm("Mark request " + next + "?", () =>
                save(
                  "manage",
                  { action: "case", id: x.id, next, note },
                  "Inbox",
                ),
              )
            }
          >
            {"Mark " + next}
          </B>
        ),
      )}
    </View>
  );
}