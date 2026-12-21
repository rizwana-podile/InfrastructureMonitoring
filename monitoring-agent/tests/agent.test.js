const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseArgs } = require('../agent');

describe('monitoring-agent CLI validation', () => {
  it('parses valid CLI options and rejects bad interval or protocol', () => {
    const cfg = parseArgs(['--target', 'https://example.com/api/metrics', '--interval', '2000', '--simulate']);
    assert.equal(cfg.mode, 'simulate');
    assert.equal(cfg.intervalMs, 2000);
    assert.throws(() => parseArgs(['--interval', 'abc']), /--interval/);
    assert.throws(() => parseArgs(['--target', 'ftp://bad']), /http/);
  });
});
