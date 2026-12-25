'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { PREFS_DEFAULTS, nextZoomFactor, validatedPrefs } = require('../src/prefs');

test('empty or broken prefs fall back to defaults', () => {
    assert.deepEqual(validatedPrefs(), validatedPrefs(PREFS_DEFAULTS));
    const broken = validatedPrefs({
        window: { width: 'wide', height: NaN, maximized: 'yes' },
        minimizeToTray: 1,
        doNotDisturb: 'on',
        zoomFactor: 'big',
    });
    assert.equal(broken.window.width, PREFS_DEFAULTS.window.width);
    assert.equal(broken.window.height, PREFS_DEFAULTS.window.height);
    assert.equal(broken.window.maximized, false);
    assert.equal(broken.minimizeToTray, true);
    assert.equal(broken.doNotDisturb, false);
    assert.equal(broken.zoomFactor, 1);
});

test('valid prefs are kept', () => {
    const prefs = validatedPrefs({
        window: { width: 900, height: 700, x: 10, y: 20, maximized: true },
        minimizeToTray: false,
        startMinimized: true,
        doNotDisturb: true,
        zoomFactor: 1.4,
    });
    assert.deepEqual(prefs.window, { width: 900, height: 700, x: 10, y: 20, maximized: true });
    assert.equal(prefs.minimizeToTray, false);
    assert.equal(prefs.startMinimized, true);
    assert.equal(prefs.doNotDisturb, true);
    assert.equal(prefs.zoomFactor, 1.4);
});

test('stored zoom is clamped to a usable range', () => {
    assert.equal(validatedPrefs({ zoomFactor: 99 }).zoomFactor, 3);
    assert.equal(validatedPrefs({ zoomFactor: 0.01 }).zoomFactor, 0.5);
});

test('zoom steps by ten percent without float drift', () => {
    let zoom = 1;
    for (let step = 0; step < 3; step++) zoom = nextZoomFactor(zoom, 1);
    assert.equal(zoom, 1.3);
    assert.equal(nextZoomFactor(zoom, -1), 1.2);
    assert.equal(nextZoomFactor(1.7, 0), 1);
    assert.equal(nextZoomFactor(3, 1), 3);
    assert.equal(nextZoomFactor(0.5, -1), 0.5);
});
