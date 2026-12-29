import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.hdbaseline.app",
  appName: "Baseline",
  webDir: "out",
  server: {
    androidScheme: "https",
    iosScheme: "capacitor",
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_baseline",
      iconColor: "#3a5642",
    },
  },
};

export default config;
