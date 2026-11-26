const test = require('node:test');
const assert = require('node:assert/strict');
const { webURL, addressURL, privatePartition } = require('../electron/policy.cjs');
test('addresses and searches use only HTTP(S), without embedded secrets', () => {
  assert.equal(addressURL('example.com:8443/path'), 'https://example.com:8443/path');
  assert.equal(addressURL('example.com'), 'https://example.com/');
  assert.equal(addressURL('https://example.com/a?q=b'), 'https://example.com/a?q=b');
  assert.equal(addressURL('localhost:3000'), 'http://localhost:3000/');
  assert.equal(addressURL('127.0.0.1:3000/a'), 'http://127.0.0.1:3000/a');
  assert.equal(addressURL('blue ocean'), 'https://duckduckgo.com/?q=blue%20ocean');
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,hello', 'nemo://settings', 'https://user:token@example.com', '', 'x'.repeat(8193)]) assert.throws(() => addressURL(bad));
});
test('navigation policy rejects arbitrary protocols and malformed URLs', () => {
  for (const value of [null, {}, 1, 'about:blank', 'file:///tmp/a', 'javascript:1', 'https://user:secret@example.com', 'https://', '\0']) assert.equal(webURL(value), null);
  assert.equal(webURL('http://localhost:8080'), 'http://localhost:8080/');
});
test('partitions are unique and never persistent', () => {
  const ids = Array.from({length: 100}, privatePartition);
  assert.equal(new Set(ids).size, 100);
  assert(ids.every(id => !id.startsWith('persist:')));
});
