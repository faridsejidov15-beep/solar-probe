(function () {
var BACKUP_KEY = "sg_gdjs_vars_backup_v1";
function serializeVars(varsContainer) {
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
function applyVars(varsContainer, saved) {
try {
if (!saved || !varsContainer || !varsContainer._variables || !varsContainer._variables.items) return;
var items = varsContainer._variables.items;
for (var name in saved) {
if (Object.prototype.hasOwnProperty.call(items, name)) {
var v = items[name];
var entry = saved[name];
if (entry.t === "s" && typeof v.setString === "function") {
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
var restored = false;
function getActiveGame() {
if (!window.gdjs || !gdjs.runningGames || !gdjs.runningGames.length) return null;
return gdjs.runningGames.at(0);
}
function saveGameNow() {
try {
var game = getActiveGame();
if (!game || typeof game.getVariables !== "function") return;
var data = serializeVars(game.getVariables());
if (Object.keys(data).length > 0) {
localStorage.setItem(BACKUP_KEY, JSON.stringify(data));
}
} catch (e) {}
}
function restoreGameOnce() {
if (restored) return;
try {
var game = getActiveGame();
if (!game || typeof game.getVariables !== "function") return;
var raw = localStorage.getItem(BACKUP_KEY);
if (raw) {
applyVars(game.getVariables(), JSON.parse(raw));
}
restored = true;
} catch (e) {}
}
setInterval(function () {
restoreGameOnce();
saveGameNow();
}, 1500);
document.addEventListener("visibilitychange", function () {
if (document.visibilityState === "hidden") saveGameNow();
});
window.addEventListener("pagehide", saveGameNow);
window.addEventListener("beforeunload", saveGameNow);
document.addEventListener("pause", saveGameNow, false);
window.addEventListener("pointerup", function () {
setTimeout(saveGameNow, 100);
}, true);
})();
