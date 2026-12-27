package com.royals.biocraft;

import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int APP_BG_COLOR = Color.parseColor("#030712");

    private void applyDarkBackground() {
        getWindow().setBackgroundDrawable(new ColorDrawable(APP_BG_COLOR));
        getWindow().getDecorView().setBackgroundColor(APP_BG_COLOR);
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setBackgroundColor(APP_BG_COLOR);
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BillingPlugin.class);
        registerPlugin(BannerDockPlugin.class);
        super.onCreate(savedInstanceState);
        applyDarkBackground();

        if (getBridge() != null && getBridge().getWebView() != null) {
            final boolean isDebuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
            getBridge().getWebView().addJavascriptInterface(new Object() {
                @JavascriptInterface
                public boolean isDebug() {
                    return isDebuggable;
                }
            }, "AndroidBuildInfo");
        }

        // Route Android hardware Back button to close the topmost open web modal first.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || getBridge().getWebView() == null) {
                    moveTaskToBack(true);
                    return;
                }
                getBridge().getWebView().evaluateJavascript(
                    "(function(){ return window.__biocraftHandleBack ? window.__biocraftHandleBack() : false; })()",
                    result -> {
                        if (!"true".equals(result)) {
                            moveTaskToBack(true);
                        }
                    }
                );
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        applyDarkBackground();
    }
}
