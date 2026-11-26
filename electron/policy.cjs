const { randomUUID } = require('node:crypto');
function webURL(value) {
  if (typeof value !== 'string' || value.length > 8192) return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function addressURL(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 8192) throw new Error('Enter a URL or search term.');
  const input = value.trim();
  const hostWithPort = /^(localhost|[a-z\d-]+(?:\.[a-z\d-]+)+):\d+(?:[/?#]|$)/i.test(input);
  if (/^[a-z][a-z\d+.-]*:/i.test(input) && !hostWithPort) {
    const result = webURL(input);
    if (!result) throw new Error('Only HTTP and HTTPS addresses without embedded credentials are supported.');
    return result;
  }
  if (!/\s/.test(input) && (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#]|$)/i.test(input) || input.includes('.'))) {
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?([/?#]|$)/i.test(input);
    const result = webURL((local ? 'http://' : 'https://') + input);
    if (result) return result;
  }
  return 'https://duckduckgo.com/?q=' + encodeURIComponent(input);
}
function privatePartition() { return 'nemo-private-' + randomUUID(); }
module.exports = { webURL, addressURL, privatePartition };
