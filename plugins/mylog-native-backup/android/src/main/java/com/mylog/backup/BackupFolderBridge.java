package com.mylog.backup;

import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * 아이템로그(ItemLog) 매월 1일 자동 백업 저장 도우미.
 *
 * - Android 10(API 29) 이상: MediaStore.Downloads 의 Download/MyLog/ 폴더에 같은 이름의
 *   기존 파일을 먼저 지운 뒤 IS_PENDING 으로 새로 써서, OS 가 "(1)", "(2)" 사본을 만들지 않고
 *   항상 최신 1벌(mylog-latest-backup.json)만 남긴다.
 * - Android 9(API 28) 이하: 공용 Downloads/MyLog 직접 덮어쓰기(쓰기 권한이 없으면 앱 전용 폴더로 폴백).
 */
public final class BackupFolderBridge {

    private static final String DEFAULT_SUBDIR = "MyLog";
    private static final String DEFAULT_FILE_NAME = "mylog-latest-backup.json";
    private static final String MIME_JSON = "application/json";

    private BackupFolderBridge() {}

    /**
     * JSON 백업을 Download/<subDir>/<fileName> 에 덮어쓰기 저장한다.
     *
     * @param folder   "Download/MyLog" 또는 "MyLog" (Downloads 바로 아래 1단계 폴더만 허용)
     * @param fileName 고정 파일명 "mylog-latest-backup.json"
     * @param json     백업 JSON 문자열
     * @return 저장 성공 여부
     */
    public static boolean saveBackup(Context context, String folder, String fileName, String json) {
        try {
            if (context == null || json == null) return false;
            byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
            if (bytes.length == 0) return false;
            String subDir = sanitizeSubDir(folder);
            String safeName = sanitizeFileName(fileName);
            return saveToDownloads(context.getApplicationContext(), subDir, safeName, bytes);
        } catch (Throwable t) {
            return false;
        }
    }

    /** "Download/MyLog" 또는 "MyLog" → "MyLog" (Downloads 바로 아래 1단계 폴더만 허용) */
    private static String sanitizeSubDir(String folder) {
        if (folder == null) return DEFAULT_SUBDIR;
        String f = folder.trim().replace('\\', '/');
        while (f.endsWith("/")) f = f.substring(0, f.length() - 1);
        int slash = f.lastIndexOf('/');
        String base = slash >= 0 ? f.substring(slash + 1) : f;
        base = base.replaceAll("[^A-Za-z0-9._-]", "_");
        if (base.isEmpty() || ".".equals(base) || "..".equals(base)) return DEFAULT_SUBDIR;
        return base;
    }

    private static String sanitizeFileName(String fileName) {
        if (fileName == null) return DEFAULT_FILE_NAME;
        String cleaned = fileName.trim().replaceAll("[\\\\/:*?\"<>|]", "_");
        return cleaned.isEmpty() ? DEFAULT_FILE_NAME : cleaned;
    }

    private static boolean saveToDownloads(Context context, String subDir, String fileName, byte[] bytes) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                String relPath = Environment.DIRECTORY_DOWNLOADS + "/" + subDir + "/";

                // 1) 같은 폴더·같은 이름의 기존 백업 삭제 → 덮어쓰기 ("(1)" 사본 방지)
                try {
                    String selection =
                        MediaStore.Downloads.RELATIVE_PATH + " = ? AND " +
                        MediaStore.Downloads.DISPLAY_NAME + " = ?";
                    context.getContentResolver().delete(
                        MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                        selection,
                        new String[]{ relPath, fileName }
                    );
                } catch (Exception ignored) {
                }

                // 2) IS_PENDING=1 로 새 항목을 만든 뒤 내용을 쓰고 완료 처리
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                values.put(MediaStore.Downloads.MIME_TYPE, MIME_JSON);
                values.put(MediaStore.Downloads.RELATIVE_PATH, relPath);
                values.put(MediaStore.Downloads.IS_PENDING, 1);

                Uri uri = context.getContentResolver()
                    .insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return false;

                boolean ok = false;
                try {
                    OutputStream out = context.getContentResolver().openOutputStream(uri);
                    if (out != null) {
                        try {
                            out.write(bytes);
                            out.flush();
                            ok = true;
                        } finally {
                            try {
                                out.close();
                            } catch (Exception ignored) {
                            }
                        }
                    }
                } catch (Exception ignored) {
                    ok = false;
                }

                if (ok) {
                    ContentValues done = new ContentValues();
                    done.put(MediaStore.Downloads.IS_PENDING, 0);
                    context.getContentResolver().update(uri, done, null, null);
                } else {
                    try {
                        context.getContentResolver().delete(uri, null, null);
                    } catch (Exception ignored) {
                    }
                }
                return ok;
            } else {
                boolean granted = context.getPackageManager().checkPermission(
                    android.Manifest.permission.WRITE_EXTERNAL_STORAGE,
                    context.getPackageName()
                ) == android.content.pm.PackageManager.PERMISSION_GRANTED;

                File baseDir;
                if (granted) {
                    //noinspection deprecation
                    baseDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                } else {
                    baseDir = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (baseDir == null) baseDir = context.getCacheDir();
                }
                File dir = new File(baseDir, subDir);
                if (!dir.exists() && !dir.mkdirs()) return false;
                File dest = new File(dir, fileName);
                FileOutputStream fos = new FileOutputStream(dest, false);
                try {
                    fos.write(bytes);
                    fos.flush();
                } finally {
                    try {
                        fos.close();
                    } catch (Exception ignored) {
                    }
                }
                return true;
            }
        } catch (Throwable t) {
            return false;
        }
    }
}
