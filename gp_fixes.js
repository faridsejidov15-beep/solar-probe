(function () {
var BACKUP_KEY = "sg_gdjs_full_backup_v2";
function dumpContainer(varsContainer) {
var out = {};
try {
if (!varsContainer || !varsContainer._variables || !varsContainer._variables.items) return out;
var items = varsContainer._variables.items;
for (var name in items) {
if (Object.prototype.hasOwnProperty.call(items, name)) {
var v = items[name];
if (v && typeof v.getAsNumber === "function" && typeof v.getAsString === "function") {
out[name] = v._type === "string" ? { t: "s", v: v.getAsString() } : { t: "n", v: v.getAsNumber() };
}
}
}
} catch (e) {}
return out;
}
function loadContainer(varsContainer, saved) {
try {
if (!saved || !varsContainer || !varsContainer._variables || !varsContainer._variables.items) return;
var items = varsContainer._variables.items;
for (var name in saved) {
if (Object.prototype.hasOwnProperty.call(items, name)) {
var v = items[name];
var entry = saved[name];
if (entry.t === "s" && typeof v.setString === "function" && entry.v) {
v.setString(entry.v);
} else if (entry.t === "n" && typeof v.setNumber === "function" && Number(entry.v) > 0) {
if (v.getAsNumber() < Number(entry.v)) {
v.setNumber(Number(entry.v));
}
}
}
}
} catch (e) {}
}
function getGameAndScene() {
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
var restoredSceneId = null;
function saveAllNow() {
try {
var gs = getGameAndScene();
if (!gs) return;
var payload = {
g: dumpContainer(gs.game.getVariables()),
s: gs.scene ? dumpContainer(gs.scene.getVariables()) : {}
};
if (Object.keys(payload.g).length > 0 || Object.keys(payload.s).length > 0) {
localStorage.setItem(BACKUP_KEY, JSON.stringify(payload));
}
} catch (e) {}
}
function restoreAllIfNeeded() {
try {
var gs = getGameAndScene();
if (!gs || !gs.scene) return;
if (restoredSceneId === gs.scene) return;
var raw = localStorage.getItem(BACKUP_KEY);
if (raw) {
var payload = JSON.parse(raw);
loadContainer(gs.game.getVariables(), payload.g);
loadContainer(gs.scene.getVariables(), payload.s);
}
restoredSceneId = gs.scene;
} catch (e) {}
}
setInterval(function () {
restoreAllIfNeeded();
saveAllNow();
}, 1000);
document.addEventListener("visibilitychange", function () {
if (document.visibilityState === "hidden") saveAllNow();
});
window.addEventListener("pagehide", saveAllNow);
window.addEventListener("beforeunload", saveAllNow);
document.addEventListener("pause", saveAllNow, false);
window.addEventListener("pointerup", function () {
setTimeout(saveAllNow, 150);
}, true);
})();
