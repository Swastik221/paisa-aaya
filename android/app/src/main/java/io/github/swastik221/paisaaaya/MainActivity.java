package io.github.swastik221.paisaaaya;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.DocumentsContract;
import android.speech.RecognizerIntent;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Map;
import org.json.JSONObject;

/** Shows the pages packed inside the app, and lends them the phone's speech, files, printing and reminders. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net"; // reserved by Google for packed pages
    private static final String START = "https://" + HOST + "/app.html";
    private static final int SPEECH = 1, SAVE = 2, OPEN = 3, NOTIFY = 4;
    private static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css",
            "svg", "image/svg+xml", "png", "image/png", "ttf", "font/ttf", "txt", "text/plain");

    private WebView web;
    private String toSave;
    private ValueCallback<Uri[]> toOpen;

    @Override
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"}) // only the app's own pages can load
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setBackgroundColor(getColor(R.color.page));
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Files());
        web.addJavascriptInterface(new Phone(), "android");
        setContentView(framed(web));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        if (state == null || web.restoreState(state) == null) web.loadUrl(START + hash(getIntent()));
    }

    /** Keeps the page clear of the status bar, the navigation bar and the keyboard. */
    private View framed(WebView page) {
        LinearLayout frame = new LinearLayout(this);
        frame.setOrientation(LinearLayout.VERTICAL);
        View top = new View(this), bottom = new View(this);
        top.setBackgroundColor(getColor(R.color.yellow));
        bottom.setBackgroundColor(getColor(R.color.page));
        int wide = LinearLayout.LayoutParams.MATCH_PARENT;
        frame.addView(top, wide, 0);
        frame.addView(page, new LinearLayout.LayoutParams(wide, 0, 1));
        frame.addView(bottom, wide, 0);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                height(top, bars.top);
                height(bottom, bars.bottom);
                v.setPadding(bars.left, 0, bars.right, 0);
                return WindowInsets.CONSUMED;
            });
        }
        return frame;
    }

    private static void height(View view, int pixels) {
        if (view.getLayoutParams().height == pixels) return;
        view.getLayoutParams().height = pixels;
        view.requestLayout();
    }

    /** The buyer a reminder is about. Any app can start this screen, so only a plain id is accepted. */
    private static String hash(Intent intent) {
        String id = intent.getStringExtra(Reminders.BUYER);
        return id != null && id.matches("[0-9A-Za-z-]{1,64}") ? "#/buyer/" + id : "";
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String hash = hash(intent);
        if (!hash.isEmpty()) run("document.querySelector('dialog[open]')?.close(); location.hash = " + JSONObject.quote(hash));
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    @SuppressLint("GestureBackNavigation") // phones before Android 13
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        back();
    }

    /** Back closes an open box first, then goes back a page, then leaves the app. */
    private void back() {
        web.evaluateJavascript("(() => { const box = document.querySelector('dialog[open]'); box?.close(); return !!box; })()", closed -> {
            if ("true".equals(closed)) return;
            if (web.canGoBack()) web.goBack();
            else finish();
        });
    }

    private void run(String script) {
        web.evaluateJavascript(script, null);
    }

    private void say(int words) {
        Toast.makeText(this, words, Toast.LENGTH_LONG).show();
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == SPEECH) {
            ArrayList<String> heard = result == RESULT_OK && data != null ? data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
            heard(heard == null || heard.isEmpty() ? "" : heard.get(0));
        } else if (request == OPEN && toOpen != null) {
            toOpen.onReceiveValue(uri == null ? null : new Uri[] {uri});
            toOpen = null;
        } else if (request == SAVE && uri != null) {
            try (OutputStream out = toSave == null ? null : getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException("Nothing to write");
                out.write(toSave.getBytes(StandardCharsets.UTF_8));
            } catch (IOException | RuntimeException e) {
                // An empty file would look like a good backup, so remove it.
                try { DocumentsContract.deleteDocument(getContentResolver(), uri); } catch (IOException | RuntimeException ignored) { }
                say(R.string.not_saved);
            }
            toSave = null;
        }
    }

    private void heard(String words) {
        run("phone.heard(" + JSONObject.quote(words) + ")");
    }

    /** Serves the packed pages, and hands every outside link to the phone. */
    private final class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String path = url.getPath() == null || url.getPath().equals("/") ? "index.html" : url.getPath().substring(1);
            if (HOST.equals(url.getHost()) && path.matches("[A-Za-z0-9_-]+([./][A-Za-z0-9_-]+)*")) {
                String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
                try {
                    if (type != null) return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, getAssets().open("site/" + path));
                } catch (IOException missing) { /* answered below */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Map.of(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (HOST.equals(url.getHost())) return false;
            if ("https".equals(url.getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, url)); } catch (ActivityNotFoundException e) { say(R.string.no_app); }
            }
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate(); // the book is already saved, so start the page again
            return true;
        }
    }

    private final class Files extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> done, FileChooserParams wanted) {
            if (toOpen != null) toOpen.onReceiveValue(null);
            toOpen = done;
            try {
                // Phones disagree on what type a CSV file is, so show everything.
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN);
            } catch (ActivityNotFoundException e) {
                toOpen = null;
                say(R.string.no_app);
                return false;
            }
            return true;
        }
    }

    /** What the pages may ask of the phone. Called from the page, off the main thread. */
    private final class Phone {
        @JavascriptInterface
        public void listen(String language) {
            runOnUiThread(() -> {
                Intent ask = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, language);
                try { startActivityForResult(ask, SPEECH); } catch (ActivityNotFoundException | SecurityException e) { heard(""); }
            });
        }

        @JavascriptInterface
        public void save(String name, String text) {
            runOnUiThread(() -> {
                toSave = text;
                Intent pick = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(pick, SAVE); } catch (ActivityNotFoundException e) { say(R.string.not_saved); }
            });
        }

        @JavascriptInterface
        public void print(String title) {
            runOnUiThread(() -> getSystemService(PrintManager.class)
                    .print(title, web.createPrintDocumentAdapter(title), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()));
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("", text)));
        }

        @JavascriptInterface
        public void remind(String list) {
            runOnUiThread(() -> {
                boolean any = Reminders.save(MainActivity.this, list);
                if (any && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && Reminders.firstAsk(MainActivity.this)
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, NOTIFY);
                }
            });
        }
    }
}
