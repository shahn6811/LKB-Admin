const {
  withAndroidManifest,
  withDangerousMod,
} = require("expo/config-plugins");
module.exports = (config, { ip }) => {
  withAndroidManifest(config, (c) => {
    c.modResults.manifest.application[0].$["android:networkSecurityConfig"] =
      "@xml/lkb_network";
    return c;
  });
  return withDangerousMod(config, [
    "android",
    async (c) => {
      const fs = require("fs"),
        path = require("path"),
        dir = path.join(
          c.modRequest.platformProjectRoot,
          "app/src/main/res/xml",
        );
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, "lkb_network.xml"),
        '<network-security-config><base-config cleartextTrafficPermitted="false"/><domain-config cleartextTrafficPermitted="true"><domain>' +
          ip +
          "</domain></domain-config></network-security-config>",
      );
      return c;
    },
  ]);
};
