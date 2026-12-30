(function () {
var STORE_KEY = "sg_gdjs_vars_v8";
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
if (n) return n;
}
} catch (e) {}
try { return localStorage.getItem(STORE_KEY); } catch (e) {}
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
function getContext() {
if (!window.gdjs || !gdjs.runningGames || !gdjs.runningGames.length) return null;
var game = gdjs.runningGames.at(0);
if (!game) return null;
var scene = game._sceneStack && game._sceneStack.getCurrentScene ? game._sceneStack.getCurrentScene() : null;
return { game: game, scene: scene };
}
var phase = 0;
function tick() {
try {
var ctx = getContext();
if (!ctx || !ctx.scene) return;
phase++;
var raw = loadDisk();
if (raw && phase <= 10) {
var parsed = JSON.parse(raw);
writeAllVars(ctx.game.getVariables(), parsed.g);
writeAllVars(ctx.scene.getVariables(), parsed.s);
return;
}
var data = {
g: readAllVars(ctx.game.getVariables()),
s: readAllVars(ctx.scene.getVariables())
};
if (Object.keys(data.g).length > 0 || Object.keys(data.s).length > 0) {
saveDisk(JSON.stringify(data));
}
} catch (e) {}
}
setInterval(tick, 350);
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { phase = 99; tick(); } });
window.addEventListener("pagehide", function () { phase = 99; tick(); });
document.addEventListener("pause", function () { phase = 99; tick(); }, false);
})();
