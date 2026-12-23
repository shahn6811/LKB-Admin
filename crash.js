import * as Sentry from "@sentry/react-native";

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN || "";

if (dsn) {
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0.1,
    enableAutoSessionTracking: true,
  });
}

export function reportError(error, extra) {
  if (!dsn) return;
  try {
    Sentry.captureException(error, extra ? { extra } : undefined);
  } catch {}
}
