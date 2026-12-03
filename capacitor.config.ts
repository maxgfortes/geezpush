import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.geezbook.push",
  appName: "Geezbook Push",
  webDir: ".",
  bundledWebRuntime: false,
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 900,
      backgroundColor: "#273f78",
      showSpinner: false,
      androidScaleType: "CENTER",
      iosSpinnerStyle: "small",
    },
  },
};

export default config;
