(function () {
var STORE_KEY = "sg_gdjs_vars_v9";
var dbg = document.createElement("div");
dbg.style.cssText = "position:fixed;top:2px;left:2px;z-index:999999;background:rgba(0,0,0,0.75);color:#0f0;font:11px monospace;padding:2px 6px;pointer-events:none;";
dbg.textContent = "BOOT...";
document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(dbg); });
function saveDisk(str) {
try { localStorage.setItem(STORE_KEY, str); } catch (e) {}
try {
if (window.NativeSave && typeof window.NativeSave.put === "function") {
window.NativeSave.put(STORE_KEY, str);
}
} catch (e) {}
}
function loadDisk() {
try {
if (window.NativeSave && typeof window.NativeSave.get === "function") {
var n = window.NativeSave.get(STORE_KEY);
if (n) return "N:" + n;
}
} catch (e) {}
try {
var l = localStorage.getItem(STORE_KEY);
if (l) return "L:" + l;
} catch (e) {}
return null;
}
function getRawItems(container) {
if (!container) return null;
if (container._items) return container._items;
if (container.items) return container.items;
if (container._variables && container._variables._items) return container._variables._items;
if (container._variables && container._variables.items) return container._variables.items;
return null;
}
function readAllVars(container) {
var out = {};
try {
var rawObj = getRawItems(container);
if (!rawObj) return out;
if (typeof rawObj.forEach === "function") {
rawObj.forEach(function (v, k) {
if (v && typeof v.getAsNumber === "function") {
out[k] = v.getType && v.getType() === "string" ? { t: "s", v: v.getAsString() } : { t: "n", v: v.getAsNumber() };
}
});
} else {
Object.keys(rawObj).forEach(function (k) {
var v = rawObj[k] || (container.get && container.get(k));
if (v && typeof v.getAsNumber === "function") {
out[k] = v.getType && v.getType() === "string" ? { t: "s", v: v.getAsString() } : { t: "n", v: v.getAsNumber() };
}
});
}
} catch (e) {}
return out;
}
function writeAllVars(container, saved) {
try {
if (!saved || !container) return;
var rawObj = getRawItems(container);
Object.keys(saved).forEach(function (k) {
var v = (rawObj && typeof rawObj.get === "function") ? rawObj.get(k) : (rawObj ? rawObj[k] : (container.get ? container.get(k) : null));
var entry = saved[k];
if (!v || !entry) return;
if (entry.t === "s" && entry.v && typeof v.setString === "function") {
if (v.getAsString() !== entry.v) v.setString(entry.v);
} else if (entry.t === "n" && Number(entry.v) > 0 && typeof v.setNumber === "function") {
if (v.getAsNumber() < Number(entry.v)) v.setNumber(Number(entry.v));
}
});
} catch (e) {}
}
var phase = 0;
setInterval(function () {
try {
var hasN = !!(window.NativeSave && window.NativeSave.put);
var hasG = !!(window.gdjs && gdjs.runningGames && gdjs.runningGames.length);
if (!hasG) { dbg.textContent = "N:" + hasN + " G:0"; return; }
var game = gdjs.runningGames.at(0);
var scene = game._sceneStack && game._sceneStack.getCurrentScene ? game._sceneStack.getCurrentScene() : null;
if (!scene) { dbg.textContent = "N:" + hasN + " S:0"; return; }
phase++;
var raw = loadDisk();
if (raw && phase <= 10) {
var jsonStr = raw.slice(2);
var parsed = JSON.parse(jsonStr);
writeAllVars(game.getVariables(), parsed.g);
writeAllVars(scene.getVariables(), parsed.s);
dbg.textContent = "LOAD " + raw.slice(0, 45);
return;
}
var data = {
g: readAllVars(game.getVariables()),
s: readAllVars(scene.getVariables())
};
var gKeys = Object.keys(data.g);
var sKeys = Object.keys(data.s);
if (gKeys.length > 0 || sKeys.length > 0) {
var str = JSON.stringify(data);
saveDisk(str);
dbg.textContent = "N:" + hasN + " G:" + gKeys.length + " S:" + sKeys.length + " " + str.slice(0, 35);
} else {
dbg.textContent = "N:" + hasN + " G:0 S:0 keys:" + Object.keys(scene.getVariables()).join(",");
}
} catch (e) {
dbg.textContent = "ERR:" + e.message;
}
}, 500);
})();
