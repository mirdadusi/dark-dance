package tech.inspaired.velthrain;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Outline;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.*;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONObject;

/** The native client keeps the first-party HTTPS origin for WebSockets and storage. */
public final class GameActivity extends Activity {
    private static final String ORIGIN = "https://relax.inspaired.tech";
    private static final String GAME = ORIGIN + "/velthrain/";
    private static final String PRIVACY = GAME + "privacy.html";
    private static final String SUPPORT = "mailto:mirda.dusi@gmail.com";
    // Older pages have no explicit startup state. A new page may already contain
    // a retry button while the real menu is still being prepared.
    private static final String STARTUP_STATE =
            "(function() { var state = document.documentElement.dataset.startup;" +
            "if (state !== undefined) return state;" +
            "return document.querySelector('#panel button, #play:not([hidden])') ? 'ready' : 'loading'; })()";
    private static final int OPEN = 1, SAVE = 2;
    private static final int INK = 0xff071017, GOLD = 0xffe4c384;
    private WebView game;
    private ScrollView cover;
    private ProgressBar loading;
    private TextView message;
    private Button retry;
    private boolean failed;
    private ValueCallback<Uri[]> chooser;
    private byte[] pendingExport;
    private WebMessagePort exportPort;
    private WebMessagePort settingsPort;
    private SharedPreferences prefs;
    private final DeviceSettings device = new DeviceSettings();
    private AlertDialog sheet;
    private long lastHaptic;
    private Runnable startupProbe;
    private final Runnable timeout = () -> fail(startupProbe == null
            ? "The realm took too long to respond."
            : "The game menu did not load. Check your connection and update Android System WebView.");

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(INK);
        setContentView(root);
        prefs = getSharedPreferences("device", MODE_PRIVATE);
        device.load(prefs);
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
        settings.setUserAgentString(settings.getUserAgentString() + " VelthrainAndroid/0.32.0");
        CookieManager.getInstance().setAcceptThirdPartyCookies(game, false);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest q) {
                if (!q.isForMainFrame()) return true;
                String url = q.getUrl().toString();
                if (GAME.equals(url)) return false;
                // Never attach the native bridge to a policy page or forward arbitrary URLs.
                if (q.hasGesture() && !q.isRedirect() && GAME.equals(w.getUrl())) {
                    if (PRIVACY.equals(url) || (PRIVACY + "#cs").equals(url) || (PRIVACY + "#en").equals(url))
                        openExternal(new Intent(Intent.ACTION_VIEW, q.getUrl()).addCategory(Intent.CATEGORY_BROWSABLE));
                    else if (SUPPORT.equals(url))
                        openExternal(new Intent(Intent.ACTION_SENDTO, q.getUrl()));
                }
                return true;
            }
            @Override public void onPageStarted(WebView w, String url, Bitmap icon) {
                if (w != game || failed) return;
                cancelProbe();
                closeSettingsPort();
                if (!GAME.equals(url)) fail("The realm is temporarily unavailable.");
                else if (cover.getVisibility() != View.VISIBLE) showLoading(); // In-game language change
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest q, WebResourceError e) {
                if (q.isForMainFrame()) fail("Check your connection and try again.");
            }
            @Override public void onReceivedHttpError(WebView w, WebResourceRequest q, WebResourceResponse r) {
                if (q.isForMainFrame()) fail("The realm is temporarily unavailable.");
            }
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) {
                closeSettingsPort();
                ((ViewGroup) w.getParent()).removeView(w);
                w.destroy();
                game = null;
                fail("The game closed. Reopen to continue.");
                return true;
            }
            @Override public void onPageCommitVisible(WebView w, String url) {
                awaitStartup(w, url);
            }
            @Override public void onPageFinished(WebView w, String url) {
                awaitStartup(w, url);
            }
        });
        game.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView w, int progress) {
                if (!failed && w == game && cover.getVisibility() == View.VISIBLE) {
                    loading.setIndeterminate(progress == 100);
                    if (progress < 100) loading.setProgress(progress, true);
                }
            }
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
        showLoading();
        game.loadUrl(GAME);
    }

    private void showLoading() {
        game.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        cover.setVisibility(View.VISIBLE);
        retry.setVisibility(View.GONE);
        loading.setIndeterminate(false);
        loading.setProgress(0);
        loading.setVisibility(View.VISIBLE);
        message.setText("Entering the Ashen Vale…");
        cover.removeCallbacks(timeout);
        cover.postDelayed(timeout, 35000);
    }

    // Document loading can finish before the game module runs. Keep one check
    // in flight per navigation and never extend the original launch deadline.
    private void awaitStartup(WebView w, String url) {
        if (startupProbe != null || failed || game != w || cover.getVisibility() != View.VISIBLE
                || !GAME.equals(url) || !GAME.equals(w.getUrl())) return;
        startupProbe = new Runnable() {
            private boolean current() {
                return startupProbe == this && game == w && !failed && GAME.equals(w.getUrl());
            }
            @Override public void run() {
                if (!current()) return;
                w.evaluateJavascript(STARTUP_STATE, result -> {
                    if (!current()) return;
                    boolean ready = "\"ready\"".equals(result);
                    if (!ready && !"\"error\"".equals(result)) {
                        cover.postDelayed(this, 200);
                        return;
                    }
                    // A web error has its own recovery controls but needs no native privileges.
                    cancelProbe();
                    cover.removeCallbacks(timeout);
                    cover.setVisibility(View.GONE);
                    w.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
                    if (ready && settingsPort == null) installSettingsPort(w);
                    w.requestFocus();
                });
            }
        };
        startupProbe.run();
    }

    private void cancelProbe() {
        if (startupProbe != null) cover.removeCallbacks(startupProbe);
        startupProbe = null;
    }

    private void fail(String why) {
        if (failed || isDestroyed()) return;
        failed = true;
        cancelProbe();
        closeSettingsPort();
        if (game != null) game.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        cover.removeCallbacks(timeout);
        cover.setVisibility(View.VISIBLE);
        loading.setVisibility(View.GONE);
        message.setText(why);
        retry.setVisibility(View.VISIBLE);
    }

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }

    private void setUpCover(FrameLayout root) {
        cover = new ScrollView(this);
        cover.setFillViewport(true);
        GradientDrawable sky = new GradientDrawable();
        sky.setGradientType(GradientDrawable.RADIAL_GRADIENT);
        sky.setGradientCenter(0.5f, 0.4f);
        sky.setColors(new int[]{0xff1a4052, INK});
        sky.setGradientRadius(dp(300));
        cover.setBackground(sky);
        root.addView(cover);
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setGravity(Gravity.CENTER);
        content.setPadding(dp(20), dp(12), dp(20), dp(12));
        cover.addView(content);
        ImageView crest = new ImageView(this);
        crest.setImageResource(R.drawable.crest);
        crest.setOutlineProvider(new ViewOutlineProvider() {
            @Override public void getOutline(View view, Outline outline) {
                outline.setOval(0, 0, view.getWidth(), view.getHeight());
            }
        });
        crest.setClipToOutline(true);
        content.addView(crest, dp(112), dp(112));
        TextView heading = new TextView(this);
        heading.setText("VELTHRAIN");
        heading.setTextColor(GOLD);
        heading.setTextSize(28);
        heading.setLetterSpacing(0.13f);
        heading.setGravity(Gravity.CENTER);
        heading.setPadding(0, dp(12), 0, dp(8));
        content.addView(heading);
        loading = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        loading.setIndeterminate(false);
        loading.setMax(100);
        content.addView(loading, dp(218), dp(10));
        message = new TextView(this);
        message.setGravity(Gravity.CENTER);
        message.setTextSize(16);
        message.setTypeface(android.graphics.Typeface.SANS_SERIF);
        message.setTextColor(Color.rgb(205, 218, 227));
        message.setPadding(0, dp(8), 0, dp(12));
        content.addView(message);
        retry = new Button(this, null, android.R.attr.buttonStyle);
        retry.setText("Reconnect");
        retry.setTextColor(INK);
        retry.setBackgroundTintList(android.content.res.ColorStateList.valueOf(GOLD));
        retry.setPadding(dp(24), 0, dp(24), 0);
        retry.setOnClickListener(v -> connect());
        content.addView(retry);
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

    // Transfer a dedicated port to the exact top-level game document. No Android
    // classes or arbitrary method names are exposed to page JavaScript.
    private void installSettingsPort(WebView web) {
        String ticket = UUID.randomUUID().toString();
        WebMessagePort[] ports = web.createWebMessageChannel();
        settingsPort = ports[0];
        settingsPort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                if (ports[0] != settingsPort || game != web || failed || !GAME.equals(web.getUrl())) return;
                String command = message.getData();
                if (command == null || command.length() > 48) return;
                if ("sync".equals(command)) syncSettings();
                else if (command.startsWith("prefs:")) {
                    if (device.update(command)) device.save(prefs);
                } else if (sheet == null && hasWindowFocus() && game.isShown()) {
                    if ("settings".equals(command)) {
                        sheet = device.dialog(GameActivity.this, () -> {
                            device.save(prefs);
                            syncSettings();
                        });
                        sheet.setOnDismissListener(dialog -> { if (dialog == sheet) sheet = null; });
                        sheet.show();
                    } else haptic(command);
                }
            }
        });
        web.evaluateJavascript("window.addEventListener('message', function receive(e) {" +
            "if(e.data!=='" + ticket + "' || e.ports.length!==1) return;" +
            "window.removeEventListener('message',receive);" +
            "if(location.href!=='" + GAME + "' || window!==window.top) return;" +
            "const port=e.ports[0];" +
            "Object.defineProperty(window,'VelthrainNative',{value(command){" +
                "if(typeof command==='string' && command.length<=48) port.postMessage(command)" +
            "}});" +
            "port.onmessage=event=>window.dispatchEvent(new CustomEvent('dd-native-settings'," +
                "{detail:JSON.parse(event.data)}));" +
            "port.postMessage('sync')" +
            "})", ignored -> {
                if (settingsPort == ports[0] && game == web && GAME.equals(web.getUrl()))
                    web.postWebMessage(new WebMessage(ticket, new WebMessagePort[]{ports[1]}), Uri.parse(ORIGIN));
                else ports[1].close();
            });
    }

    private void syncSettings() {
        if (settingsPort != null && game != null && GAME.equals(game.getUrl()))
            settingsPort.postMessage(new WebMessage(device.asJson()));
    }

    private void closeSettingsPort() {
        if (sheet != null) { sheet.dismiss(); sheet = null; }
        if (settingsPort != null) { settingsPort.close(); settingsPort = null; }
    }

    private void haptic(String command) {
        long now = SystemClock.elapsedRealtime();
        if (!device.haptics || now - lastHaptic < 120) return;
        int effect;
        switch (command) {
            case "cast": effect = HapticFeedbackConstants.CLOCK_TICK; break;
            case "hit": effect = HapticFeedbackConstants.VIRTUAL_KEY; break;
            case "hurt": effect = HapticFeedbackConstants.LONG_PRESS; break;
            case "level": effect = Build.VERSION.SDK_INT >= 30
                    ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.LONG_PRESS; break;
            default: return;
        }
        lastHaptic = now;
        game.performHapticFeedback(effect);
    }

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
                    if (!"velthrain".equals(data.getString("game")) || data.getInt("version") != 1
                            || !code.matches("[A-Z]{5}") || !data.getString("token").matches("[A-Za-z0-9_-]{43}"))
                        throw new Exception();
                    pendingExport = raw.getBytes(StandardCharsets.UTF_8);
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                        .putExtra(Intent.EXTRA_TITLE, "Velthrain-" + code + ".mage.json"), SAVE);
                } catch (Exception e) { exportError(); }
            }
        });
        String ticket = UUID.randomUUID().toString();
        game.evaluateJavascript("window.addEventListener('message', async function receive(e) {" +
                "if(e.data!=='" + ticket + "' || e.ports.length!==1) return;" +
                "window.removeEventListener('message',receive); try {" +
                "const r=await fetch(" + JSONObject.quote(url) + "); e.ports[0].postMessage(await r.text())" +
                "}catch{ e.ports[0].postMessage('') } })",
            r -> { if (game != null && GAME.equals(game.getUrl()) && exportPort == ports[0]) game.postWebMessage(
                    new WebMessage(ticket, new WebMessagePort[]{ports[1]}), Uri.parse(ORIGIN)); });
        cover.postDelayed(() -> {
            if (exportPort == ports[0]) { exportPort.close(); exportPort = null; exportError(); }
        }, 5000);
    }
    private void openExternal(Intent intent) {
        try {
            startActivity(intent);
        } catch (android.content.ActivityNotFoundException | SecurityException unavailable) {
            Toast.makeText(this, "No app can open this link.", Toast.LENGTH_LONG).show();
        }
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
        cancelProbe();
        cover.removeCallbacks(timeout);
        closeSettingsPort();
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
