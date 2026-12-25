'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
    autostartEntry,
    autostartPath,
    iconName,
    isAutostartEnabled,
    setAutostart,
} = require('../src/autostart');

test('autostart file follows XDG_CONFIG_HOME when it is absolute', () => {
    assert.equal(
        autostartPath({ XDG_CONFIG_HOME: '/tmp/cfg' }, '/home/x'),
        '/tmp/cfg/autostart/whatsapp-desktop.desktop',
    );
    assert.equal(
        autostartPath({ XDG_CONFIG_HOME: 'relative' }, '/home/x'),
        '/home/x/.config/autostart/whatsapp-desktop.desktop',
    );
    assert.equal(autostartPath({}, '/home/x'), '/home/x/.config/autostart/whatsapp-desktop.desktop');
});

test('autostart entry quotes every part and starts in the tray', () => {
    const entry = autostartEntry(['/opt/Whats App/whatsapp', '/app dir']);
    assert.match(entry, /^Exec="\/opt\/Whats App\/whatsapp" "\/app dir" --start-minimized$/m);
    assert.match(entry, /^Type=Application$/m);
});

test('autostart entry refuses unsafe or empty commands', () => {
    assert.equal(autostartEntry([]), null);
    assert.equal(autostartEntry(['/bin/ok\nExec=/bin/evil']), null);
});

test('autostart can be enabled and disabled', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-autostart-'));
    const file = path.join(directory, 'autostart', 'whatsapp-desktop.desktop');
    try {
        assert.equal(isAutostartEnabled(file), false);
        assert.equal(setAutostart(true, ['/usr/bin/whatsapp'], 'whatsapp', file), true);
        assert.equal(isAutostartEnabled(file), true);
        assert.match(fs.readFileSync(file, 'utf8'), /--start-minimized/);
        assert.equal(setAutostart(false, ['/usr/bin/whatsapp'], 'whatsapp', file), true);
        assert.equal(isAutostartEnabled(file), false);
        assert.equal(setAutostart(false, ['/usr/bin/whatsapp'], 'whatsapp', file), true);
        assert.equal(setAutostart(true, ['bad\0path'], 'whatsapp', file), false);
        assert.equal(isAutostartEnabled(file), false);
    } finally {
        fs.rmSync(directory, { recursive: true, force: true });
    }
});

test('autostart switched off by the desktop settings counts as off', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-autostart-'));
    const file = path.join(directory, 'whatsapp-desktop.desktop');
    try {
        assert.equal(setAutostart(true, ['/usr/bin/whatsapp'], 'whatsapp', file), true);
        const body = fs.readFileSync(file, 'utf8');
        fs.writeFileSync(file, `${body}Hidden=true\n`);
        assert.equal(isAutostartEnabled(file), false);
        fs.writeFileSync(file, body.replace('enabled=true', 'enabled=false'));
        assert.equal(isAutostartEnabled(file), false);
    } finally {
        fs.rmSync(directory, { recursive: true, force: true });
    }
});

test('autostart entry uses the icon the installed package ships', () => {
    assert.equal(iconName({ appImage: true, execPath: '/tmp/.mount_x/whatsapp' }), 'whatsapp-desktop');
    assert.equal(iconName({ execPath: '/opt/whatsapp-electron/whatsapp' }), 'whatsapp-electron');
    assert.equal(iconName({ execPath: '/opt/WhatsApp/whatsapp' }), 'whatsapp');
    assert.match(autostartEntry(['/a'], 'whatsapp-electron'), /^Icon=whatsapp-electron$/m);
});
