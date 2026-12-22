const { spawn, execFileSync } = require("node:child_process"),
  gateway = require("./gateway.cjs"),
  qr = require("qrcode"),
  fs = require("node:fs");
process.chdir(__dirname);
const ts = "C:/Program Files/Tailscale/tailscale.exe";
const info = JSON.parse(execFileSync(ts, ["status", "--json"]));
const login = info.User?.[info.Self.UserID]?.LoginName;
const domain = info.Self.DNSName.replace(/\.$/, "");
if (info.BackendState !== "Running" || !domain.endsWith(".ts.net") || !login)
  throw Error("Sign in to Tailscale first.");
const ip = info.Self.TailscaleIPs.find((ip) => ip.startsWith("100."));
if (!ip) throw Error("Tailscale IPv4 required");
const host = ip + ":8445",
  url = "http://" + host;
const children = [];
const run = (cmd, args, env) => {
  const proc = spawn(cmd, args, {
    stdio: "inherit",
    env: env || process.env,
    windowsHide: true,
  });
  children.push(proc);
  proc.on("exit", (code) => process.exit(code || 0));
  return proc;
};
process.on("exit", () => children.forEach((p) => p.kill()));
process.on("SIGINT", () => process.exit());
process.on("SIGTERM", () => process.exit());
async function start() {
  const cfg = await fetch("http://127.0.0.1:4174/api/settings").then((r) =>
    r.json(),
  );
  if (cfg.mode !== "demo") throw Error("Private demo server required");
  const allowed = new Set(
    [info.Self, ...Object.values(info.Peer)]
      .filter((p) => p.UserID === info.Self.UserID)
      .flatMap((p) => p.TailscaleIPs),
  );
  const server = gateway({ host, allowed });
  await new Promise((ok, fail) =>
    server.once("error", fail).listen(8445, ip, ok),
  );
  const env = {
    ...process.env,
    CI: "1",
    EXPO_OFFLINE: "1",
    EXPO_NO_TELEMETRY: "1",
    LKB_PRIVATE_GO: "1",
    EXPO_PACKAGER_PROXY_URL: url,
    EXPO_PUBLIC_STORE_URL: url,
  };
  delete env.NODE_PATH;
  run(
    process.execPath,
    [
      "node_modules/expo/bin/cli",
      "start",
      "--go",

      "--localhost",
      "--port",
      "8082",
      "--no-dev",
      "--max-workers",
      "2",
    ],
    env,
  );
  for (let n = 0; n < 60; n++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (
      await fetch("http://127.0.0.1:8082/status")
        .then((r) => r.ok)
        .catch(() => false)
    ) {
      const link = "exp://" + host;
      await qr.toFile("Scan-with-Expo.png", link, { width: 540, margin: 4 });
      console.log(
        "Private Expo Go preview · " +
          link +
          "\nKeep this window open. Ctrl+C stops the preview.",
      );
      if (fs.existsSync("web-build/index.html"))
        gateway().listen(4190, "127.0.0.1");
      return;
    }
  }
  throw Error("Expo startup timed out");
}
start().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
