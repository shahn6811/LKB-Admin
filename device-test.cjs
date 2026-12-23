// Exercise native-only branches with deterministic device and push adapters on Windows.
const assert = require("node:assert/strict"),
  React = require("react"),
  babel = require("@babel/core");
const js = babel.transformFileSync(require.resolve("./Device.js"), {
  cwd: __dirname,
  babelrc: false,
  configFile: false,
  plugins: [
    "@babel/plugin-transform-react-jsx",
    "@babel/plugin-transform-modules-commonjs",
  ],
}).code;
const cache = new Map(),
  events = [],
  requests = [],
  owner = true;
let permitted = true,
  success = true,
  stored,
  listener;
const mocks = {
  react: {
    __esModule: true,
    default: React,
    ...React,
    useState: (v) => [v, () => {}],
    useEffect: (f) => f(),
    useRef: (v) => ({ current: v }),
  },
  "react-native": {
    Platform: { OS: "android" },
    View: "view",
    Switch: "switch",
    Modal: "modal",
    AppState: { addEventListener: () => ({ remove() {} }) },
  },
  "expo-constants": {
    executionEnvironment: "standalone",
    easConfig: { projectId: "local-test" },
  },
  "expo-crypto": { randomUUID: require("node:crypto").randomUUID },
  "expo-secure-store": {
    canUseBiometricAuthentication: () => true,
    setItemAsync: async (k, v, opt) => {
      if (k.endsWith(".login")) assert.equal(opt.requireAuthentication, true);
      cache.set(k, v);
    },
    deleteItemAsync: async (k) => cache.delete(k),
    getItemAsync: async (k, opt) => {
      if (k.endsWith(".login")) {
        assert.equal(opt.requireAuthentication, true);
        if (!success) throw Error("Cancelled");
      }
      return cache.get(k);
    },
  },
  "expo-local-authentication": {
    hasHardwareAsync: async () => true,
    isEnrolledAsync: async () => true,
    authenticateAsync: async () => ({ success }),
  },
  "expo-notifications": {
    setNotificationHandler() {},
    getLastNotificationResponse: () => null,
    clearLastNotificationResponse() {},
    addNotificationResponseReceivedListener: (f) => {
      listener = f;
      return { remove() {} };
    },
    AndroidImportance: { HIGH: 4 },
    setNotificationChannelAsync: async () => {},
    requestPermissionsAsync: async () => ({ granted: permitted }),
    getExpoPushTokenAsync: async () => ({
      data: "ExpoPushToken[demo_test_only]",
    }),
  },
  "./ui": { s: {}, B: "button", T: "text" },
  "./store": {
    base: "private-test",
    api: async (url, x) => {
      requests.push({ url, ...x });
      return { nativeReady: true };
    },
  },
};
const lib = {};
new Function("require", "exports", js)((k) => mocks[k], lib);
function click(node, label) {
  if (node?.props?.children === label) return node.props.onPress;
  for (const c of React.Children.toArray(node?.props?.children)) {
    const result = click(c, label);
    if (result) return result;
  }
}
async function main() {
  const run = (f) => f(),
    prefix = owner ? "admin." : "shop.";
  const props = {
    run,
    login: async (data) => {
      stored = data;
    },
  };
  await lib.remember({ username: "sample", password: "dummy" });
  mocks.react.useState = (v) => [true, () => {}];
  const login = click(lib.QuickLogin(props), "Sign in with biometrics");
  success = false;
  await assert.rejects(login, /Cancelled/);
  assert.equal(stored, undefined);
  success = true;
  await login();
  assert.equal(stored.username, "sample");
  await lib.forget();
  assert(!cache.has(prefix + "login"));
  mocks.react.useState = (v) => [v, () => {}];
  const screen = lib.Device({ run });
  await click(screen, "Lock with biometrics")();
  assert.equal(cache.get(prefix + "lock"), "on");
  const enable = click(screen, "Enable background alerts");
  permitted = false;
  await assert.rejects(enable, /Allow notifications/);
  assert(!requests.some((x) => x.op === "enable"));
  permitted = true;
  await enable();
  assert.equal(requests.at(-1).op, "enable");
  assert.equal(requests.at(-1).url, owner ? "push" : "member");
  await click(screen, "Disable alerts")();
  assert.equal(requests.at(-1).op, "disable");
  lib.useAlerts((x) => events.push(x));
  listener({
    notification: { request: { content: { data: { event: "stock" } } } },
  });
  assert.deepEqual(events, ["stock"]);
  console.log(
    prefix,
    "Biometric cancellation, unlock, sign-in, removal, alert permissions, opt-in, opt-out and routing passed with native mocks.",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
