(function () {
var SNAP_KEY = "sg_ls_snapshot_v1";
function restoreFromNative() {
try {
if (!window.NativeSave || typeof window.NativeSave.get !== "function") return;
var raw = window.NativeSave.get(SNAP_KEY);
if (!raw) return;
var obj = JSON.parse(raw);
if (!obj || typeof obj !== "object") return;
Object.keys(obj).forEach(function (k) {
try { localStorage.setItem(k, obj[k]); } catch (e) {}
});
} catch (e) {}
}
function backupToNative() {
try {
if (!window.NativeSave || typeof window.NativeSave.put !== "function") return;
var obj = {};
var count = 0;
for (var i = 0; i < localStorage.length; i++) {
var k = localStorage.key(i);
if (k && k !== SNAP_KEY) {
obj[k] = localStorage.getItem(k);
count++;
}
}
if (count > 0) {
window.NativeSave.put(SNAP_KEY, JSON.stringify(obj));
}
} catch (e) {}
}
restoreFromNative();
try {
var origSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = function (k, v) {
origSetItem.call(this, k, v);
if (this === window.localStorage && k !== SNAP_KEY) {
backupToNative();
}
};
} catch (e) {}
setInterval(backupToNative, 1000);
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") backupToNative(); });
window.addEventListener("pagehide", backupToNative);
document.addEventListener("pause", backupToNative, false);
})();
