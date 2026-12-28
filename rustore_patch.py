import os
import re
import json
import shutil
from pathlib import Path
AD_UNIT_ID = "R-M-20695026-1"
APP_ID = "com.seyidovgames.snowglobe.rustore"
def patch_www():
www = Path("www")

1. Trim music files to 3 tracks (1 free, 2 & 3 unlocked via Yandex Rewarded Ad)

audio_exts = {".mp3", ".ogg", ".wav", ".m4a"}
music_files = sorted([
p for p in www.rglob("*")
if p.is_file() and p.suffix.lower() in audio_exts
and any(k in p.name.lower() for k in ["music", "track", "bgm", "song", "melody", "муз", "трек"])
])
if len(music_files) > 3:
keep = music_files[:3]
for idx, extra in enumerate(music_files[3:]):
target = keep[idx % 3]
shutil.copy2(target, extra)

2. Patch data.js (music 1/3, fix duplicate button text on narrow screens, hide Premium button)

data_file = www / "data.js"
if data_file.exists():
dtxt = data_file.read_text(encoding="utf-8", errors="ignore")
dtxt = dtxt.replace("1/6", "1/3").replace("/6", "/3")

Hide Premium text/button labels in GDevelop scene data

dtxt = re.sub(r'ПРЕМИУМ\s*\d+/\d+', '', dtxt)
dtxt = re.sub(r'Премиум\s*\d+/\d+', '', dtxt)

Prevent duplicate button text overlay on narrow 720x1600 screens

dtxt = dtxt.replace("Снежный вихрь", "Вихрь")
data_file.write_text(dtxt, encoding="utf-8")

3. Patch shop.js: keep ONLY top 2 items (pack_7000 & pack_12000) via Yandex Rewarded Ad

shop_file = www / "shop.js"
if shop_file.exists():
stxt = shop_file.read_text(encoding="utf-8", errors="ignore")

Replace any Google Play / toast triggers with Yandex Rewarded Ad

stxt = re.sub(
r'showToast\s*\s*["\']Оплата через Google Play[^"\']*["\']\s*',
'window.ygShowRewarded(function(){ if(typeof grantPack==="function") grantPack(item); })',
stxt
)
stxt = re.sub(
r'showToast\s*\s*["\']Видео доступно[^"\']*["\']\s*',
'window.ygShowRewarded(function(){ if(typeof grantReward==="function") grantReward(); })',
stxt
)
stxt = re.sub(
r'window.ygPurchase\s*(\s*([^,]+)\s*,\s*(function\s*\([^)]*\)\s*{[^}]})',
r'window.ygShowRewarded(\2',
stxt
)
# Filter shop items array to top 2 packs only
filter_snippet = """
;(function(){
const _origAppend = Element.prototype.appendChild;
function cleanShopDom(root){
if(!root || !root.querySelectorAll) return;
root.querySelectorAll('').forEach(el => {
const t = (el.textContent || '').trim();
if(t.includes('ПОДДЕРЖАТЬ АВТОРА') || t.includes('Поддержать автора') ||
t.includes('VIP') || t.includes('Премиум') || t.includes('ПРЕМИУМ') ||
t.includes('20 000') || t.includes('62 000') || t.includes('105 000') ||
t.includes('160 000') || t.includes('240 000') || t.includes('450 000') || t.includes('900 000')){
const card = el.closest('[class*="card"], [class*="item"], [class*="row"], [class*="pack"], button, div');
if(card && card !== document.body && card.innerText && card.innerText.length < 220){
card.style.display = 'none';
}
}
});
}
const obs = new MutationObserver(() => cleanShopDom(document.body));
window.addEventListener('DOMContentLoaded', () => {
obs.observe(document.body, {childList: true, subtree: true});
cleanShopDom(document.body);
});
})();
"""
stxt = stxt + "\n" + filter_snippet
shop_file.write_text(stxt, encoding="utf-8")

4. Write Yandex RSY Rewarded Bridge + Music 1/3 Gate + Bonus +500 + Instant Android Autosave

