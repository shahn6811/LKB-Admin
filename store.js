import { Platform } from "react-native";

export const base =
  Platform.OS === "web"
    ? ""
    : (process.env.EXPO_PUBLIC_STORE_URL || "").replace(/\/+$/, "");

export async function api(path, data) {
  if (Platform.OS !== "web" && !base) {
    throw Error("Missing EXPO_PUBLIC_STORE_URL in this build.");
  }

  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 75000);
  try {
    const response = await fetch(base + "/api/admin/" + path, {
      credentials: "include",
      method: data ? "POST" : "GET",
      headers: {
        ...(data ? { "Content-Type": "application/json" } : {}),
        ...(base ? { Origin: base } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
      signal: controller.signal,
    });
    const value = await response.json().catch((e) => {
      if (controller.signal.aborted) throw e;
      throw Error(
        response.status === 404
          ? "Check your order ID."
          : "Store unavailable. Check your connection or try again in a moment.",
      );
    });
    if (response.status === 401)
      throw Object.assign(Error("Sign in again."), { expired: true });
    if (!response.ok || value.error)
      throw Error(value.error || "Request failed");
    return value;
  } catch (error) {
    if (controller.signal.aborted) {
      throw Error(
        "Request timed out. The server may still be waking up—try again.",
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export const money = (v) =>
  "₹" + Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 });