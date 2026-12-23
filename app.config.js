module.exports = ({ config }) => {
  const projectId =
    process.env.LKB_EXPO_PROJECT_ID || config.extra?.eas?.projectId;
  const ip = process.env.EXPO_PUBLIC_STORE_URL?.match(
    /^http:\/\/(100\.\d+\.\d+\.\d+):844[45]$/,
  )?.[1];
  const faceIDPermission = "Use Face ID to unlock Linen Khadi on this device.";
  const plugins = [
    "expo-notifications",
    ["expo-secure-store", { faceIDPermission }],
    ["expo-local-authentication", { faceIDPermission }],
  ];

  plugins.push(
    [
      "expo-image-picker",
      {
        microphonePermission: false,
        photosPermission: "Choose shop photos.",
      },
    ],
    [
      "expo-camera",
      {
        recordAudioAndroid: false,
        microphonePermission: false,
        cameraPermission: "Scan product labels.",
      },
    ],
  );
  if (process.env.SENTRY_ORG && process.env.SENTRY_PROJECT) {
    plugins.push([
      "@sentry/react-native",
      {
        organization: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
      },
    ]);
  }
  if (ip) plugins.push(["./private-network.cjs", { ip }]);
  const app = {
    ...config,
    android: {
      ...config.android,
      ...(process.env.LKB_FIREBASE_FILE
        ? { googleServicesFile: process.env.LKB_FIREBASE_FILE }
        : {}),
    },
    plugins,
    ios: {
      ...config.ios,
      infoPlist: {
        NSLocalNetworkUsageDescription: "Connect to your private store.",
        NSAppTransportSecurity: {
          NSAllowsLocalNetworking: true,
          ...(ip
            ? {
                NSExceptionDomains: {
                  [ip]: { NSExceptionAllowsInsecureHTTPLoads: true },
                },
              }
            : {}),
        },
      },
    },
    extra: projectId ? { eas: { projectId } } : {},
  };
  if (process.env.LKB_PRIVATE_GO === "1") delete app.icon;
  return app;
};
