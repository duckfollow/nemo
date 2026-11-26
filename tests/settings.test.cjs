const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readTheme, saveTheme } = require('../electron/settings.cjs');
test('theme persists only its value, tolerates missing/corrupt files and rejects invalid input', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'nemo-theme-'));
  const file = path.join(dir,'settings.json');
  try {
    assert.equal(readTheme(file),'dark');
    saveTheme(file,'light'); assert.equal(readTheme(file),'light');
    assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),{theme:'light'});
    assert.throws(()=>saveTheme(file,'other')); assert.equal(readTheme(file),'light');
    fs.writeFileSync(file,'{broken');assert.equal(readTheme(file),'dark');
    saveTheme(file,'dark');assert.equal(readTheme(file),'dark');
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
