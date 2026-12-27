package com.royals.biocraft;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import androidx.annotation.NonNull;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.LoadAdError;

/**
 * Dedicated non-overlapping Android AdMob Banner Dock plugin for BioCraft.
 *
 * Stacks the Capacitor WebView container (weight = 1) strictly ABOVE a dedicated
 * opaque banner container inside a native vertical LinearLayout so Google-served
 * banner ads can NEVER overlap or obscure the 3D microscope canvas, HUD controls,
 * Lab Hub cards, modals, or Android system navigation bars.
 */
@CapacitorPlugin(name = "BannerDock")
public class BannerDockPlugin extends Plugin {

    private static final String TEST_BANNER_AD_UNIT_ID = "ca-app-pub-3940256099942544/6300978111";

    private static final int DARK_BG_COLOR = Color.parseColor("#030712");
    private static final int DARK_DIVIDER_COLOR = Color.parseColor("#1e293b");
    private static final int LIGHT_BG_COLOR = Color.parseColor("#f8fafc");
    private static final int LIGHT_DIVIDER_COLOR = Color.parseColor("#cbd5e1");

    private LinearLayout hostLayout;
    private View webContainer;
    private LinearLayout bannerContainer;
    private View dividerView;
    private AdView bannerView;

    private String currentAdUnitId;
    private int lastOrientation = Configuration.ORIENTATION_UNDEFINED;
    private int lastHorizontalCutoutPx = 0;
    private int lastBarsLeft = 0;
    private int lastBarsRight = 0;
    private int lastBarsBottom = 0;
    private boolean bannerRequestedVisible = false;
    private boolean bannerLoaded = false;
    private boolean isLoadingBanner = false;
    private boolean imeVisible = false;
    private boolean isDarkTheme = true;

