package io.github.devilzhu1985.coralpop;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
    // Keep the same origin for localStorage but never reuse another build's resource URLs.
    private static final String MOUNT = "/game-" + BuildConfig.VERSION_CODE + "/";
    private static final String HOME = "https://appassets.androidplatform.net" + MOUNT + "index.html";
    private static final String REPO = "Devilzhu1985/coral-pop";
    private static final String FILE = "Coral-Pop.apk";
    private static final String RELEASES = "https://github.com/" + REPO + "/releases/";
    private static final String PAGE = RELEASES + "latest";
    private WebView game;
    private boolean checking;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(4,55,90));
        WebSettings prefs = game.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setCacheMode(WebSettings.LOAD_NO_CACHE);
        prefs.setAllowContentAccess(false);
        prefs.setAllowFileAccess(false);
        prefs.setSupportZoom(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
            .addPathHandler(MOUNT, new WebViewAssetLoader.AssetsPathHandler(this)).build();
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest r) {
                WebResourceResponse res = assets.shouldInterceptRequest(r.getUrl());
                if (res == null) return new WebResourceResponse("text/plain","UTF-8",null);
                res.setResponseHeaders(java.util.Collections.singletonMap("Cache-Control","no-store"));
                return res;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
                String address = r.getUrl().toString();
                if (r.isForMainFrame() && HOME.equals(view.getUrl())) {
                    if (address.equals("coralpop://check")) checkUpdates();
                    if (address.equals(PAGE)) open(PAGE);
                }
                return !address.equals(HOME);
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (HOME.equals(url)) view.evaluateJavascript("window.androidVersion=" +
                    JSONObject.quote(BuildConfig.VERSION_NAME),null);
            }
        });
        setContentView(game);
        game.loadUrl(HOME);
    }

    private void open(String address) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(address))); }
        catch (Exception e) { Toast.makeText(this,"请在浏览器打开 GitHub 下载页",Toast.LENGTH_LONG).show(); }
    }

    // Updates only run on demand. Trust a stable release with the expected APK name.
    private void checkUpdates() {
        if (checking) return;
        checking = true;
        Toast.makeText(this,"正在检查更新…",Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            HttpsURLConnection conn = null;
            try {
                URL api = new URL("https://api.github.com/repos/" + REPO + "/releases/latest");
                conn = (HttpsURLConnection) api.openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(10000);
                conn.setRequestProperty("User-Agent","CoralPop/" + BuildConfig.VERSION_NAME);
                conn.setRequestProperty("Accept","application/vnd.github+json");
                conn.setUseCaches(false);
                if (conn.getResponseCode()!=200) throw new Exception();
                StringBuilder buf = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(),"UTF-8"))) {
                    String line;
                    while ((line=reader.readLine())!=null) {
                        buf.append(line);
                        if(buf.length()>1048576) throw new Exception();
                    }
                }
                JSONObject release = new JSONObject(buf.toString());
                String tag = release.getString("tag_name");
                if (!tag.matches("v[0-9]{1,4}\\.[0-9]{1,2}\\.[0-9]{1,2}")) throw new Exception();
                String[] ver = tag.substring(1).split("\\.");
                int code = Integer.parseInt(ver[0])*10000+Integer.parseInt(ver[1])*100+Integer.parseInt(ver[2]);
                JSONArray files = release.getJSONArray("assets");
                String preferred = "Coral-Pop-" + tag.substring(1) + ".apk";
                String apk = null;
                for(int i=0;i<files.length();i++) {
                    JSONObject item=files.getJSONObject(i);
                    if (item.optLong("size")<=0) continue;
                    String name = item.getString("name");
                    if (preferred.equals(name)) { apk=preferred; break; }
                    if (FILE.equals(name)) apk=FILE;
                }
                if (apk==null) throw new Exception();
                showUpdate(tag,code,RELEASES+"download/"+tag+"/"+apk);
            } catch (Exception e) {
                showUpdate(null,0,null);
            } finally {
                if (conn!=null) conn.disconnect();
            }
        },"coral-version").start();
    }

    private void showUpdate(String tag,int code,String download) {
        runOnUiThread(() -> {
            checking=false;
            if(isFinishing()||isDestroyed())return;
            AlertDialog.Builder box=new AlertDialog.Builder(this);
            if(tag==null) {
                box.setTitle("暂时无法检查更新").setMessage("检查网络后重试，也可以直接访问 GitHub 发布页。")
                   .setPositiveButton("发布页",(d,w)->open(PAGE)).setNegativeButton("关闭",null);
            } else if (code>BuildConfig.VERSION_CODE) {
                box.setTitle("发现新版本 " + tag).setMessage("当前版本 v" + BuildConfig.VERSION_NAME +
                    "。请在浏览器下载并打开安装包，选择更新。保留原应用即可保留本机进度。")
                   .setPositiveButton("下载新版",(d,w)->open(download))
                   .setNegativeButton("稍后",null);
            } else {
                box.setTitle("已是最新版本").setMessage("当前版本 v" + BuildConfig.VERSION_NAME +
                    "\n最新发布 " + tag).setPositiveButton("好",null);
            }
            box.show();
        });
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if(!focus)return;
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController c=getWindow().getInsetsController();
            if(c!=null){
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        }else{
            getWindow().getDecorView().setSystemUiVisibility(5894);
        }
    }
    @Override public void onBackPressed() { game.evaluateJavascript("window.coralBack?.()",null); }
    @Override protected void onPause() {
        game.evaluateJavascript("window.coralPause?.()",null);
        game.onPause();
        super.onPause();
    }
    @Override protected void onResume() {super.onResume();game.onResume();}
    @Override protected void onDestroy(){game.destroy();super.onDestroy();}
}
