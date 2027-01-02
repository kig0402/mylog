import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mylog.app',
  appName: '아이템로그',
  webDir: 'dist',
  server: {
    url: 'https://kig0402.github.io/itemlog/',
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#FFFFFF',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#3B82F6',
    },
    StatusBar: {
      overlaysWebView: false,
      backgroundColor: '#FFFFFF',
      style: 'LIGHT',
    },
  },
};

export default config;