    @Override
    public void load() {
        super.load();
        Activity activity = liveActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                Activity live = liveActivity();
                if (live != null) {
                    ensureBannerHost(live);
                }
            });
        }
    }

    private boolean isDebugBuild(Activity activity) {
        return (activity.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
    }

    private Activity liveActivity() {
        Activity activity = getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) {
            return null;
        }
        return activity;
    }

    private int dpToPx(Activity activity, int dp) {
        return Math.round(dp * activity.getResources().getDisplayMetrics().density);
    }

    private int computeAdaptiveWidthDp(Activity activity) {
        DisplayMetrics metrics = activity.getResources().getDisplayMetrics();
        int availableWidthPx = metrics.widthPixels;
        if (hostLayout != null && hostLayout.getWidth() > 0 && hostLayout.getWidth() <= metrics.widthPixels) {
            availableWidthPx = hostLayout.getWidth();
        }
        int usablePx = Math.max(1, availableWidthPx - lastHorizontalCutoutPx);
        return Math.max(1, Math.round(usablePx / metrics.density));
    }

    private void applyThemeColors() {
        int bgColor = isDarkTheme ? DARK_BG_COLOR : LIGHT_BG_COLOR;
        int divColor = isDarkTheme ? DARK_DIVIDER_COLOR : LIGHT_DIVIDER_COLOR;
        if (hostLayout != null) {
            hostLayout.setBackgroundColor(bgColor);
        }
        if (bannerContainer != null) {
            bannerContainer.setBackgroundColor(bgColor);
        }
        if (dividerView != null) {
            dividerView.setBackgroundColor(divColor);
        }
    }

    private void ensureBannerHost(Activity activity) {
        if (hostLayout != null && bannerContainer != null) {
            return;
        }

        ViewGroup rootView = activity.findViewById(android.R.id.content);
        if (rootView == null || rootView.getChildCount() == 0) {
            return;
        }

        webContainer = rootView.getChildAt(0);
        rootView.removeView(webContainer);

        hostLayout = new LinearLayout(activity);
        hostLayout.setOrientation(LinearLayout.VERTICAL);

        LinearLayout.LayoutParams webParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            0,
            1f
        );

        bannerContainer = new LinearLayout(activity);
        bannerContainer.setOrientation(LinearLayout.VERTICAL);
        bannerContainer.setGravity(Gravity.CENTER_HORIZONTAL);
        bannerContainer.setVisibility(View.GONE);
        bannerContainer.setPadding(0, 0, 0, dpToPx(activity, 4));

        // Crisp 1dp divider clearly separating app content from the AdMob banner
        dividerView = new View(activity);
        LinearLayout.LayoutParams dividerParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            Math.max(1, dpToPx(activity, 1))
        );
        bannerContainer.addView(dividerView, dividerParams);

        LinearLayout.LayoutParams bannerParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );

        hostLayout.addView(webContainer, webParams);
        hostLayout.addView(bannerContainer, bannerParams);

        applyThemeColors();

        rootView.addView(
            hostLayout,
            new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );

        lastOrientation = activity.getResources().getConfiguration().orientation;

        // Keep banner strictly above system navigation / gesture bars, hide while soft
        // keyboard (IME) is open, and trim the consumed bottom inset before forwarding
        // insets to the WebView so CSS safe-area never double-pads.
        ViewCompat.setOnApplyWindowInsetsListener(hostLayout, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());

            lastHorizontalCutoutPx = bars.left + bars.right;
            lastBarsLeft = bars.left;
            lastBarsRight = bars.right;
            lastBarsBottom = bars.bottom;
            imeVisible = ime.bottom > 0;

            boolean shouldShowBanner = bannerRequestedVisible && bannerLoaded && !imeVisible;
            if (bannerContainer != null) {
                int targetVis = shouldShowBanner ? View.VISIBLE : View.GONE;
                if (bannerContainer.getVisibility() != targetVis) {
                    bannerContainer.setVisibility(targetVis);
                }
            }

            if (shouldShowBanner && bannerContainer != null) {
                int padBottom = bars.bottom + dpToPx(activity, 4);
                bannerContainer.setPadding(bars.left, 0, bars.right, padBottom);

                Insets sysBars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                Insets trimmedSysBars = Insets.of(sysBars.left, sysBars.top, sysBars.right, 0);

                Insets navBars = windowInsets.getInsets(WindowInsetsCompat.Type.navigationBars());
                Insets trimmedNavBars = Insets.of(navBars.left, navBars.top, navBars.right, 0);

                Insets cutout = windowInsets.getInsets(WindowInsetsCompat.Type.displayCutout());
                Insets trimmedCutout = Insets.of(cutout.left, cutout.top, cutout.right, 0);

                WindowInsetsCompat forwarded = new WindowInsetsCompat.Builder(windowInsets)
                    .setInsets(WindowInsetsCompat.Type.systemBars(), trimmedSysBars)
                    .setInsets(WindowInsetsCompat.Type.navigationBars(), trimmedNavBars)
                    .setInsets(WindowInsetsCompat.Type.displayCutout(), trimmedCutout)
                    .build();

                if (webContainer != null) {
                    ViewCompat.dispatchApplyWindowInsets(webContainer, forwarded);
                }
                // Return zeroed insets instead of WindowInsetsCompat.CONSUMED to avoid
                // Chromium WebView safe-area recalculation bug (crbug.com/461332423).
                return new WindowInsetsCompat.Builder(windowInsets)
                    .setInsets(
                        WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout(),
                        Insets.of(0, 0, 0, 0)
                    )
                    .build();
            }

            if (webContainer != null) {
                ViewCompat.dispatchApplyWindowInsets(webContainer, windowInsets);
            }
            return new WindowInsetsCompat.Builder(windowInsets)
                .setInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout(),
                    Insets.of(0, 0, 0, 0)
                )
                .build();
        });

        ViewCompat.requestApplyInsets(hostLayout);
    }

    private void updateBannerVisibility() {
        if (bannerContainer == null || hostLayout == null) {
            return;
        }
        Activity activity = liveActivity();
        boolean shouldShow = bannerRequestedVisible && bannerLoaded && !imeVisible;
        if (shouldShow && activity != null) {
            bannerContainer.setPadding(
                lastBarsLeft,
                0,
                lastBarsRight,
                lastBarsBottom + dpToPx(activity, 4)
            );
        }
        int targetVisibility = shouldShow ? View.VISIBLE : View.GONE;
        if (bannerContainer.getVisibility() != targetVisibility) {
            bannerContainer.setVisibility(targetVisibility);
            ViewCompat.requestApplyInsets(hostLayout);
        }
    }

    private void destroyCurrentAdView() {
        if (bannerView != null) {
            if (bannerContainer != null) {
                bannerContainer.removeView(bannerView);
            }
            bannerView.setAdListener(null);
            bannerView.destroy();
            bannerView = null;
        }
        bannerLoaded = false;
        isLoadingBanner = false;
        updateBannerVisibility();
    }

    private void createAndLoadBanner(Activity activity, String resolvedAdUnitId) {
        if (bannerContainer == null) {
            return;
        }

        destroyCurrentAdView();

        int widthDp = computeAdaptiveWidthDp(activity);
        AdSize adaptiveSize = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, widthDp);

        final AdView adView = new AdView(activity);
        adView.setAdSize(adaptiveSize);
        adView.setAdUnitId(resolvedAdUnitId);

        adView.setAdListener(new AdListener() {
            @Override
            public void onAdLoaded() {
                if (adView != bannerView) {
                    return;
                }
                isLoadingBanner = false;
                bannerLoaded = true;
                updateBannerVisibility();

                JSObject payload = new JSObject();
                payload.put("docked", true);
                payload.put("widthDp", adaptiveSize.getWidth());
                payload.put("heightDp", adaptiveSize.getHeight());
                notifyListeners("bannerLoaded", payload);
            }

            @Override
            public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                if (adView != bannerView) {
                    return;
                }
                isLoadingBanner = false;
                bannerLoaded = false;
                // Collapse container immediately so zero blank strip remains on failure
                updateBannerVisibility();

                JSObject payload = new JSObject();
                payload.put("code", loadAdError.getCode());
                payload.put("message", loadAdError.getMessage());
                notifyListeners("bannerFailed", payload);
            }
        });

        LinearLayout.LayoutParams adParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        adParams.gravity = Gravity.CENTER_HORIZONTAL;
        int vertMargin = dpToPx(activity, 4);
        adParams.topMargin = vertMargin;
        adParams.bottomMargin = vertMargin;

        bannerContainer.addView(adView, adParams);
        bannerView = adView;
        isLoadingBanner = true;

        adView.loadAd(new AdRequest.Builder().build());
    }

    @PluginMethod
    public void showBanner(PluginCall call) {
        Activity activity = liveActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }

        String requestedId = call.getString("adId", "");
        boolean isTesting = Boolean.TRUE.equals(call.getBoolean("isTesting", false));
        final String resolvedId = (isDebugBuild(activity) || isTesting || requestedId == null || requestedId.isEmpty())
            ? TEST_BANNER_AD_UNIT_ID
            : requestedId;

        activity.runOnUiThread(() -> {
            bannerRequestedVisible = true;
            currentAdUnitId = resolvedId;
            ensureBannerHost(activity);

            if (bannerContainer == null) {
                JSObject ret = new JSObject();
                ret.put("docked", false);
                call.resolve(ret);
                return;
            }

            if (bannerView != null) {
                bannerView.resume();
                if (bannerLoaded) {
                    updateBannerVisibility();
                    AdSize size = bannerView.getAdSize();
                    JSObject payload = new JSObject();
                    payload.put("docked", true);
                    payload.put("widthDp", size != null ? size.getWidth() : 0);
                    payload.put("heightDp", size != null ? size.getHeight() : 0);
                    notifyListeners("bannerLoaded", payload);
                } else if (!isLoadingBanner) {
                    isLoadingBanner = true;
                    bannerView.loadAd(new AdRequest.Builder().build());
                }
                JSObject ret = new JSObject();
                ret.put("docked", true);
                call.resolve(ret);
                return;
            }

            createAndLoadBanner(activity, resolvedId);

            JSObject ret = new JSObject();
            ret.put("docked", true);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void hideBanner(PluginCall call) {
        Activity activity = liveActivity();
        if (activity == null) {
            JSObject ret = new JSObject();
            ret.put("hidden", true);
            call.resolve(ret);
            return;
        }

        activity.runOnUiThread(() -> {
            bannerRequestedVisible = false;
            if (bannerView != null) {
                bannerView.pause();
            }
            updateBannerVisibility();

            JSObject payload = new JSObject();
            payload.put("docked", false);
            notifyListeners("bannerHidden", payload);

            JSObject ret = new JSObject();
            ret.put("hidden", true);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void setTheme(PluginCall call) {
        Activity activity = liveActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        String theme = call.getString("theme", "dark");
        final boolean dark = !"light".equalsIgnoreCase(theme);
        activity.runOnUiThread(() -> {
            isDarkTheme = dark;
            applyThemeColors();
            call.resolve();
        });
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        Activity activity = liveActivity();
        if (activity == null || newConfig == null) {
            return;
        }
        if (newConfig.orientation != lastOrientation) {
            lastOrientation = newConfig.orientation;
            if (bannerRequestedVisible && currentAdUnitId != null && hostLayout != null) {
                hostLayout.post(() -> {
                    Activity live = liveActivity();
                    if (live != null && bannerRequestedVisible && currentAdUnitId != null) {
                        createAndLoadBanner(live, currentAdUnitId);
                    }
                });
            }
        }
    }

    @Override
    protected void handleOnPause() {
        if (bannerView != null) {
            bannerView.pause();
        }
        super.handleOnPause();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (bannerView != null) {
            bannerView.resume();
            if (bannerRequestedVisible && bannerLoaded) {
                updateBannerVisibility();
            } else if (bannerRequestedVisible && !bannerLoaded && !isLoadingBanner) {
                isLoadingBanner = true;
                bannerView.loadAd(new AdRequest.Builder().build());
            }
        }
    }

    @Override
    protected void handleOnDestroy() {
        destroyCurrentAdView();
        super.handleOnDestroy();
    }
}
