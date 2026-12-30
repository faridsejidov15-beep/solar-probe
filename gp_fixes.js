(function () {
var BACKUP_KEY = "sg_gdjs_full_backup_v3";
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
var applied = false;
try {
if (!saved || !varsContainer || !varsContainer._variables || !varsContainer._variables.items) return false;
var items = varsContainer._variables.items;
for (var name in saved) {
if (Object.prototype.hasOwnProperty.call(items, name)) {
var v = items[name];
var entry = saved[name];
if (entry.t === "s" && typeof v.setString === "function" && entry.v && v.getAsString() !== entry.v) {
v.setString(entry.v);
applied = true;
} else if (entry.t === "n" && typeof v.setNumber === "function" && Number(entry.v) > 0) {
if (v.getAsNumber() < Number(entry.v)) {
v.setNumber(Number(entry.v));
applied = true;
}
}
}
}
} catch (e) {}
return applied;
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
var bootTicks = 0;
function tickSync() {
try {
var gs = getGameAndScene();
if (!gs || !gs.scene) return;
bootTicks++;
var raw = localStorage.getItem(BACKUP_KEY);
if (raw && bootTicks <= 15) {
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
localStorage.setItem(BACKUP_KEY, JSON.stringify(payload));
}
} catch (e) {}
}
setInterval(tickSync, 400);
document.addEventListener("visibilitychange", function () {
if (document.visibilityState === "hidden") {
bootTicks = 99;
tickSync();
}
});
window.addEventListener("pagehide", function () { bootTicks = 99; tickSync(); });
document.addEventListener("pause", function () { bootTicks = 99; tickSync(); }, false);
})();
