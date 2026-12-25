'use strict';

// Ungelesen-Zähler aus dem Seitentitel und ein roter Zähler-Punkt, der direkt
// in eine BGRA-Pixelmatrix gezeichnet wird. So braucht das Tray-Icon weder
// Canvas noch Bildformat-Konvertierung, und die Logik läuft ohne Electron.

const MAX_UNREAD = 9999;
const BADGE_COLOR = { b: 0x35, g: 0x39, r: 0xe5 };

// 3×5-Pixel-Ziffern; jede Zeile ist eine 3-Bit-Maske (links = höchstes Bit).
const GLYPHS = {
    0: [0b111, 0b101, 0b101, 0b101, 0b111],
    1: [0b010, 0b110, 0b010, 0b010, 0b111],
    2: [0b111, 0b001, 0b111, 0b100, 0b111],
    3: [0b111, 0b001, 0b111, 0b001, 0b111],
    4: [0b101, 0b101, 0b111, 0b001, 0b001],
    5: [0b111, 0b100, 0b111, 0b001, 0b111],
    6: [0b111, 0b100, 0b111, 0b101, 0b111],
    7: [0b111, 0b001, 0b010, 0b010, 0b010],
    8: [0b111, 0b101, 0b111, 0b101, 0b111],
    9: [0b111, 0b101, 0b111, 0b001, 0b111],
    '+': [0b000, 0b010, 0b111, 0b010, 0b000],
};

// WhatsApp Web setzt den Titel auf "(3) WhatsApp", sobald etwas ungelesen ist.
function unreadFromTitle(title) {
    const match = /^\((\d+)\)/.exec(typeof title === 'string' ? title : '');
    return match ? Math.min(Number(match[1]), MAX_UNREAD) : 0;
}

function badgeLabel(count) {
    return count > 99 ? '99+' : String(count);
}

function blendPixel(bitmap, size, x, y, coverage) {
    if (x < 0 || y < 0 || x >= size || y >= size || coverage <= 0) return;
    const offset = (y * size + x) * 4;
    const keep = 1 - coverage;
    bitmap[offset] = Math.round(BADGE_COLOR.b * coverage + bitmap[offset] * keep);
    bitmap[offset + 1] = Math.round(BADGE_COLOR.g * coverage + bitmap[offset + 1] * keep);
    bitmap[offset + 2] = Math.round(BADGE_COLOR.r * coverage + bitmap[offset + 2] * keep);
    bitmap[offset + 3] = Math.round(255 * coverage + bitmap[offset + 3] * keep);
}

function whitePixel(bitmap, size, x, y) {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const offset = (y * size + x) * 4;
    bitmap[offset] = 255;
    bitmap[offset + 1] = 255;
    bitmap[offset + 2] = 255;
    bitmap[offset + 3] = 255;
}

// Zeichnet den Punkt unten rechts in `bitmap` (BGRA, size × size) und gibt
// denselben Puffer zurück. Bei count <= 0 bleibt das Icon unverändert.
function drawBadge(bitmap, size, count) {
    if (count <= 0) return bitmap;

    const radius = Math.round(size * 0.29);
    const centerX = size - radius - 0.5;
    const centerY = size - radius - 0.5;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const distance = Math.hypot(x + 0.5 - centerX, y + 0.5 - centerY);
            blendPixel(bitmap, size, x, y, Math.min(1, radius + 0.5 - distance));
        }
    }

    const label = badgeLabel(count);
    const scale = label.length >= 3 ? Math.max(1, Math.floor(size / 32)) : Math.max(1, Math.floor(size / 16));
    const width = label.length * 3 * scale + (label.length - 1) * scale;
    const height = 5 * scale;
    const left = Math.round(centerX - width / 2);
    const top = Math.round(centerY - height / 2);
    [...label].forEach((character, index) => {
        const rows = GLYPHS[character];
        const originX = left + index * 4 * scale;
        rows.forEach((mask, row) => {
            for (let column = 0; column < 3; column++) {
                if (!(mask & (0b100 >> column))) continue;
                for (let dy = 0; dy < scale; dy++) {
                    for (let dx = 0; dx < scale; dx++) {
                        whitePixel(bitmap, size, originX + column * scale + dx, top + row * scale + dy);
                    }
                }
            }
        });
    });
    return bitmap;
}

module.exports = {
    badgeLabel,
    drawBadge,
    unreadFromTitle,
};
