// IndexedDB compartida entre la aplicación y el Service Worker
var DB = {
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('oraculo', 1);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains('kv')) {
          r.result.createObjectStore('kv');
        }
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  },
  async get(k, d) {
    const db = await this.open();
    return new Promise((res) => {
      const q = db.transaction('kv').objectStore('kv').get(k);
      q.onsuccess = () => res(q.result !== undefined ? q.result : d);
      q.onerror = () => res(d);
    });
  },
  async set(k, v) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction('kv', 'readwrite');
      t.objectStore('kv').put(v, k);
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
    });
  },
};
