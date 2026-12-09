import type { CapacitorConfig } from "@capacitor/cli";

// the app opens the live site, so every web deploy reaches the APK without a rebuild
const config: CapacitorConfig = {
  appId: "com.worldstreetgold.kash",
  appName: "Kash Wallet",
  webDir: "out",
  server: { url: "https://intertrain.worldstreetgold.com", androidScheme: "https" },
};

export default config;
