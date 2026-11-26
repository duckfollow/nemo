const fs = require('node:fs');
const path = require('node:path');
function validTheme(theme) { return theme === 'dark' || theme === 'light'; }
function readTheme(file) {
  try { const { theme } = JSON.parse(fs.readFileSync(file, 'utf8')); return validTheme(theme) ? theme : 'dark'; }
  catch { return 'dark'; }
}
function saveTheme(file, theme) {
  if (!validTheme(theme)) throw new Error('Unsupported theme');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify({ theme }) + '\n', { mode: 0o600 });
  fs.renameSync(file + '.tmp', file);
}
module.exports = { readTheme, saveTheme, validTheme };