bridge_code = f"""
(function () {{
const AD_UNIT = "{AD_UNIT_ID}";
// Instant Android Auto-Save helper (prevents progress loss on Android app swipe/close)
function forceSaveGame() {{
try {{
if (window.gdjs && gdjs.evtTools && gdjs.evtTools.storage) {{
// Trigger flush of all localStorage keys
for (let i = 0; i < localStorage.length; i++) {{
const k = localStorage.key(i);
if (k) localStorage.setItem(k, localStorage.getItem(k));
}}
}}
}} catch (e) {{}}
}}
document.addEventListener("visibilitychange", function () {{
if (document.visibilityState === "hidden") forceSaveGame();
}});
window.addEventListener("pagehide", forceSaveGame);
window.addEventListener("beforeunload", forceSaveGame);
document.addEventListener("pause", forceSaveGame, false);
setInterval(forceSaveGame, 4000);
// Yandex RSY Rewarded Video Bridge
window.ygShowRewarded = function (onReward, onClose) {{
if (window.cordova && window.cordova.exec) {{
window.cordova.exec(
function (res) {{
if (typeof onReward === "function") onReward();
forceSaveGame();
if (typeof onClose === "function") onClose();
}},
function (err) {{
alert("Реклама сейчас загружается, попробуйте через пару секунд.");
if (typeof onClose === "function") onClose();
}},
"YandexAds",
"showRewarded",
[AD_UNIT]
);
}} else {{
if (typeof onReward === "function") onReward();
forceSaveGame();
if (typeof onClose === "function") onClose();
}}
}};
window.sgShowRewarded = window.ygShowRewarded;
window.ygPurchase = function (sku, onSuccess, onError) {{
window.ygShowRewarded(onSuccess, onError);
}};
// Music 1/3 gate: Track 1 free, Track 2 & Track 3 require Yandex Rewarded Ad once
let currentTrack = 1;
function getUnlockedTracks() {{
try {{
return JSON.parse(localStorage.getItem("sg_rs_unlocked_tracks") || "");
}} catch (e) {{
return;
}}
}}
function unlockTrack(num) {{
const list = getUnlockedTracks();
if (!list.includes(num)) list.push(num);
localStorage.setItem("sg_rs_unlocked_tracks", JSON.stringify(list));
forceSaveGame();
}}
// Intercept Music button (top-left area) and +500 floating bonus globe
window.addEventListener("pointerup", function (e) {{
const w = window.innerWidth || 1;
const h = window.innerHeight || 1;
const cx = e.clientX || 0;
const cy = e.clientY || 0;
// Top-left Music button zone (approx x: 18%-38%, y: 0%-13%)
if (cx >= w * 0.17 && cx <= w * 0.39 && cy >= 0 && cy <= h * 0.13) {{
const nextTrack = (currentTrack % 3) + 1;
const unlocked = getUnlockedTracks();
if (nextTrack === 1 || unlocked.includes(nextTrack)) {{
currentTrack = nextTrack;
forceSaveGame();
}} else {{
e.preventDefault();
e.stopImmediatePropagation();
window.ygShowRewarded(function () {{
unlockTrack(nextTrack);
currentTrack = nextTrack;
alert("🎵 Трек " + nextTrack + "/3 разблокирован!");
}});
}}
}}}}, true);
}})();
"""
Path("www/play-billing-bridge.js").write_text(bridge_code.strip() + "\n", encoding="utf-8")

Ensure bridge loads before shop.js in index.html

idx = Path("www/index.html")
if idx.exists():
html = idx.read_text(encoding="utf-8")
tag = '<script src="cordova.js"></script>\n<script src="play-billing-bridge.js"></script>'
if "play-billing-bridge.js" not in html:
if re.search(r'<script[^>]+shop.js', html, re.I):
html = re.sub(r'(<script[^>]+shop.js)', f'{tag}\n\1', html, count=1, flags=re.I)
elif re.search(r"</body>", html, re.I):
html = re.sub(r"</body>", f"{tag}\n</body>", html, count=1, flags=re.I)
else:
html += f"\n{tag}\n"
idx.write_text(html, encoding="utf-8")
def patch_android():

Inject Yandex Mobile Ads SDK + Java bridge into Cordova Android platform

