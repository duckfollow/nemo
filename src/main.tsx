import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, RotateCw, Plus, X, ShieldCheck, Search, Square, RotateCcw, Info, Sun, Moon, type LucideIcon } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/noto-sans-thai';
import './style.css';
type Tab = { id: string; title: string; url: string; loading: boolean; error: string; back: boolean; forward: boolean };
type State = { theme: 'dark' | 'light'; tabs: Tab[]; activeId: string; message: string; clearing: boolean };
declare global { interface Window { nemo: { command: (action: string, value?: string) => Promise<void>; state: () => Promise<State>; onState: (callback: (state: State) => void) => () => void; onFocus: (callback: () => void) => () => void } } }
const icons = {
  back: ArrowLeft, forward: ArrowRight, reload: RotateCw, plus: Plus,
  close: X, shield: ShieldCheck, search: Search, stop: Square,
  reset: RotateCcw, launch: ArrowUpRight, info: Info, sun: Sun, moon: Moon,
} satisfies Record<string, LucideIcon>;
function Icon({ name }: { name: keyof typeof icons }) {
  const Component = icons[name];
  return <Component size={20} strokeWidth={1.6} aria-hidden="true" focusable="false"/>;
}
function App() {
  const [state, setState] = useState<State>({ theme: 'dark', tabs: [], activeId: '', message: '', clearing: false });
  const [address, setAddress] = useState('');
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState('');
  const addressRef = useRef<HTMLInputElement>(null);
  const tab = state.tabs.find(item => item.id === state.activeId);
  const command = (action: string, value?: string) => { setLocalError(''); void window.nemo.command(action, value).catch(() => setLocalError('The browser command could not complete.')); };
  useEffect(() => {
    let live = true;
    const off = window.nemo.onState(next => { if (live) setState(next); });
    void window.nemo.state().then(next => { if (live) setState(next); });
    const focus = window.nemo.onFocus(() => { addressRef.current?.focus(); addressRef.current?.select(); });
    return () => { live = false; off(); focus(); };
  }, []);
  useEffect(() => { setAddress(tab?.url ?? ''); }, [tab?.url, tab?.id]);
  useEffect(() => { document.documentElement.dataset.theme = state.theme; }, [state.theme]);
  const submit = (value: string) => { if (value.trim()) command('navigate', value); };
  const status = localError || state.message || tab?.error;
  return <>
    <header className="chrome">
      
      <div className="tabline"><span className="browser-brand" title="Nemo"><img src="./brand/nemo-mark.svg" alt="Nemo"/></span><div className="tabs" role="tablist" aria-label="Browser tabs">{state.tabs.map(item => <div className={'tab ' + (item.id === state.activeId ? 'active' : '')} key={item.id}>
        <button role="tab" aria-selected={item.id === state.activeId} onClick={() => command('select', item.id)}><span className={'tab-dot ' + (item.loading ? 'loading' : '')}/><span>{item.title}</span></button><button className="close-tab" aria-label={'Close ' + item.title} onClick={() => command('close', item.id)}><Icon name="close"/></button>
      </div>)}</div><button className="icon-button" title="New tab (⌘/Ctrl+T)" aria-label="New tab" onClick={() => command('new')}><Icon name="plus"/></button></div>
      <div className="navigation"><button className="icon-button" aria-label="Back" disabled={!tab?.back} onClick={() => command('back')}><Icon name="back"/></button><button className="icon-button" aria-label="Forward" disabled={!tab?.forward} onClick={() => command('forward')}><Icon name="forward"/></button><button className="icon-button" aria-label={tab?.loading ? 'Stop loading' : 'Reload'} disabled={!tab?.url} onClick={() => command(tab?.loading ? 'stop' : 'reload')}><Icon name={tab?.loading ? 'stop' : 'reload'}/></button>
        <form className="address" onSubmit={event => { event.preventDefault(); submit(address); }}><span title={tab?.url?.startsWith('http:') ? 'HTTP connection is not encrypted' : 'Session data is temporary; this does not hide your IP'} className={tab?.url?.startsWith('http:') ? 'insecure' : ''}><Icon name={tab?.url ? 'shield' : 'search'}/></span><input ref={addressRef} aria-label="Address or search" placeholder="Search privately or enter a website" value={address} onChange={event => setAddress(event.target.value)} spellCheck={false} autoComplete="off" autoCapitalize="off"/><kbd>⌘ L</kbd></form>
        <button className="fresh-session" aria-label="New session" aria-busy={state.clearing} disabled={state.clearing} onClick={() => command('clear')} title="Close all tabs and clear this session"><Icon name="reset"/></button>
        <button className="theme-toggle" aria-label={state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={state.theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={() => command('theme', state.theme === 'dark' ? 'light' : 'dark')}><Icon name={state.theme === 'dark' ? 'sun' : 'moon'}/></button>
      </div>
      <div className={'statusline ' + (status ? 'notice' : '')} role="status">{status || (tab?.url?.startsWith('http:') ? 'HTTP · connection is not encrypted' : '')}</div>
    </header>
    <footer className="session-status" aria-label="Session privacy status"><span><Icon name="shield"/> Temporary session</span><span>Permissions blocked by default</span><span className="session-ip"><Icon name="info"/> IP address is not hidden</span></footer>
    {!tab?.url && <main className="new-tab"><div className="ocean-waves" aria-hidden="true"><svg viewBox="0 0 1600 160" preserveAspectRatio="none"><g className="wave-track wave-back"><path d="M-1600 95Q-1400 35-1200 95T-800 95T-400 95T0 95T400 95T800 95T1200 95T1600 95T2000 95T2400 95T2800 95T3200 95"/></g><g className="wave-track wave-front"><path d="M-1600 115Q-1400 65-1200 115T-800 115T-400 115T0 115T400 115T800 115T1200 115T1600 115T2000 115T2400 115T2800 115T3200 115"/></g></svg></div><section className="welcome"><span className="eyebrow">A FRESH START, EVERY SESSION.</span><div className="compass"><img src="./brand/nemo-mark.svg" alt="Nemo"/></div><h1>Your own corner<br/>of the <em>open web.</em></h1><p>Browse at your own pace.<br/>A temporary space for your tabs, searches, and discoveries.</p><form className="home-search" onSubmit={event => { event.preventDefault(); submit(draft); }}><Icon name="search"/><input aria-label="Search the web" value={draft} onChange={event => setDraft(event.target.value)} placeholder="Where would you like to go?" autoComplete="off"/><button aria-label="Search"><Icon name="launch"/></button></form><span className="search-note">Searches go to DuckDuckGo. Websites still see your IP address.</span></section><footer className="home-footer"><div><Icon name="shield"/><span><strong>Your session, your control</strong><small>No saved browsing history. No persistent website profile.</small></span></div><div><Icon name="info"/><span><strong>Privacy with clear boundaries.</strong><small>No Tor or VPN. Not yet audited for sensitive browsing.</small></span></div></footer></main>}
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
