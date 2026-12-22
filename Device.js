import React, { useState, useEffect } from "react";
import { View, Platform, Switch, AppState, Modal } from "react-native";
import Constants from "expo-constants";
import * as Secure from "expo-secure-store";
import * as Bio from "expo-local-authentication";
import { randomUUID } from "expo-crypto";
import { T, B, s } from "./ui";
import { api, base } from "./store";
const owner = true,
  native = Platform.OS !== "web",
  standalone = native && Constants.executionEnvironment !== "storeClient",
  prefix = owner ? "admin." : "shop.";
const key = prefix + "login",
  opts = {
    requireAuthentication: true,
    authenticationPrompt: "Confirm sign in",
    keychainAccessible: Secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  };
const notif = standalone ? require("expo-notifications") : null;
if (notif)
  notif.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
export function useAlerts(open) {
  useEffect(() => {
    if (!notif) return;
    const handle = (r) => {
      if (!r) return;
      const event = r.notification.request.content.data.event;
      notif.clearLastNotificationResponse();
      open(event);
    };
    const sub = notif.addNotificationResponseReceivedListener(handle);
    handle(notif.getLastNotificationResponse());
    return () => sub.remove();
  }, [open]);
}
export async function device() {
  if (!native) return undefined;
  const k = prefix + "device";
  let id = await Secure.getItemAsync(k);
  if (!id) {
    id = randomUUID();
    await Secure.setItemAsync(k, id);
  }
  return id;
}
export async function forget() {
  if (native) {
    await Secure.deleteItemAsync(key, opts);
    await Secure.deleteItemAsync(prefix + "saved");
  }
}
export async function remember(fields) {
  if (!standalone || !Secure.canUseBiometricAuthentication())
    throw Error("Set up strong biometrics in device settings first.");
  await forget();
  await Secure.setItemAsync(key, JSON.stringify({ ...fields, base }), opts);
  await Secure.setItemAsync(prefix + "saved", "yes");
}
export function QuickLogin({ run, login, save, setSave }) {
  const [ready, set] = useState(false);
  useEffect(() => {
    if (standalone)
      Secure.getItemAsync(prefix + "saved")
        .then((x) => set(!!x))
        .catch(() => {});
  }, []);
  if (!standalone) return null;
  return (
    <>
      {ready && (
        <B
          alt
          onPress={() =>
            run(async () => {
              const raw = await Secure.getItemAsync(key, opts);
              if (!raw) throw Error("Use your password and enrol again.");
              const { base: url, ...data } = JSON.parse(raw);
              if (url !== base)
                throw Error("Store address changed. Use password.");
              await login(data);
            })
          }
        >
          Sign in with biometrics
        </B>
      )}
      <View style={s.between}>
        <T style={{ flex: 1 }}>Save this login in biometric storage</T>
        <Switch value={save} onValueChange={setSave} />
      </View>
    </>
  );
}
let lockEnabled = false;
export function Privacy({ children }) {
  const [locked, set] = useState(native),
    [msg, note] = useState("");
  useEffect(() => {
    if (!native) return;
    Secure.getItemAsync(prefix + "lock")
      .then((v) => {
        lockEnabled = v === "on";
        set(lockEnabled);
      })
      .catch(() => set(true));
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "background" && lockEnabled) set(true);
    });
    return () => sub.remove();
  }, []);
  return (
    <>
      {children}
      {locked && (
        <Modal visible onRequestClose={() => {}}>
          <View style={s.center}>
            <T style={s.title}>Linen Khadi</T>
            <T>{msg || "Your app is locked"}</T>
            <B
              onPress={async () => {
                try {
                  const r = await Bio.authenticateAsync({
                    promptMessage: "Unlock Linen Khadi",
                    biometricsSecurityLevel: "strong",
                  });
                  if (r.success) set(false);
                  else note("Unlock cancelled. Try again.");
                } catch {
                  note("Check your device security settings.");
                }
              }}
            >
              Unlock
            </B>
          </View>
        </Modal>
      )}
    </>
  );
}
export function Device({ run, hi = false }) {
  const [locked, set] = useState(lockEnabled),
    [state, show] = useState("");
  if (!native) return null;
  const t = (a, b) => (hi ? b : a);
  async function alerts(op) {
    const id = await device(),
      send = (payload) =>
        api(owner ? "push" : "member", {
          action: "push",
          device: id,
          lang: hi ? "hi" : "en",
          ...payload,
        });
    if (op === "disable") {
      await send({ op });
      show(t("Alerts off", "सूचनाएँ बंद"));
      return;
    }
    const projectId =
      Constants.easConfig?.projectId ||
      Constants.expoConfig?.extra?.eas?.projectId;
    if (!notif || !projectId)
      throw Error("Remote alerts require a configured private app build.");
    if (!(await send({ op: "status" })).nativeReady)
      throw Error("Enable native delivery on your private server first.");
    if (Platform.OS === "android")
      await notif.setNotificationChannelAsync("store", {
        name: "Store updates",
        importance: notif.AndroidImportance.HIGH,
      });
    if (!(await notif.requestPermissionsAsync()).granted)
      throw Error("Allow notifications in phone settings.");
    const token = (await notif.getExpoPushTokenAsync({ projectId })).data;
    await send({ op, subscription: { expo: token } });
    show(t("Alerts enabled", "सूचनाएँ चालू"));
  }
  return (
    <View style={s.card}>
      <T style={s.heading}>{t("This device", "यह डिवाइस")}</T>
      <B
        alt
        onPress={() =>
          run(async () => {
            if (
              !locked &&
              (!(await Bio.hasHardwareAsync()) ||
                !(await Bio.isEnrolledAsync()))
            )
              throw Error("Enrol Face ID or fingerprint first.");
            const r = await Bio.authenticateAsync({
              promptMessage: "Confirm app lock",
              disableDeviceFallback: !locked,
              biometricsSecurityLevel: "strong",
            });
            if (!r.success)
              throw Error(
                "Biometric confirmation unavailable. Face ID needs a private build.",
              );
            await Secure.setItemAsync(prefix + "lock", locked ? "off" : "on");
            lockEnabled = !locked;
            set(!locked);
          })
        }
      >
        {locked
          ? t("Turn off app lock", "लॉक बंद करें")
          : t("Lock with biometrics", "बायोमेट्रिक लॉक")}
      </B>
      {standalone ? (
        <>
          <B alt onPress={() => run(() => alerts("enable"))}>
            {t("Enable background alerts", "सूचनाएँ चालू करें")}
          </B>
          <B alt onPress={() => run(() => alerts("disable"))}>
            {t("Disable alerts", "सूचनाएँ बंद करें")}
          </B>
          <B
            alt
            onPress={() =>
              run(async () => {
                await forget();
                show("Saved sign-in removed");
              })
            }
          >
            Forget biometric login
          </B>
        </>
      ) : (
        <T style={s.small}>
          {t(
            "Face ID, saved login and remote alerts need a private build.",
            "Face ID और पुश के लिए निजी बिल्ड ज़रूरी है।",
          )}
        </T>
      )}
      {!!state && <T>{state}</T>}
    </View>
  );
}
