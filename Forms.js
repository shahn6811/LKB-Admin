import React, { useState } from "react";
import { View, Image, Switch, Platform } from "react-native";
import * as Picker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { T, B, s, Field } from "./ui";
import { base } from "./store";
import { suspendLock } from "./Device";
const split = (v) =>
  v
    .split(",")
    .map((x) => x.trim().toUpperCase())
    .filter(Boolean);
function Toggle({ label, value, set }) {
  return (
    <View style={s.between}>
      <T style={{ flex: 1 }}>{label}</T>
      <Switch accessibilityLabel={label} value={!!value} onValueChange={set} />
    </View>
  );
}
function entry(label, v, fn, num = false, opts = {}) {
  return (
    <Field
      key={label}
      title={label}
      value={String(v ?? "")}
      keyboardType={num ? "decimal-pad" : "default"}
      onChangeText={fn}
      {...opts}
    />
  );
}
function number(v) {
  if (v == null || !String(v).trim() || !Number.isFinite(+v)) return null;
  return +v;
}
async function pickPhoto() {
  suspendLock(60000);
  const r = await Picker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
  });
  if (r.canceled) return null;
  const { uri, width, height } = r.assets[0];
  const out = await manipulateAsync(
    uri,
    Math.max(width, height) > 1400
      ? [{ resize: width > height ? { width: 1400 } : { height: 1400 } }]
      : [],
    { compress: 0.84, format: SaveFormat.JPEG, base64: true },
  );
  if (!out.base64 || out.base64.length > 4000000)
    throw Error("Choose a smaller photo.");
  return out.base64;
}
export function Editor({ p, save, busy, run, dirty, note }) {
  const [v, set] = useState(() => ({
      ...{
        fabric: true,
        color: "",
        weight: 0,
        active: false,
        stock: { roll: 0 },
        gallery: [],
        options: ["1.5", "2", "2.5"],
      },
      ...p,
    })),
    [raw, opts] = useState(v.options.join(", "));
  function change(obj) {
    dirty.current = true;
    set((x) => ({ ...x, ...obj }));
  }
  const field = (k, label, num = false, props = {}) =>
    entry(label, v[k], (x) => change({ [k]: x }), num, props);
  const options = split(raw),
    keys = v.fabric ? ["roll"] : [...new Set(options)];
  function pick(extra) {
    run(async () => {
      const b64 = await pickPhoto();
      if (!b64) return;
      change(
        extra
          ? { gallery: [...v.gallery, "data:image/jpeg;base64," + b64] }
          : { photo: b64 },
      );
    });
  }
  function submit() {
    if (
      !v.id?.trim() ||
      !v.name?.trim() ||
      !options.length ||
      (!v.photo && !v.image)
    )
      return note("Add a SKU, name, photo and options.");
    const price = number(v.price),
      weight = number(v.weight),
      rank = number(v.rank ?? 0);
    if (!Number.isInteger(price) || price <= 0)
      return note("Enter a valid positive whole-rupee price.");
    if (!Number.isInteger(weight) || weight < 0)
      return note("Enter a valid non-negative weight in grams.");
    const stock = Object.fromEntries(keys.map((k) => [k, number(v.stock[k])]));
    if (
      Object.values(stock).some(
        (n) =>
          n == null ||
          n < 0 ||
          !Number.isInteger(n * (v.fabric ? 2 : 1)),
      )
    )
      return note(
        v.fabric
          ? "Enter roll stock in half-metre increments (0 or more)."
          : "Enter whole-number stock quantities (0 or more).",
      );
    save(
      "product",
      {
        ...v,
        id: v.id.trim().toUpperCase(),
        options,
        original: p?.stock,
        stock,
        price,
        weight,
        rank,
      },
      "Products",
      "Product saved",
    );
  }
  return (
    <>
      <T style={s.title}>{p ? "Edit product" : "New product"}</T>
      <View style={s.card}>
        <View style={s.row}>
          {(v.photo || v.image) && (
            <Image
              source={{
                uri: v.photo
                  ? "data:image/jpeg;base64," + v.photo
                  : base + v.image,
              }}
              style={[s.img, { width: 98, height: 126 }]}
            />
          )}
          <B
            alt
            disabled={busy}
            style={{ flex: 1 }}
            onPress={() => pick(false)}
          >
            {v.photo || v.image ? "Replace cover" : "Choose cover"}
          </B>
        </View>
        {v.gallery.map((url, i) => (
          <View style={s.between} key={i}>
            <Image
              source={{ uri: url.startsWith("/") ? base + url : url }}
              style={[s.img, { width: 65, height: 76 }]}
            />
            <B
              danger
              onPress={() =>
                change({ gallery: v.gallery.filter((_, j) => i !== j) })
              }
            >
              Remove photo
            </B>
          </View>
        ))}
        {v.gallery.length < 3 && (
          <B alt disabled={busy} onPress={() => pick(true)}>
            Add gallery photo
          </B>
        )}
      </View>
      {!p && (
        <View style={s.row}>
          {["Fabric", "Ready-made"].map((n, i) => (
            <B
              key={n}
              style={{ flex: 1 }}
              alt={v.fabric !== !i}
              onPress={() => {
                change({ fabric: !i, stock: i ? {} : { roll: 0 } });
                opts(i ? "S, M, L, XL" : "1.5, 2, 2.5");
              }}
            >
              {n}
            </B>
          ))}
        </View>
      )}
      {field("id", "SKU", false, {
        editable: !p,
        autoCapitalize: "characters",
      })}
      {field("name", "Product name")}
      {field("color", "Colour")}
      {field("kind", "Collection")}
      {field(
        "price",
        v.fabric ? "Price per metre (₹)" : "Unit price (₹)",
        true,
      )}
      {field("weight", "Weight (g)", true)}
      <View style={s.card}>
        <T style={s.heading}>Inventory</T>
        {entry(
          v.fabric
            ? "Cut lengths (m), comma separated"
            : "Sizes, comma separated",
          raw,
          (x) => {
            dirty.current = true;
            opts(x);
          },
        )}
        {keys.map((k) =>
          entry(
            v.fabric ? "Roll stock (m)" : "Stock · " + k,
            v.stock[k],
            (x) => change({ stock: { ...v.stock, [k]: x } }),
            true,
          ),
        )}
      </View>
      {field("description", "Description", false, { multiline: true })}
      {field("measurements", "Measurements")}
      {field("care", "Care instructions")}
      {field("rank", "Display order", true)}
      {entry("Hindi name", v.hindi?.name, (x) =>
        change({ hindi: { ...v.hindi, name: x } }),
      )}
      {["color", "kind", "description", "measurements", "care"].map((k) =>
        entry("Hindi " + k, v.hindi?.[k], (x) =>
          change({ hindi: { ...v.hindi, [k]: x } }),
        ),
      )}
      <Toggle
        label="Visible to customers"
        value={v.active}
        set={(active) => change({ active })}
      />
      <B disabled={busy} onPress={submit}>
        Save product
      </B>
    </>
  );
}
export function Settings({ d, save, dirty, featured, confirm, busy, run }) {
  const [v, set] = useState(d.settings),
    [pins, edit] = useState(v.pins.join(", ")),
    [ids, select] = useState(v.spotlight?.ids || []),
    [q, search] = useState("");
  function change(obj) {
    dirty.current = true;
    set({ ...v, ...obj });
  }
  function banner(i, patch) {
    change({
      banners: v.banners.map((b, j) => (j === i ? { ...b, ...patch } : b)),
    });
  }
  if (featured)
    return (
      <>
        <T style={s.title}>Featured products</T>
        <T>
          Choose up to six. Tap a selection to remove it. The shop fills empty
          slots automatically.
        </T>
        {ids.map((id, i) => (
          <B
            key={id}
            alt
            onPress={() => {
              dirty.current = true;
              select(ids.filter((x) => x !== id));
            }}
          >
            {i +
              1 +
              " · " +
              (d.products.find((p) => p.id === id)?.name || id) +
              " ×"}
          </B>
        ))}
        <B
          disabled={busy}
          onPress={() =>
            save(
              "spotlight",
              { version: v.spotlight?.version || 0, ids },
              "Store",
              "Slider saved",
            )
          }
        >
          Save selection
        </B>
        <Field title="Find a listed product" value={q} onChangeText={search} />
        {d.products
          .filter(
            (p) =>
              p.active &&
              !ids.includes(p.id) &&
              (p.id + " " + p.name).toLowerCase().includes(q.toLowerCase()),
          )
          .slice(0, 20)
          .map((p) => (
            <B
              key={p.id}
              alt
              disabled={ids.length >= 6}
              onPress={() => {
                dirty.current = true;
                select([...ids, p.id]);
              }}
            >
              {p.id + " · " + p.name}
            </B>
          ))}
      </>
    );
  return (
    <>
      <T style={s.title}>Shop settings</T>
      <View style={s.card}>
        <Toggle
          label="Pause checkout"
          value={v.paused}
          set={(paused) => change({ paused })}
        />
        {entry(
          "Delivery fee (₹)",
          v.shipping,
          (shipping) => change({ shipping }),
          true,
        )}
        {entry("Delivery PINs · blank for format only", pins, (x) => {
          dirty.current = true;
          edit(x);
        })}
      </View>
      {[
        ["brand", "Shop name"],
        ["location", "Location"],
        ["hours", "Opening hours"],
        ["phone", "Phone"],
        ["supportEmail", "Support email"],
        ["mapUrl", "Google Maps link"],
        ["announcement", "Announcement"],
        ["whatsapp", "WhatsApp"],
        ["contact", "Contact information"],
        ["story", "Our story"],
        ["hindiStory", "Hindi story"],
        ["policies", "Policies"],
        ["hindiPolicies", "Hindi policies"],
      ].map(([k, l]) => entry(l, v[k], (x) => change({ [k]: x })))}
      {v.banners.map((b, i) => (
        <View style={s.card} key={i}>
          <T style={s.heading}>Banner {i + 1}</T>
          {!!b.image && (
            <Image
              style={[s.img, { height: 145 }]}
              source={{
                uri: b.image.startsWith("/") ? base + b.image : b.image,
              }}
            />
          )}
          <B
            alt
            onPress={() =>
              run(async () => {
                const b64 = await pickPhoto();
                if (b64) banner(i, { image: "data:image/jpeg;base64," + b64 });
              })
            }
          >
            Choose banner photo
          </B>
          {!!b.image && (
            <B alt onPress={() => banner(i, { image: "" })}>
              Clear banner photo
            </B>
          )}
          {["title", "emphasis", "caption", "description", "button"].map((k) =>
            entry("Banner " + (i + 1) + " " + k, b[k], (x) =>
              banner(i, { [k]: x }),
            ),
          )}
          <View style={s.wrap}>
            {["Shop all", "Fabric", "Ready-made"].map((name, n) => (
              <B
                key={name}
                alt={b.target !== n}
                onPress={() => banner(i, { target: n })}
              >
                {name}
              </B>
            ))}
          </View>
        </View>
      ))}
      <View style={s.card}>
        <T style={s.heading}>Features</T>
        {Object.entries(v.features).map(([k, x]) => (
          <Toggle
            key={k}
            label={k.replace(/([A-Z])/g, " $1")}
            value={x}
            set={(b) => change({ features: { ...v.features, [k]: b } })}
          />
        ))}
        <T style={s.small}>
          Google sign-in and courier estimates also require provider
          configuration.
        </T>
      </View>
      <B
        disabled={busy}
        onPress={() =>
          confirm(
            v.mode === "live"
              ? "Apply changes to the live shop?"
              : "Apply changes to the demo shop?",
            () =>
              save(
                "settings",
                { ...v, pins: split(pins), shipping: number(v.shipping) },
                "Store",
                "Settings saved",
              ),
          )
        }
      >
        Save settings
      </B>
    </>
  );
}
export function Promotion({ d, save, confirm, dirty, busy }) {
  const [v, set] = useState({ minimum: 0 });
  return (
    <>
      <T style={s.title}>Coupons</T>
      {!d.settings.features.coupons && (
        <T>Coupons are disabled in shop settings.</T>
      )}
      {[
        ["code", "Code"],
        ["percent", "Discount (%)"],
        ["minimum", "Minimum spend (₹)"],
        ["expires", "Expiry (YYYY-MM-DD)"],
      ].map(([k, l], i) =>
        entry(
          l,
          v[k],
          (x) => {
            dirty.current = true;
            set({ ...v, [k]: x });
          },
          i === 1 || i === 2,
        ),
      )}
      <B
        disabled={busy || !v.code}
        onPress={() =>
          confirm("Save this offer and replace any matching code?", () =>
            save(
              "manage",
              {
                ...v,
                action: "coupon",
                code: v.code.trim().toUpperCase(),
                percent: number(v.percent),
                minimum: number(v.minimum),
              },
              "Coupons",
              "Offer saved",
            ),
          )
        }
      >
        Save offer
      </B>
      {d.management.coupons.map((x) => (
        <View key={x.code} style={s.card}>
          <T style={s.price}>
            {x.code} · {x.percent}%
          </T>
          <T>Until {x.expires}</T>
          <B
            danger
            onPress={() =>
              confirm("Remove " + x.code + "?", () =>
                save(
                  "manage",
                  { action: "removeCoupon", code: x.code },
                  "Coupons",
                ),
              )
            }
          >
            Remove offer
          </B>
        </View>
      ))}
    </>
  );
}
