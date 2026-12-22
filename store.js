import { Platform } from "react-native";
export const base =
  Platform.OS === "web" ? "" : process.env.EXPO_PUBLIC_STORE_URL;
export async function api(path, data) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 20000);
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
    const value = await response.json().catch(() => {
      throw Error(
        response.status === 404
          ? "Check your order ID."
          : "Store unavailable. Check Tailscale and the Windows preview.",
      );
    });
    if (response.status === 401)
      throw Object.assign(Error("Sign in again."), { expired: true });
    if (!response.ok || value.error)
      throw Error(value.error || "Request failed");
    return value;
  } finally {
    clearTimeout(timer);
  }
}
export const money = (v) =>
  "₹" + Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 });
