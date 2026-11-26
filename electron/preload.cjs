const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('nemo', {
  command: (action, value) => ipcRenderer.invoke('nemo:command', { action, value }),
  state: () => ipcRenderer.invoke('nemo:state'),
  onState: callback => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('nemo:state', listener);
    return () => ipcRenderer.removeListener('nemo:state', listener);
  },
  onFocus: callback => {
    const listener = () => callback();
    ipcRenderer.on('nemo:focus-address', listener);
    return () => ipcRenderer.removeListener('nemo:focus-address', listener);
  },
});
