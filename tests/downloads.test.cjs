const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { createDownloads } = require('../electron/downloads.cjs');
class Item extends EventEmitter {
  constructor(name = '../../fixture.txt') { super(); this.name=name; this.bytes=0; }
  getFilename(){return this.name;} getTotalBytes(){return 10;} getReceivedBytes(){return this.bytes;}
  getSavePath(){return '/chosen/fixture.txt';} setSaveDialogOptions(options){this.options=options;}
  cancel(){this.emit('done',{},'cancelled');}
}
test('download progress, save options, ID-based file actions and session clearing', async () => {
  const ses = new EventEmitter(); const opened=[]; const revealed=[];
  const manager=createDownloads({publish(){},revealPanel(){},downloadsPath:()=>'/downloads',shell:{openPath:async p=>{opened.push(p);return '';},showItemInFolder:p=>revealed.push(p)}});
  manager.attach(ses);const item=new Item();ses.emit('will-download',{},item);
  assert.equal(item.options.defaultPath,'/downloads/fixture.txt');
  let [record]=manager.list();assert.equal(record.name,'fixture.txt');assert.equal(record.path,undefined);assert.equal(record.item,undefined);
  await assert.rejects(manager.action('open',record.id));await assert.rejects(manager.action('open','/etc/passwd'));
  item.bytes=5;item.emit('updated',{},'progressing');assert.equal(manager.list()[0].received,5);
  item.bytes=10;item.emit('done',{},'completed');await manager.action('open',record.id);await manager.action('reveal',record.id);
  assert.deepEqual(opened,['/chosen/fixture.txt']);assert.deepEqual(revealed,['/chosen/fixture.txt']);
  const second=new Item('other.txt');ses.emit('will-download',{},second);await manager.action('cancel',manager.list()[0].id);
  assert.equal(manager.list()[0].state,'cancelled');
  const third=new Item('active.txt');ses.emit('will-download',{},third);manager.clear();assert.deepEqual(manager.list(),[]);
});
test('failed open is reported and interrupted files cannot be opened', async () => {
  const ses=new EventEmitter();const manager=createDownloads({publish(){},revealPanel(){},downloadsPath:()=>'/downloads',shell:{openPath:async()=> 'missing file'}});
  manager.attach(ses);const item=new Item();ses.emit('will-download',{},item);item.emit('done',{},'interrupted');
  await assert.rejects(manager.action('open',manager.list()[0].id));
  const done=new Item();ses.emit('will-download',{},done);done.emit('done',{},'completed');await assert.rejects(manager.action('open',manager.list()[0].id));
});
