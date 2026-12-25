'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { badgeLabel, drawBadge, unreadFromTitle } = require('../src/badge');

const SIZE = 32;

function blankIcon() {
    const bitmap = Buffer.alloc(SIZE * SIZE * 4);
    for (let offset = 0; offset < bitmap.length; offset += 4) {
        bitmap[offset] = 0x40;
        bitmap[offset + 1] = 0xa0;
        bitmap[offset + 2] = 0x20;
        bitmap[offset + 3] = 255;
    }
    return bitmap;
}

function pixel(bitmap, x, y) {
    const offset = (y * SIZE + x) * 4;
    return [...bitmap.subarray(offset, offset + 4)];
}

test('unread count is read from the page title', () => {
    assert.equal(unreadFromTitle('(3) WhatsApp'), 3);
    assert.equal(unreadFromTitle('WhatsApp'), 0);
    assert.equal(unreadFromTitle('WhatsApp (3)'), 0);
    assert.equal(unreadFromTitle('(123456) WhatsApp'), 9999);
    assert.equal(unreadFromTitle(undefined), 0);
});

test('badge label caps at 99+', () => {
    assert.equal(badgeLabel(7), '7');
    assert.equal(badgeLabel(99), '99');
    assert.equal(badgeLabel(100), '99+');
});

test('no unread messages leave the icon untouched', () => {
    const icon = blankIcon();
    const before = Buffer.from(icon);
    drawBadge(icon, SIZE, 0);
    assert.deepEqual(icon, before);
});

test('badge paints a red dot in the bottom-right corner only', () => {
    const icon = drawBadge(blankIcon(), SIZE, 1);
    // Rand der Punktfläche: rot und deckend
    assert.deepEqual(pixel(icon, SIZE - 4, SIZE - 12), [0x35, 0x39, 0xe5, 255]);
    // Gegenüberliegende Ecke bleibt das Original
    assert.deepEqual(pixel(icon, 1, 1), [0x40, 0xa0, 0x20, 255]);
    assert.deepEqual(pixel(icon, SIZE - 1, 1), [0x40, 0xa0, 0x20, 255]);
});

test('different counts draw different digits', () => {
    const one = drawBadge(blankIcon(), SIZE, 1);
    const eight = drawBadge(blankIcon(), SIZE, 8);
    assert.notDeepEqual(one, eight);
    const white = bitmap => {
        let count = 0;
        for (let offset = 0; offset < bitmap.length; offset += 4) {
            if (bitmap[offset] === 255 && bitmap[offset + 1] === 255 && bitmap[offset + 2] === 255) count++;
        }
        return count;
    };
    assert.ok(white(eight) > white(one));
});

test('three-character labels still fit inside the dot', () => {
    assert.doesNotThrow(() => drawBadge(blankIcon(), SIZE, 500));
    const icon = drawBadge(blankIcon(), SIZE, 500);
    assert.deepEqual(pixel(icon, 1, SIZE - 1), [0x40, 0xa0, 0x20, 255]);
});
