'use strict';

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;

const PREFS_DEFAULTS = {
    window: { width: 1280, height: 860, x: undefined, y: undefined, maximized: false },
    minimizeToTray: true,
    startMinimized: false,
    doNotDisturb: false,
    zoomFactor: 1,
};

function finiteNumber(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
}

function clampZoom(value) {
    return Math.min(Math.max(value, ZOOM_MIN), ZOOM_MAX);
}

function booleanOr(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
}

function validatedPrefs(loaded = {}) {
    const loadedWindow = loaded.window || {};
    return {
        window: {
            width: finiteNumber(loadedWindow.width, PREFS_DEFAULTS.window.width),
            height: finiteNumber(loadedWindow.height, PREFS_DEFAULTS.window.height),
            x: finiteNumber(loadedWindow.x, undefined),
            y: finiteNumber(loadedWindow.y, undefined),
            maximized: booleanOr(loadedWindow.maximized, PREFS_DEFAULTS.window.maximized),
        },
        minimizeToTray: booleanOr(loaded.minimizeToTray, PREFS_DEFAULTS.minimizeToTray),
        startMinimized: booleanOr(loaded.startMinimized, PREFS_DEFAULTS.startMinimized),
        doNotDisturb: booleanOr(loaded.doNotDisturb, PREFS_DEFAULTS.doNotDisturb),
        zoomFactor: clampZoom(finiteNumber(loaded.zoomFactor, PREFS_DEFAULTS.zoomFactor)),
    };
}

// Eine Zoom-Stufe weiter (+1), zurück (-1) oder auf 100 % (0). Auf eine
// Dezimalstelle gerundet, damit sich Gleitkommafehler nicht aufsummieren.
function nextZoomFactor(current, direction) {
    if (direction === 0) return 1;
    return clampZoom(Math.round((current + direction * 0.1) * 10) / 10);
}

module.exports = {
    PREFS_DEFAULTS,
    nextZoomFactor,
    validatedPrefs,
};