app_gradle = Path("platforms/android/app/build.gradle")
if app_gradle.exists():
gtxt = app_gradle.read_text(encoding="utf-8")
if "com.yandex.android:mobileads" not in gtxt:
gtxt += '\ndependencies {\n    implementation "com.yandex.android:mobileads:7.10.2"\n}\n'
app_gradle.write_text(gtxt, encoding="utf-8")
root_gradle = Path("platforms/android/build.gradle")
if root_gradle.exists():
rtxt = root_gradle.read_text(encoding="utf-8")
if "is.com" not in rtxt:
rtxt = rtxt.replace("mavenCentral()", 'mavenCentral()\n        maven { url "is.com" }')
root_gradle.write_text(rtxt, encoding="utf-8")

Register YandexAds plugin in res/xml/config.xml

cfg_xml = Path("platforms/android/app/src/main/res/xml/config.xml")
if cfg_xml.exists():
ctxt = cfg_xml.read_text(encoding="utf-8")
plugin_tag = ''
if "YandexAdsPlugin" not in ctxt:
ctxt = ctxt.replace("", f"    {plugin_tag}\n")
cfg_xml.write_text(ctxt, encoding="utf-8")

Write YandexAdsPlugin.java

java_dir = Path("platforms/android/app/src/main/java/com/seyidovgames/snowglobe/rustore")
java_dir.mkdir(parents=True, exist_ok=True)
java_code = """package com.seyidovgames.snowglobe.rustore;
import android.app.Activity;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.json.JSONArray;
import org.json.JSONException;
import com.yandex.mobile.ads.common.AdError;
import com.yandex.mobile.ads.common.AdRequestConfiguration;
import com.yandex.mobile.ads.common.AdRequestError;
import com.yandex.mobile.ads.common.ImpressionData;
import com.yandex.mobile.ads.common.MobileAds;
import com.yandex.mobile.ads.rewarded.Reward;
import com.yandex.mobile.ads.rewarded.RewardedAd;
import com.yandex.mobile.ads.rewarded.RewardedAdEventListener;
import com.yandex.mobile.ads.rewarded.RewardedAdLoadListener;
import com.yandex.mobile.ads.rewarded.RewardedAdLoader;
public class YandexAdsPlugin extends CordovaPlugin {
private static boolean sdkInitialized = false;
@Override
protected void pluginInitialize() {
Activity activity = cordova.getActivity();
if (activity != null && !sdkInitialized) {
MobileAds.initialize(activity, () -> sdkInitialized = true);
}
}
@Override
public boolean execute(String action, JSONArray args, CallbackContext callbackContext) throws JSONException {
if ("showRewarded".equals(action)) {
final String adUnitId = args.optString(0, "R-M-20695026-1");
final Activity activity = cordova.getActivity();
if (activity == null) {
callbackContext.error("No activity");
return true;
}
activity.runOnUiThread(() -> {
RewardedAdLoader loader = new RewardedAdLoader(activity);
loader.setAdLoadListener(new RewardedAdLoadListener() {
@Override
public void onAdLoaded(@NonNull RewardedAd rewardedAd) {
final boolean[] rewarded = {false};
rewardedAd.setAdEventListener(new RewardedAdEventListener() {
@Override public void onAdShown() {}
@Override public void onAdFailedToShow(@NonNull AdError adError) {
callbackContext.error(adError.getDescription());
}
@Override public void onAdDismissed() {
if (rewarded[0]) {
callbackContext.success("rewarded");
} else {
callbackContext.error("dismissed");
}
}
@Override public void onAdClicked() {}
@Override public void onAdImpression(@Nullable ImpressionData impressionData) {}
@Override public void onRewarded(@NonNull Reward reward) {
rewarded[0] = true;
}
});
rewardedAd.show(activity);
}
            @Override
            public void onAdFailedToLoad(@NonNull AdRequestError error) {
                callbackContext.error(error.getDescription());
            }
        });
        loader.loadAd(new AdRequestConfiguration.Builder(adUnitId).build());
    });
    return true;
}
return false;
}
}
"""
(java_dir / "YandexAdsPlugin.java").write_text(java_code, encoding="utf-8")
if name == "main":
import sys
stage = sys.argv if len(sys.argv) > 1 else "www"
if stage == "www":
patch_www()
elif stage == "android":
patch_android()
