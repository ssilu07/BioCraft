package com.royals.biocraft;

import android.app.Activity;
import androidx.annotation.NonNull;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@CapacitorPlugin(name = "BillingPlugin")
public class BillingPlugin extends Plugin {

    private BillingClient billingClient;
    private boolean isConnected = false;
    private PluginCall pendingPurchaseCall = null;
    private final Map<String, ProductDetails> cachedProducts = new HashMap<>();

    @Override
    public void load() {
        super.load();
        initBillingClient();
    }

    private void initBillingClient() {
        if (billingClient != null) return;
        billingClient = BillingClient.newBuilder(getContext())
            .setListener((billingResult, purchases) -> {
                if (pendingPurchaseCall == null) return;
                PluginCall call = pendingPurchaseCall;
                pendingPurchaseCall = null;

                int code = billingResult.getResponseCode();
                if (code == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
                    Purchase purchase = purchases.get(0);
                    if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                        acknowledgeIfNeeded(purchase);
                        JSObject res = new JSObject();
                        res.put("purchased", true);
                        res.put("productId", purchase.getProducts().isEmpty() ? "" : purchase.getProducts().get(0));
                        res.put("purchaseToken", purchase.getPurchaseToken());
                        call.resolve(res);
                    } else if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                        JSObject res = new JSObject();
                        res.put("purchased", false);
                        res.put("pending", true);
                        call.resolve(res);
                    } else {
                        call.reject("Purchase not completed");
                    }
                } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
                    call.reject("USER_CANCELED");
                } else {
                    call.reject("Billing error (" + code + "): " + billingResult.getDebugMessage());
                }
            })
            .enablePendingPurchases(
                PendingPurchasesParams.newBuilder()
                    .enableOneTimeProducts()
                    .enablePrepaidPlans()
                    .build()
            )
            .build();
    }

    private void ensureConnected(Runnable onConnected, PluginCall failCall) {
        initBillingClient();
        if (isConnected && billingClient.isReady()) {
            onConnected.run();
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult billingResult) {
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    isConnected = true;
                    onConnected.run();
                } else {
                    isConnected = false;
                    if (failCall != null) {
                        failCall.reject("Billing setup failed: " + billingResult.getDebugMessage());
                    }
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                isConnected = false;
            }
        });
    }

    private void acknowledgeIfNeeded(Purchase purchase) {
        if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED && !purchase.isAcknowledged()) {
            AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchase.getPurchaseToken())
                .build();
            billingClient.acknowledgePurchase(params, billingResult -> {
                // Acknowledged asynchronously
            });
        }
    }

    @PluginMethod
    public void querySubscriptions(PluginCall call) {
        JSArray idsArray = call.getArray("productIds");
        if (idsArray == null || idsArray.length() == 0) {
            call.reject("productIds array is required");
            return;
        }

        List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
        try {
            for (int i = 0; i < idsArray.length(); i++) {
                String id = idsArray.getString(i);
                productList.add(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(id)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build()
                );
            }
        } catch (Exception e) {
            call.reject("Invalid productIds: " + e.getMessage());
            return;
        }

        ensureConnected(() -> {
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList)
                .build();
            billingClient.queryProductDetailsAsync(params, (billingResult, queryResult) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Query failed: " + billingResult.getDebugMessage());
                    return;
                }
                List<ProductDetails> productDetailsList = queryResult.getProductDetailsList();
                JSArray items = new JSArray();
                for (ProductDetails pd : productDetailsList) {
                    cachedProducts.put(pd.getProductId(), pd);
                    JSObject obj = new JSObject();
                    obj.put("productId", pd.getProductId());
                    obj.put("title", pd.getTitle());
                    obj.put("description", pd.getDescription());

                    List<ProductDetails.SubscriptionOfferDetails> offers = pd.getSubscriptionOfferDetails();
                    if (offers != null && !offers.isEmpty()) {
                        ProductDetails.SubscriptionOfferDetails firstOffer = offers.get(0);
                        obj.put("offerToken", firstOffer.getOfferToken());
                        List<ProductDetails.PricingPhase> phases = firstOffer.getPricingPhases().getPricingPhaseList();
                        if (!phases.isEmpty()) {
                            ProductDetails.PricingPhase phase = phases.get(phases.size() - 1);
                            obj.put("formattedPrice", phase.getFormattedPrice());
                            obj.put("billingPeriod", phase.getBillingPeriod());
                        }
                    }
                    items.put(obj);
                }
                JSObject result = new JSObject();
                result.put("products", items);
                call.resolve(result);
            });
        }, call);
    }

    @PluginMethod
    public void purchaseSubscription(PluginCall call) {
        String productId = call.getString("productId");
        String offerToken = call.getString("offerToken");
        if (productId == null || productId.isEmpty()) {
            call.reject("productId is required");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }

        ensureConnected(() -> {
            ProductDetails cached = cachedProducts.get(productId);
            if (cached != null) {
                launchBillingFlow(activity, cached, offerToken, call);
            } else {
                List<QueryProductDetailsParams.Product> list = new ArrayList<>();
                list.add(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(productId)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build()
                );
                billingClient.queryProductDetailsAsync(
                    QueryProductDetailsParams.newBuilder().setProductList(list).build(),
                    (result, queryResult) -> {
                        List<ProductDetails> detailsList = queryResult != null ? queryResult.getProductDetailsList() : null;
                        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK
                            && detailsList != null && !detailsList.isEmpty()) {
                            ProductDetails pd = detailsList.get(0);
                            cachedProducts.put(pd.getProductId(), pd);
                            launchBillingFlow(activity, pd, offerToken, call);
                        } else {
                            call.reject("Subscription product not found in Play Console: " + productId);
                        }
                    }
                );
            }
        }, call);
    }

    private void launchBillingFlow(
        Activity activity,
        ProductDetails pd,
        String offerToken,
        PluginCall call
    ) {
        String resolvedOfferToken = offerToken;
        if ((resolvedOfferToken == null || resolvedOfferToken.isEmpty())
            && pd.getSubscriptionOfferDetails() != null
            && !pd.getSubscriptionOfferDetails().isEmpty()) {
            resolvedOfferToken = pd.getSubscriptionOfferDetails().get(0).getOfferToken();
        }

        if (resolvedOfferToken == null || resolvedOfferToken.isEmpty()) {
            call.reject("No subscription offer token available for " + pd.getProductId());
            return;
        }

        BillingFlowParams.ProductDetailsParams productDetailsParams =
            BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(pd)
                .setOfferToken(resolvedOfferToken)
                .build();

        List<BillingFlowParams.ProductDetailsParams> paramsList = new ArrayList<>();
        paramsList.add(productDetailsParams);

        BillingFlowParams flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(paramsList)
            .build();

        pendingPurchaseCall = call;
        activity.runOnUiThread(() -> {
            BillingResult launchResult = billingClient.launchBillingFlow(activity, flowParams);
            if (launchResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                if (pendingPurchaseCall == call) {
                    pendingPurchaseCall = null;
                    call.reject("Failed to launch Play Billing: " + launchResult.getDebugMessage());
                }
            }
        });
    }

    @PluginMethod
    public void queryInAppProducts(PluginCall call) {
        JSArray idsArray = call.getArray("productIds");
        if (idsArray == null || idsArray.length() == 0) {
            call.reject("productIds array is required");
            return;
        }

        List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
        try {
            for (int i = 0; i < idsArray.length(); i++) {
                String id = idsArray.getString(i);
                productList.add(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(id)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build()
                );
            }
        } catch (Exception e) {
            call.reject("Invalid productIds: " + e.getMessage());
            return;
        }

        ensureConnected(() -> {
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList)
                .build();
            billingClient.queryProductDetailsAsync(params, (billingResult, queryResult) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Query failed: " + billingResult.getDebugMessage());
                    return;
                }
                List<ProductDetails> productDetailsList = queryResult.getProductDetailsList();
                JSArray items = new JSArray();
                for (ProductDetails pd : productDetailsList) {
                    cachedProducts.put(pd.getProductId(), pd);
                    JSObject obj = new JSObject();
                    obj.put("productId", pd.getProductId());
                    obj.put("title", pd.getTitle());
                    obj.put("description", pd.getDescription());
                    obj.put("productType", "inapp");

                    ProductDetails.OneTimePurchaseOfferDetails otp = pd.getOneTimePurchaseOfferDetails();
                    if (otp != null) {
                        obj.put("formattedPrice", otp.getFormattedPrice());
                    }
                    items.put(obj);
                }
                JSObject result = new JSObject();
                result.put("products", items);
                call.resolve(result);
            });
        }, call);
    }

    @PluginMethod
    public void purchaseInApp(PluginCall call) {
        String productId = call.getString("productId");
        if (productId == null || productId.isEmpty()) {
            call.reject("productId is required");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }

        ensureConnected(() -> {
            ProductDetails cached = cachedProducts.get(productId);
            if (cached != null) {
                launchInAppFlow(activity, cached, call);
            } else {
                List<QueryProductDetailsParams.Product> list = new ArrayList<>();
                list.add(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(productId)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build()
                );
                billingClient.queryProductDetailsAsync(
                    QueryProductDetailsParams.newBuilder().setProductList(list).build(),
                    (result, queryResult) -> {
                        List<ProductDetails> detailsList = queryResult != null ? queryResult.getProductDetailsList() : null;
                        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK
                            && detailsList != null && !detailsList.isEmpty()) {
                            ProductDetails pd = detailsList.get(0);
                            cachedProducts.put(pd.getProductId(), pd);
                            launchInAppFlow(activity, pd, call);
                        } else {
                            call.reject("In-app product not found in Play Console: " + productId);
                        }
                    }
                );
            }
        }, call);
    }

    private void launchInAppFlow(Activity activity, ProductDetails pd, PluginCall call) {
        BillingFlowParams.ProductDetailsParams productDetailsParams =
            BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(pd)
                .build();

        List<BillingFlowParams.ProductDetailsParams> paramsList = new ArrayList<>();
        paramsList.add(productDetailsParams);

        BillingFlowParams flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(paramsList)
            .build();

        pendingPurchaseCall = call;
        activity.runOnUiThread(() -> {
            BillingResult launchResult = billingClient.launchBillingFlow(activity, flowParams);
            if (launchResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                if (pendingPurchaseCall == call) {
                    pendingPurchaseCall = null;
                    call.reject("Failed to launch Play Billing: " + launchResult.getDebugMessage());
                }
            }
        });
    }

    @PluginMethod
    public void checkSubscriptions(PluginCall call) {
        ensureConnected(() -> {
            QueryPurchasesParams subsParams = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.SUBS)
                .build();
            billingClient.queryPurchasesAsync(subsParams, (subsResult, subsPurchases) -> {
                JSArray activeIds = new JSArray();
                boolean hasSubsPro = false;
                if (subsResult.getResponseCode() == BillingClient.BillingResponseCode.OK && subsPurchases != null) {
                    for (Purchase purchase : subsPurchases) {
                        if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                            hasSubsPro = true;
                            acknowledgeIfNeeded(purchase);
                            for (String pid : purchase.getProducts()) {
                                activeIds.put(pid);
                            }
                        }
                    }
                }

                final boolean finalHasSubsPro = hasSubsPro;
                QueryPurchasesParams inAppParams = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build();
                billingClient.queryPurchasesAsync(inAppParams, (inAppResult, inAppPurchases) -> {
                    boolean hasInAppPro = false;
                    if (inAppResult.getResponseCode() == BillingClient.BillingResponseCode.OK && inAppPurchases != null) {
                        for (Purchase purchase : inAppPurchases) {
                            if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                                hasInAppPro = true;
                                acknowledgeIfNeeded(purchase);
                                for (String pid : purchase.getProducts()) {
                                    activeIds.put(pid);
                                }
                            }
                        }
                    }
                    JSObject res = new JSObject();
                    res.put("isPro", finalHasSubsPro || hasInAppPro);
                    res.put("activeSubscriptions", activeIds);
                    call.resolve(res);
                });
            });
        }, call);
    }

    @Override
    protected void handleOnDestroy() {
        if (billingClient != null) {
            billingClient.endConnection();
            billingClient = null;
        }
        isConnected = false;
        super.handleOnDestroy();
    }
}
