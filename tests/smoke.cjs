const { _electron: electron } = require('playwright-core');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'nemo-download-'));
  const server = http.createServer((req,res) => {
    if (req.url === '/file') { res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="fixture.txt"','Content-Length':12});res.end('Nemo fixture');return; }
    if (req.url === '/slow') { res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="slow.bin"','Content-Length':1048576});res.write(Buffer.alloc(1024));const timer=setInterval(()=>res.write(Buffer.alloc(1024)),100);res.on('close',()=>clearInterval(timer));return; }

    res.setHeader('Content-Type','text/html');
    res.end(`<title>${req.url === '/two' ? 'Second page' : 'First page'}</title><a href="/two">Next fixture page</a><h1>Local browser test</h1>`);
  }).listen(0,'127.0.0.1');
  await new Promise(resolve => server.on('listening',resolve));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
  let app;
  try {
    app = await electron.launch({ executablePath: require('electron'), args: [path.resolve(__dirname,'..')], env });
    const chrome = await app.firstWindow();
    await chrome.getByRole('heading',{name:/Your own corner/}).waitFor();
    const themeFrames = await chrome.evaluate(async () => {
      const frames = [];
      await window.nemo.command('theme', 'light');
      for (let i = 0; i < 22; i++) {
        await new Promise(requestAnimationFrame);
        frames.push([getComputedStyle(document.querySelector('.tab.active')).backgroundColor, getComputedStyle(document.querySelector('.navigation')).backgroundColor]);
      }
      return frames;
    });
    assert(themeFrames.every(([tab, toolbar]) => tab === toolbar), 'Tab and toolbar must share every intermediate theme color');
    await chrome.waitForFunction(()=>document.documentElement.dataset.theme==='light');
    await chrome.screenshot({path:path.resolve(__dirname,'../artifacts/light-theme.png')});
    await chrome.getByRole('button',{name:'Switch to dark mode'}).click();
    await chrome.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
    await chrome.screenshot({path:path.resolve(__dirname,'../artifacts/new-tab.png')});
    const address = chrome.getByRole('textbox',{name:'Address or search'});
    await address.fill(url); await address.press('Enter');
    await chrome.getByRole('tab',{name:'First page'}).waitFor();
    const remote = async code => app.evaluate(({webContents}, {url,code}) => {
      const wc = webContents.getAllWebContents().find(wc=>wc.getURL().startsWith(url));
      if (!wc) throw new Error('Fixture tab not found');
      return wc.executeJavaScript(code, true);
    },{url,code});
    const widths = await chrome.evaluate(async () => {
      await window.nemo.command('downloads', 'open');
      const samples = [];
      for (let i = 0; i < 28; i++) {
        await new Promise(requestAnimationFrame);
        samples.push(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--download-width')));
      }
      return samples;
    });
    assert(widths.filter(width => width > 0 && width < 340).length >= 5, 'Panel should push through intermediate widths');
    assert.equal(Math.round(widths.at(-1)), 340);
    assert.equal(await app.evaluate(({webContents,BrowserWindow},url)=>{const w=BrowserWindow.getAllWindows()[0];const child=w.contentView.children.find(v=>v.webContents?.getURL().startsWith(url));return w.getContentSize()[0]-child.getBounds().width;},url),340);
    await chrome.getByRole('button',{name:'Close downloads',exact:true}).click();
    await chrome.waitForFunction(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--download-width'))===0);
    assert.deepEqual(await remote('[typeof require, typeof process, typeof window.nemo]'),['undefined','undefined','undefined']);
    assert.equal(await remote('navigator.permissions.query({name:"geolocation"}).then(p=>p.state)'), 'denied');
    await remote('document.cookie="nemo_fixture=yes; path=/";localStorage.setItem("nemo_fixture","yes");document.querySelector("a").click()');
    await chrome.getByRole('tab',{name:'Second page'}).waitFor();
    await chrome.getByRole('button',{name:'Back',exact:true}).click();
    await chrome.getByRole('tab',{name:'First page'}).waitFor();
    assert.equal(await chrome.getByRole('button',{name:'Forward',exact:true}).isEnabled(),true);
    await remote('document.body.dataset.nemo = "kept";window.open("https://example.com")');
    assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length),1);
    await chrome.getByRole('button',{name:'New tab',exact:true}).click();
    await chrome.waitForFunction(()=>document.querySelectorAll('[role=tab]').length===2);
    assert.equal(await chrome.getByRole('tab').count(),2);
    await chrome.getByRole('tab',{name:'First page'}).click();
    await chrome.waitForFunction(()=>document.querySelector('[role=tab][aria-selected=true]')?.textContent==='First page');
    assert.equal(await remote('document.body.dataset.nemo'),'kept');
    await chrome.getByRole('tab',{name:'New voyage'}).click();
    await chrome.getByRole('heading',{name:/Your own corner/}).waitFor();
    await address.fill('javascript:alert(1)');await address.press('Enter');
    await chrome.getByRole('status').filter({hasText:'Only HTTP and HTTPS'}).waitFor();
    const prepareDownload = async name => app.evaluate(({webContents}, {url,file})=>{
      const wc=webContents.getAllWebContents().find(w=>w.getURL().startsWith(url));
      wc.session.once('will-download',(_event,item)=>item.setSavePath(file));
    },{url,file:path.join(temp,name)});
    await prepareDownload('fixture.txt');
    await remote('location.href="/file"');
    await chrome.getByRole('button',{name:'Open fixture.txt',exact:true}).waitFor();
    assert.equal(fs.readFileSync(path.join(temp,'fixture.txt'),'utf8'),'Nemo fixture');
    await chrome.getByRole('button',{name:'Close downloads',exact:true}).click();
    await chrome.getByRole('button',{name:'Downloads',exact:true}).click();
    await chrome.getByRole('button',{name:'Open fixture.txt',exact:true}).waitFor();
    await prepareDownload('slow.bin');await remote('location.href="/slow"');
    await chrome.getByRole('button',{name:'Cancel slow.bin',exact:true}).click();
    await chrome.getByText('Cancelled',{exact:true}).waitFor();
    await chrome.screenshot({path:path.resolve(__dirname,'../artifacts/downloads.png')});
    await chrome.getByRole('button',{name:'New session',exact:true}).click();
    await chrome.getByRole('status').filter({hasText:'fresh private session'}).waitFor();
    assert.equal(await chrome.getByRole('tab').count(),1);
    await chrome.getByText('No downloads yet',{exact:true}).waitFor();
    assert(fs.existsSync(path.join(temp,'fixture.txt')));
    await address.fill(url);await address.press('Enter');
    await chrome.getByRole('tab',{name:'First page'}).waitFor();
    assert.deepEqual(await remote('[document.cookie,localStorage.getItem("nemo_fixture")]'),['',null]);
    assert.equal(await app.evaluate(({webContents})=>webContents.getAllWebContents().filter(w=>w.getURL().startsWith('http:')).every(w=>{const p=w.getLastWebPreferences();return p.sandbox&&p.contextIsolation&&!p.nodeIntegration&&!p.preload;})),true);
    console.log('PASS: app launch, page navigation, history, tabs, protocol blocking, permissions, sandbox isolation and fresh session cleanup.');
  } finally { if(app) await app.close(); server.close(); fs.rmSync(temp,{recursive:true,force:true}); }
})().catch(error=>{console.error(error);process.exitCode=1;});
