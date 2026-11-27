const path = require('node:path');
const { randomUUID } = require('node:crypto');
function createDownloads({ publish, revealPanel, downloadsPath, shell }) {
  const records = new Map();
  let progressTimer;
  function progress() {
    if (!progressTimer) progressTimer = setTimeout(() => { progressTimer = null; publish(); }, 100);
  }
  function attach(ses) {
    ses.on('will-download', (_event, item) => {
      const name = path.basename(item.getFilename().replace(/\\/g, '/')) || 'download';
      item.setSaveDialogOptions({ defaultPath: path.join(downloadsPath(), name) });
      const record = { id: randomUUID(), name, received: 0, total: item.getTotalBytes(), state: 'progressing', path: '', item };
      // Keep session-only history bounded, without deleting saved files.
      if (records.size >= 100) for (const [id, old] of records) if (!old.item) { records.delete(id); break; }
      records.set(record.id, record); revealPanel(); publish();
      item.on('updated', (_event, state) => {
        record.received = item.getReceivedBytes(); record.total = item.getTotalBytes(); record.state = state; progress();
      });
      item.once('done', (_event, state) => {
        record.state = state; record.received = item.getReceivedBytes(); record.total = item.getTotalBytes();
        record.path = state === 'completed' ? item.getSavePath() : ''; record.item = null; publish();
      });
    });
  }
  function list() { return [...records.values()].reverse().map(({ id, name, received, total, state }) => ({ id, name, received, total, state })); }
  async function action(action, id) {
    const record = records.get(id);
    if (!record) throw new Error('Download not found.');
    if (action === 'cancel') { if (record.item) record.item.cancel(); return; }
    if (record.state !== 'completed' || !record.path) throw new Error('This download is not complete.');
    if (action === 'open') { const error = await shell.openPath(record.path); if (error) throw new Error('The downloaded file could not be opened.'); }
    else if (action === 'reveal') shell.showItemInFolder(record.path);
    else throw new Error('Unknown download action.');
  }
  function clear() { for (const record of records.values()) record.item?.cancel(); records.clear(); publish(); }
  return { attach, list, action, clear };
}
module.exports = { createDownloads };
