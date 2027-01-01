package com.mylog.backup;

import android.content.Context;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 아이템로그(ItemLog) 매월 1일 자동 백업 Capacitor 플러그인.
 *
 * build-android.yml 의 `npx cap sync android` 가 package.json 의존성(mylog-native-backup)을
 * 자동으로 찾아 Android 프로젝트에 포함시키고 capacitor.plugins.json 에 이 클래스를 등록한다.
 * (별도의 MainActivity 수정 없이 동작)
 *
 * 웹 호출: Capacitor.Plugins.MyLogNative.saveBackup({ folder, filename, json }) → { ok: boolean }
 */
@CapacitorPlugin(name = "MyLogNative")
public class MylogNativePlugin extends Plugin {

    @PluginMethod
    public void saveBackup(PluginCall call) {
        final String folder = call.getString("folder", "Download/MyLog");
        final String fileName = call.getString("filename", "mylog-latest-backup.json");
        final String json = call.getString("json");
        final Context context = getContext();
        // 파일 쓰기는 UI 스레드를 막지 않도록 백그라운드에서 실행하고 완료 후 resolve
        new Thread(new Runnable() {
            @Override
            public void run() {
                boolean ok = false;
                try {
                    ok = BackupFolderBridge.saveBackup(context, folder, fileName, json);
                } catch (Throwable ignored) {
                }
                JSObject ret = new JSObject();
                ret.put("ok", ok);
                call.resolve(ret);
            }
        }, "MyLogBackup").start();
    }
}
