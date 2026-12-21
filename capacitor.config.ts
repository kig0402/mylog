import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mylog.app',
  appName: '마이로그',
  webDir: 'dist',
  server: {
    url: 'https://kig0402.github.io/mylog/',
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0B0D11',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#3B82F6',
    },
    StatusBar: {
      overlaysWebView: true,
    },
  },
};

export default config;
