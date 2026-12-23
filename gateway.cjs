const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const pc = "127.0.0.1:4190";
function gateway({
  host,
  allowed,
  api = 4174,
  folder = "web-build",
  pcAddress = pc,
} = {}) {
  const web = !host;
  const server = http.createServer((req, res) => {
    const error = (n = 403) => {
      if (!res.headersSent) res.writeHead(n);
      res.end();
    };
    if (
      web
        ? req.headers.host !== pcAddress
        : req.headers.host !== host || !allowed?.has(req.socket.remoteAddress)
    )
      return error();
    if (
      req.headers.origin &&
      req.headers.origin !== "http://" + (web ? pcAddress : host)
    )
      return error();
    const url = req.url;
    const isAPI =
      (req.method === "GET" &&
        /^\/(api\/admin\/(session|data|review\/[a-f0-9-]+)|photos\/[a-f0-9-]+)$/.test(
          url,
        )) ||
      (req.method === "POST" &&
        /^\/api\/admin\/(team|password|push|retry-mail|sample-visibility|login|logout|product|order|operations|manage|settings|spotlight)$/.test(
          url,
        ));
    if (isAPI) {
      if (
        req.method === "POST" &&
        (!req.headers.origin ||
          req.headers["content-type"] !== "application/json")
      )
        return error();
      const headers = {
        host: "127.0.0.1:" + api,
        origin: "http://127.0.0.1:" + api,
        "content-type": "application/json",
      };
      const cookie = req.headers.cookie
        ?.split(/; */)
        .find((v) =>
          v.startsWith(
            url === "/api/admin/team"
              ? "lkb_team_preview="
              : "lkb_admin_preview=",
          ),
        );
      if (cookie)
        headers.cookie = cookie
          .replace(/^lkb_admin_preview=/, "lkb=")
          .replace(/^lkb_team_preview=/, "lkb_staff=");
      return pipe(api, headers, true);
    }
    if (req.method !== "GET" && req.method !== "HEAD") return error();
    if (web) {
      const root = path.resolve(folder),
        name = path.resolve(
          root,
          "." + (url === "/" ? "/index.html" : url.split("?")[0]),
        );
      if (
        !name.startsWith(root + path.sep) ||
        !fs.existsSync(name) ||
        !fs.statSync(name).isFile()
      )
        return error(404);
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html",
          ".js": "application/javascript",
          ".css": "text/css",
          ".ttf": "font/ttf",
          ".png": "image/png",
        }[path.extname(name)] || "application/octet-stream",
      );
      res.setHeader("Cache-Control", "no-store");
      return fs.createReadStream(name).pipe(res);
    }
    if (
      !/^\/(?:\?|$|index\.bundle\?|assets\/|node_modules\/|_expo\/|status$|manifest\?|favicon.ico)/.test(
        url,
      )
    )
      return error(404);
    const headers = { host: "127.0.0.1:8082" };
    for (const k of [
      "accept",
      "expo-platform",
      "expo-protocol-version",
      "expo-expect-signature",
      "expo-server-defined-headers",
      "expo-runtime-version",
      "user-agent",
      "accept-encoding",
    ])
      if (req.headers[k]) headers[k] = req.headers[k];
    return pipe(8082, headers, false);
    function pipe(port, headers, shop) {
      const upstream = http.request(
        { host: "127.0.0.1", port, path: url, method: req.method, headers },
        (r) => {
          const out = { ...r.headers };
          if (shop) {
            out["cache-control"] = "no-store";
            if (out["set-cookie"])
              out["set-cookie"] = out["set-cookie"].map((v) =>
                v
                  .replace(/^lkb=/, "lkb_admin_preview=")
                  .replace(/^lkb_staff=/, "lkb_team_preview="),
              );
          }
          res.writeHead(r.statusCode, out);
          r.pipe(res);
        },
      );
      upstream.on("error", () => error(502));
      req.pipe(upstream);
    }
  });
  return server;
}
module.exports = gateway;
if (require.main === module)
  gateway({ api: Number(process.argv[2] || 4174) }).listen(4190, "127.0.0.1");
