(function () {
function flushSave() {
try {
for (var i = 0; i < localStorage.length; i++) {
var k = localStorage.key(i);
if (k) localStorage.setItem(k, localStorage.getItem(k));
}
} catch (e) {}
}
document.addEventListener("visibilitychange", function () {
if (document.visibilityState === "hidden") flushSave();
});
window.addEventListener("pagehide", flushSave);
window.addEventListener("beforeunload", flushSave);
document.addEventListener("pause", flushSave, false);
window.addEventListener("pointerup", function () {
setTimeout(flushSave, 150);
}, true);
setInterval(flushSave, 3000);
function cleanButtons(root) {
if (!root || !root.querySelectorAll) return;
root.querySelectorAll("*").forEach(function (el) {
if (el.children.length === 0) {
var txt = (el.textContent || "").trim();
if (txt === "Снежный вихрь" || txt === "Улучшить клик") {
el.style.opacity = "0";
}
}
});
}
var obs = new MutationObserver(function () {
cleanButtons(document.body);
});
window.addEventListener("DOMContentLoaded", function () {
obs.observe(document.body, { childList: true, subtree: true });
cleanButtons(document.body);
});
})();
