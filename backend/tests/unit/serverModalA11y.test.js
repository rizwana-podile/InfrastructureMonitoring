const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const modalPath = path.resolve(__dirname, '../../../frontend/src/components/ServerModal.jsx');

test('ServerModal exposes dialog ARIA semantics, Escape dismissal, and interval validation', () => {
  const src = fs.readFileSync(modalPath, 'utf8');
  assert.match(src, /role="dialog"/);
  assert.match(src, /aria-modal="true"/);
  assert.match(src, /aria-labelledby="server-modal-title"/);
  assert.match(src, /aria-label="Close server modal"/);
  assert.match(src, /e\.key === 'Escape'/);
  assert.match(src, /interval < 1 \|\| interval > 3600/);
});
