'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { desktopExecArgument } = require('./security');

const AUTOSTART_FILE = 'whatsapp-desktop.desktop';

function autostartPath(env = process.env, homeDir = os.homedir()) {
    const configHome = env.XDG_CONFIG_HOME && path.isAbsolute(env.XDG_CONFIG_HOME)
        ? env.XDG_CONFIG_HOME
        : path.join(homeDir, '.config');
    return path.join(configHome, 'autostart', AUTOSTART_FILE);
}

// `command` ist die Programmzeile als Liste (Binärdatei plus feste Argumente).
// Der Eintrag startet immer im Tray, damit beim Anmelden kein Fenster aufgeht.
function autostartEntry(command, icon = 'whatsapp-desktop') {
    const parts = command.map(desktopExecArgument);
    if (parts.length === 0 || parts.some(part => part === null)) return null;
    return [
        '[Desktop Entry]',
        'Type=Application',
        'Name=WhatsApp',
        'Comment=WhatsApp Web Desktop',
        `Exec=${parts.join(' ')} --start-minimized`,
        `Icon=${icon}`,
        'Terminal=false',
        'X-GNOME-Autostart-enabled=true',
        '',
    ].join('\n');
}

// Every way of installing the app ships its icon under a different name.
function iconName({ appImage = false, execPath = '' } = {}) {
    if (appImage) return 'whatsapp-desktop';
    return execPath.startsWith('/opt/whatsapp-electron/') ? 'whatsapp-electron' : 'whatsapp';
}

// Desktop settings switch an entry off without deleting the file.
function isAutostartEnabled(file = autostartPath()) {
    let body;
    try {
        body = fs.readFileSync(file, 'utf8');
    } catch {
        return false;
    }
    return !/^\s*Hidden\s*=\s*true\s*$/mi.test(body)
        && !/^\s*X-GNOME-Autostart-enabled\s*=\s*false\s*$/mi.test(body);
}

function setAutostart(enabled, command, icon, file = autostartPath()) {
    if (!enabled) {
        fs.rmSync(file, { force: true });
        return true;
    }
    const body = autostartEntry(command, icon);
    if (!body) return false;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body, { mode: 0o644 });
    return true;
}

module.exports = {
    autostartEntry,
    autostartPath,
    iconName,
    isAutostartEnabled,
    setAutostart,
};
