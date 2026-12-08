package com.yaojing.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private WebView web;
    private View splash;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        w.setStatusBarColor(0xFF0A0B0E);
        w.setNavigationBarColor(0xFF0A0B0E);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0A0B0E);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        // ---- 彻底离线：禁用一切网络加载与跨域访问 ----
        s.setBlockNetworkLoads(true);
        s.setBlockNetworkImage(true);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        s.setTextZoom(100);
        web.setBackgroundColor(0xFF0A0B0E);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                hideSplash();
            }

            // 只允许加载内置页面，其它地址一律拦截
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !url.startsWith("file:///android_asset/");
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
                String u = request.getUrl() == null ? "" : request.getUrl().toString();
                return !u.startsWith("file:///android_asset/");
            }

            // 网络请求直接返回空响应（本应用无任何联网功能）
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, android.webkit.WebResourceRequest request) {
                String u = request.getUrl() == null ? "" : request.getUrl().toString();
                if (u.startsWith("file://")) return null;
                return new android.webkit.WebResourceResponse("text/plain", "utf-8",
                        new java.io.ByteArrayInputStream(new byte[0]));
            }
        });
        web.addJavascriptInterface(new NativeBridge(this), "YJNative");
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        TextView icon = new TextView(this);
        icon.setText("爻");
        icon.setTextColor(0xFFC9A961);
        icon.setTextSize(46);
        icon.setTypeface(android.graphics.Typeface.SERIF);
        icon.setGravity(android.view.Gravity.CENTER);
        splash = icon;
        root.addView(splash, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
    }

    /** 供网页调用的系统能力：复制 / 分享 / 提示 */
    public static class NativeBridge {
        private final Activity act;

        NativeBridge(Activity a) { this.act = a; }

        @JavascriptInterface
        public void copy(final String text) {
            act.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        ClipboardManager cm = (ClipboardManager) act.getSystemService(Context.CLIPBOARD_SERVICE);
                        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("爻镜排盘", text));
                        Toast.makeText(act, "已复制到剪贴板", Toast.LENGTH_SHORT).show();
                    } catch (Exception ignored) { }
                }
            });
        }

        @JavascriptInterface
        public void share(final String text) {
            act.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType("text/plain");
                        send.putExtra(Intent.EXTRA_TEXT, text);
                        send.putExtra(Intent.EXTRA_SUBJECT, "爻镜排盘");
                        act.startActivity(Intent.createChooser(send, "分享排盘文本"));
                    } catch (Exception ignored) { }
                }
            });
        }

        @JavascriptInterface
        public void toast(final String text) {
            act.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Toast.makeText(act, text, Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    private void hideSplash() {
        if (splash == null) return;
        final View v = splash;
        splash = null;
        v.animate().alpha(0f).setDuration(380).withEndAction(new Runnable() {
            @Override
            public void run() {
                try { ((ViewGroup) v.getParent()).removeView(v); } catch (Exception ignored) { }
            }
        }).start();
    }

    private long lastBackPress = 0;

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript(
                "(function(){try{return (window.__yjBack&&window.__yjBack())?'1':'0';}catch(e){return '0';}})()",
                new android.webkit.ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if ("\"1\"".equals(value)) return;   // 页面自己处理了（返回上一页）
                        long now = System.currentTimeMillis();
                        if (now - lastBackPress < 2000) { finish(); return; }
                        lastBackPress = now;
                        try {
                            android.widget.Toast.makeText(MainActivity.this, "再按一次返回退出", android.widget.Toast.LENGTH_SHORT).show();
                        } catch (Exception ignored) { }
                    }
                });
    }

    @Override
    protected void onDestroy() {
        try {
            if (web != null) {
                ViewGroup p = (ViewGroup) web.getParent();
                if (p != null) p.removeView(web);
                web.destroy();
                web = null;
            }
        } catch (Exception ignored) { }
        super.onDestroy();
    }
}
