(function () {
var KEY = "sg_save_v4";
function getItems(container) {
if (!container) return null;
if (container._variables && container._variables._items) return container._variables._items;
if (container._variables && container._variables.items) return container._variables.items;
if (container._items) return container._items;
if (container.items) return container.items;
return null;
}
function dumpContainer(container) {
var out = {};
try {
var items = getItems(container);
if (!items) return out;
var entries = items instanceof Map ? Array.from(items.entries()) : Object.keys(items).map(function (k) { return [k, items[k]]; });
for (var i = 0; i < entries.length; i++) {
var name = entries[i] [0];
var v = entries[i] [1];
if (v && typeof v.getAsNumber === "function" && typeof v.getAsString === "function") {
var isStr = (v._type === "string") || (typeof v.getType === "function" && v.getType() === "string");
out[name] = isStr ? { t: "s", v: v.getAsString() } : { t: "n", v: v.getAsNumber() };
}
}
} catch (e) {}
return out;
}
function loadContainer(container, saved) {
try {
var items = getItems(container);
if (!saved || !items) return;
var isMap = items instanceof Map;
for (var name in saved) {
if (!Object.prototype.hasOwnProperty.call(saved, name)) continue;
var v = isMap ? items.get(name) : items[name];
if (!v) continue;
var entry = saved[name];
if (entry.t === "s" && typeof v.setString === "function" && entry.v) {
if (v.getAsString() !== entry.v) v.setString(entry.v);
} else if (entry.t === "n" && typeof v.setNumber === "function" && Number(entry.v) > 0) {
if (v.getAsNumber() < Number(entry.v)) v.setNumber(Number(entry.v));
}
}
} catch (e) {}
}
function writeStore(str) {
try { localStorage.setItem(KEY, str); } catch (e) {}
try { document.cookie = KEY + "=" + encodeURIComponent(str) + "; path=/; max-age=315360000"; } catch (e) {}
}
function readStore() {
try {
var s = localStorage.getItem(KEY);
if (s) return s;
} catch (e) {}
try {
var m = document.cookie.match(new RegExp("(?:^|; )" + KEY + "=([^;]*)"));
if (m) return decodeURIComponent(m [1]);
} catch (e) {}
return null;
}
function getGS() {
if (!window.gdjs || !gdjs.runningGames || !gdjs.runningGames.length) return null;
var game = gdjs.runningGames.at(0);
if (!game) return null;
var scene = null;
try {
if (game._sceneStack && typeof game._sceneStack.getCurrentScene === "function") {
scene = game._sceneStack.getCurrentScene();
}
} catch (e) {}
return { game: game, scene: scene };
}
var ticks = 0;
function sync() {
try {
var gs = getGS();
if (!gs || !gs.scene) return;
ticks++;
var raw = readStore();
if (raw && ticks <= 12) {
var saved = JSON.parse(raw);
loadContainer(gs.game.getVariables(), saved.g);
loadContainer(gs.scene.getVariables(), saved.s);
return;
}
var payload = {
g: dumpContainer(gs.game.getVariables()),
s: dumpContainer(gs.scene.getVariables())
};
if (Object.keys(payload.g).length > 0 || Object.keys(payload.s).length > 0) {
writeStore(JSON.stringify(payload));
}
} catch (e) {}
}
setInterval(sync, 400);
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { ticks = 99; sync(); } });
window.addEventListener("pagehide", function () { ticks = 99; sync(); });
document.addEventListener("pause", function () { ticks = 99; sync(); }, false);
})();
