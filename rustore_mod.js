(function () {
var AD_UNIT = "R-M-20695026-1";
window.ygShowRewarded = function (onReward, onClose) {
if (window.cordova && window.cordova.exec) {
window.cordova.exec(
function () {
if (typeof onReward === "function") onReward();
if (typeof onClose === "function") onClose();
},
function () {
alert("Реклама загружается, попробуйте через пару секунд.");
if (typeof onClose === "function") onClose();
},
"YandexAds",
"showRewarded",
[AD_UNIT]
);
} else {
if (typeof onReward === "function") onReward();
if (typeof onClose === "function") onClose();
}
};
window.sgShowRewarded = window.ygShowRewarded;
window.ygPurchase = function (sku, onSuccess, onError) {
window.ygShowRewarded(onSuccess, onError);
};
var currentTrack = 1;
function getUnlockedTracks() {
try {
var raw = localStorage.getItem("sg_rs_unlocked_tracks");
return raw ? JSON.parse(raw) : new Array(1);
} catch (e) {
return new Array(1);
}
}
function unlockTrack(num) {
var list = getUnlockedTracks();
if (list.indexOf(num) === -1) list.push(num);
localStorage.setItem("sg_rs_unlocked_tracks", JSON.stringify(list));
}
window.addEventListener("pointerup", function (e) {
var w = window.innerWidth || 1;
var h = window.innerHeight || 1;
var cx = e.clientX || 0;
var cy = e.clientY || 0;
if (cx >= w * 0.17 && cx <= w * 0.39 && cy >= 0 && cy <= h * 0.13) {
var nextTrack = (currentTrack % 3) + 1;
var unlocked = getUnlockedTracks();
if (nextTrack === 1 || unlocked.indexOf(nextTrack) !== -1) {
currentTrack = nextTrack;
} else {
e.preventDefault();
e.stopImmediatePropagation();
window.ygShowRewarded(function () {
unlockTrack(nextTrack);
currentTrack = nextTrack;
alert("Трек " + nextTrack + "/3 разблокирован!");
});
}
}}, true);
function cleanRuStoreUI(root) {
if (!root || !root.querySelectorAll) return;
root.querySelectorAll("").forEach(function (el) {
var t = (el.textContent || "").trim();
if (t === "1/6" || t === "2/6" || t === "3/6" || t === "4/6" || t === "5/6" || t === "6/6") {
el.textContent = currentTrack + "/3";
}
if (
t.indexOf("ПОДДЕРЖАТЬ АВТОРА") !== -1 ||
t.indexOf("Поддержать автора") !== -1 ||
t.indexOf("VIP") !== -1 ||
t.indexOf("Премиум") !== -1 ||
t.indexOf("ПРЕМИУМ") !== -1 ||
t.indexOf("20 000") !== -1 ||
t.indexOf("62 000") !== -1 ||
t.indexOf("105 000") !== -1 ||
t.indexOf("160 000") !== -1 ||
t.indexOf("240 000") !== -1 ||
t.indexOf("450 000") !== -1 ||
t.indexOf("900 000") !== -1
) {
var card = el.closest('[class="card"], [class*="item"], [class*="row"], [class*="pack"], button, div');
if (card && card !== document.body && card.innerText && card.innerText.length < 220) {
card.style.display = "none";
}
}
});
}
var obs = new MutationObserver(function () {
cleanRuStoreUI(document.body);
});
window.addEventListener("DOMContentLoaded", function () {
obs.observe(document.body, { childList: true, subtree: true });
cleanRuStoreUI(document.body);
});
})();
