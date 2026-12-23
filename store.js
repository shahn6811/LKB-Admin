import { Platform } from "react-native";

export const base =
  Platform.OS === "web"
    ? ""
    : (process.env.EXPO_PUBLIC_STORE_URL || "").replace(/\/+$/, "");

export async function api(path, data) {
  if (Platform.OS !== "web" && !base) {
    throw Error("Missing EXPO_PUBLIC_STORE_URL in this build.");
  }
  const isPost = data !== undefined;
  const maxAttempts = isPost ? 1 : 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 75000);
    try {
      const response = await fetch(base + "/api/admin/" + path, {
        credentials: "include",
        method: isPost ? "POST" : "GET",
        headers: {
          ...(isPost ? { "Content-Type": "application/json" } : {}),
          ...(isPost && base ? { Origin: base } : {}),
        },
        body: isPost ? JSON.stringify(data) : undefined,
        signal: controller.signal,
      });
      const reqId = response.headers.get("x-request-id");
      const ref = reqId ? ` (ref: ${reqId.slice(0, 8)})` : "";
      if (response.status === 401)
        throw Object.assign(Error("Sign in again."), { expired: true });
      if (!isPost && [502, 503].includes(response.status) && attempt < maxAttempts) {
        clearTimeout(timer);
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      const value = await response.json().catch((e) => {
        if (controller.signal.aborted) throw e;
        throw Error(
          response.status === 404
            ? "Check your order ID."
            : `Store unavailable (HTTP ${response.status})${ref}. Check your connection or try again.`,
        );
      });
      if (!response.ok || value.error)
        throw Error(
          (value.error || `Request failed (HTTP ${response.status})`) +
            (response.status >= 500 ? ref : ""),
        );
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
}

export const money = (v) =>
  "₹" + Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 });