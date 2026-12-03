import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig, normalizeHost } from '../src/config.js';

test('normalizeHost keeps a hostname or an IP and drops scheme, port and path', () => {
  assert.equal(normalizeHost('192.168.1.20'), '192.168.1.20');
  assert.equal(normalizeHost(' http://raumfeld.local:47365/getZones '), 'raumfeld.local');
});

test('normalizeHost refuses anything that is not an address', () => {
  assert.equal(normalizeHost('a b'), '');
  assert.equal(normalizeHost('x@evil.com'), '');
  assert.equal(normalizeHost(undefined), '');
});

test('normalizeConfig applies the defaults and keeps the interval in range', () => {
  assert.deepEqual(normalizeConfig(), { host: '', poll_frequency: DEFAULT_CONFIG.poll_frequency });
  assert.equal(normalizeConfig({ poll_frequency: '1' }).poll_frequency, 5);
  assert.equal(normalizeConfig({ poll_frequency: 9999 }).poll_frequency, 300);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 15);
});
