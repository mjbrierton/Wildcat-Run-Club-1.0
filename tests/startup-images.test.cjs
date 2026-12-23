const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('every iPhone startup picture exists at the exact pixel size iPhones require', () => {
  const links = [...source.matchAll(/<link rel="apple-touch-startup-image" media="screen and \(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\) and \(orientation: portrait\)" href="\.\/([^"]+)"/g)];
  assert.equal(links.length, source.match(/<link rel="apple-touch-startup-image"/g).length);
  assert.ok(links.length > 0);
  for (const [, width, height, scale, file] of links) {
    const png = fs.readFileSync(path.join(root, file));
    assert.equal(png.readUInt32BE(16), width * scale, file);
    assert.equal(png.readUInt32BE(20), height * scale, file);
  }
});
