(function () {
var NATIVE_KEY = "sg_savestate_v1";
var restoredOnce = false;
function saveToNative(payload) {
try {
if (window.NativeSave && typeof window.NativeSave.put === "function" && payload) {
window.NativeSave.put(NATIVE_KEY, payload);
}
} catch (e) {}
}
function loadFromNative() {
try {
if (window.NativeSave && typeof window.NativeSave.get === "function") {
return window.NativeSave.get(NATIVE_KEY) || "";
}
} catch (e) {}
return "";
}
function hookSaveState() {
if (!window.gdjs || !gdjs.saveState || gdjs.saveState.__hooked) return;
gdjs.saveState.__hooked = true;
var origCreate = gdjs.saveState.createGameSaveStateInStorage;
var origRestore = gdjs.saveState.restoreGameSaveStateFromStorage;
if (typeof origCreate === "function") {
gdjs.saveState.createGameSaveStateInStorage = function (runtimeScene, saveName, profile) {
try {
if (!restoredOnce && runtimeScene) {
restoredOnce = true;
var savedJson = loadFromNative();
if (savedJson && typeof runtimeScene.restoreFromNetworkSyncData === "function") {
runtimeScene.restoreFromNetworkSyncData(JSON.parse(savedJson));
return;
}
if (typeof origRestore === "function") {
origRestore.call(gdjs.saveState, runtimeScene, saveName || "SaveEvo3", profile || "default");
return;
}
}
if (runtimeScene && typeof runtimeScene.getNetworkSyncData === "function") {
var syncData = runtimeScene.getNetworkSyncData({
syncSceneVariables: true,
syncGlobalVariables: true,
syncObjectTimers: false,
syncTweens: false
});
if (syncData) saveToNative(JSON.stringify(syncData));
}
} catch (e) {}
return origCreate.apply(this, arguments);
};
}
}
setInterval(hookSaveState, 150);
})();
