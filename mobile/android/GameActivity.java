package tech.inspaired.darkdance;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.*;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** The native client keeps the first-party HTTPS origin for WebSockets and storage. */
public final class GameActivity extends Activity {
    private static final String ORIGIN = "https://relax.inspaired.tech";
    private static final String GAME = ORIGIN + "/dark-dance/";
    private static final int OPEN = 1, SAVE = 2;
    private static final int INK = 0xff071017, GOLD = 0xffe4c384;
    private WebView game;
    private LinearLayout cover;
    private TextView message;
    private Button retry;
    private boolean failed;
    private ValueCallback<Uri[]> chooser;
    private byte[] pendingExport;
    private WebMessagePort exportPort;
    private final Runnable timeout = () -> fail("The realm took too long to respond.");

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(INK);
        setContentView(root);
        game = new WebView(this);
        game.setBackgroundColor(INK);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(game);
        setUpCover(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets gaps = insets.getInsets(WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime() | WindowInsets.Type.systemBars());
                view.setPadding(gaps.left, gaps.top, gaps.right, gaps.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::gameBack);
        WebSettings settings = game.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setUseWideViewPort(true);
        settings.setUserAgentString(settings.getUserAgentString() + " DarkDanceAndroid/0.10.1");
        CookieManager.getInstance().setAcceptThirdPartyCookies(game, false);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest q) {
                return !GAME.equals(q.getUrl().toString());
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest q, WebResourceError e) {
                if (q.isForMainFrame()) fail("Check your connection and try again.");
            }
            @Override public void onReceivedHttpError(WebView w, WebResourceRequest q, WebResourceResponse r) {
                if (q.isForMainFrame()) fail("The realm is temporarily unavailable.");
            }
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) {
                ((ViewGroup) w.getParent()).removeView(w);
                w.destroy();
                game = null;
                fail("The game closed. Reopen to continue.");
                return true;
            }
            @Override public void onPageFinished(WebView w, String url) {
                if (failed || !GAME.equals(url)) return;
                w.evaluateJavascript("!!document.querySelector('#panel button, #play:not([hidden])')", ready -> {
                    if (failed || game != w) return;
                    if ("true".equals(ready)) {
                        cover.removeCallbacks(timeout);
                        cover.setVisibility(View.GONE);
                        w.requestFocus();
                    } else fail("The game could not start. Check your WebView and try again.");
                });
            }
        });
        game.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> result,
                                                       FileChooserParams params) {
                if (!GAME.equals(w.getUrl()) || chooser != null) return false;
                chooser = result;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
                startActivityForResult(i, OPEN);
                return true;
            }
        });
        game.setDownloadListener((url, agent, disposition, type, length) -> saveMage(url));
        connect();
    }

    private void connect() {
        if (game == null) { recreate(); return; }
        failed = false;
        retry.setVisibility(View.GONE);
        message.setText("Entering the Ashen Vale…");
        cover.removeCallbacks(timeout);
        cover.postDelayed(timeout, 35000);
        game.loadUrl(GAME);
    }

    private void fail(String why) {
        if (failed || isDestroyed()) return;
        failed = true;
        cover.removeCallbacks(timeout);
        cover.setVisibility(View.VISIBLE);
        message.setText(why);
        retry.setVisibility(View.VISIBLE);
    }

    private void setUpCover(FrameLayout root) {
        cover = new LinearLayout(this);
        cover.setOrientation(LinearLayout.VERTICAL);
        cover.setBackgroundColor(INK);
        cover.setGravity(Gravity.CENTER);
        cover.setPadding(24, 0, 24, 0);
        root.addView(cover);
        ImageView crest = new ImageView(this);
        crest.setImageResource(R.drawable.crest);
        int h = Math.round(92 * getResources().getDisplayMetrics().density);
        cover.addView(crest, h, h);
        TextView heading = new TextView(this);
        heading.setText("DARK DANCE");
        heading.setTextColor(GOLD);
        heading.setTextSize(25);
        heading.setLetterSpacing(0.13f);
        heading.setGravity(Gravity.CENTER);
        cover.addView(heading);
        message = new TextView(this);
        message.setGravity(Gravity.CENTER);
        message.setTextSize(16);
        message.setTextColor(Color.rgb(205, 218, 227));
        message.setPadding(0, 18, 0, 24);
        cover.addView(message);
        retry = new Button(this);
        retry.setText("Reconnect");
        retry.setTextColor(GOLD);
        retry.setOnClickListener(v -> connect());
        cover.addView(retry);
    }

    @SuppressWarnings("deprecation")
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (!focus) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
        }
    }

    private void gameBack() {
        if (failed || game == null || cover.getVisibility() == View.VISIBLE) {
            finish();
            return;
        }
        game.evaluateJavascript("if (document.querySelector('#play[hidden]') && " +
            "document.querySelector('#veil[hidden]')) { 'leave' } else {" +
            "window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',cancelable:true})) }",
            result -> { if ("\"leave\"".equals(result)) finish(); });
    }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { gameBack(); }

    // Private parties use a small JSON credential. Read only the first-party blob URL the
    // game downloaded. The one-shot port has no file system, device or application APIs.
    private void saveMage(String url) {
        if (!GAME.equals(game.getUrl()) || !url.startsWith("blob:" + ORIGIN + "/")
                || pendingExport != null || exportPort != null) return;
        WebMessagePort[] ports = game.createWebMessageChannel();
        exportPort = ports[0];
        exportPort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                if (ports[0] != exportPort) return;
                ports[0].close();
                exportPort = null;
                try {
                    String raw = message.getData();
                    if (raw == null || raw.length() > 1024) throw new Exception();
                    JSONObject data = new JSONObject(raw);
                    String code = data.getString("code");
                    if (!"dark-dance".equals(data.getString("game")) || data.getInt("version") != 1
                            || !code.matches("[A-Z]{5}") || !data.getString("token").matches("[A-Za-z0-9_-]{43}"))
                        throw new Exception();
                    pendingExport = raw.getBytes(StandardCharsets.UTF_8);
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                        .putExtra(Intent.EXTRA_TITLE, "Dark-Dance-" + code + ".mage.json"), SAVE);
                } catch (Exception e) { exportError(); }
            }
        });
        game.evaluateJavascript("window.addEventListener('message', async e => { try {" +
                "const r=await fetch(" + JSONObject.quote(url) + "); e.ports[0].postMessage(await r.text())" +
                "}catch{ e.ports[0].postMessage('') } }, {once:true})",
            r -> { if (game != null && exportPort == ports[0]) game.postWebMessage(
                    new WebMessage("mage", new WebMessagePort[]{ports[1]}), Uri.parse(ORIGIN)); });
        cover.postDelayed(() -> {
            if (exportPort == ports[0]) { exportPort.close(); exportPort = null; exportError(); }
        }, 5000);
    }
    private void exportError() {
        pendingExport = null;
        Toast.makeText(this, "Mage file could not be saved.", Toast.LENGTH_LONG).show();
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (request == OPEN && chooser != null) {
            chooser.onReceiveValue(uri == null ? null : new Uri[]{uri});
            chooser = null;
        } else if (request == SAVE && pendingExport != null) {
            if (uri != null) {
                try (OutputStream output = getContentResolver().openOutputStream(uri, "wt")) {
                    output.write(pendingExport);
                } catch (Exception e) { exportError(); }
            }
            pendingExport = null;
        }
    }
    @Override protected void onPause() { if (game != null) game.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (game != null) game.onResume(); }
    @Override protected void onDestroy() {
        cover.removeCallbacks(timeout);
        if (chooser != null) chooser.onReceiveValue(null);
        if (exportPort != null) { exportPort.close(); exportPort = null; }
        if (game != null) {
            ((ViewGroup) game.getParent()).removeView(game);
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
