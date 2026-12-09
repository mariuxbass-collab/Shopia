importScripts('./config.js', './quotes.js', './db.js');

async function pickStoicQuote() {
  const st = await DB.get('state', {});
  const workerUrl = (st && st.workerUrl) || (typeof CFG !== 'undefined' ? CFG.worker : '');

  if (workerUrl && !workerUrl.includes('TU-USUARIO') && Math.random() < 0.65) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 5000);
      const res = await fetch(workerUrl.replace(/\/$/, '') + '/quote', { signal: ctl.signal });
      clearTimeout(timer);
      const j = await res.json();
      if (j && j.text) return j;
    } catch (_err) {
      // Fallback a citas locales si el worker no responde
    }
  }

  let pool = Array.isArray(LOCAL_QUOTES) ? [...LOCAL_QUOTES] : [];
  if (st && st.includeCustom !== false && Array.isArray(st.customQuotes) && st.customQuotes.length) {
    pool = pool.concat(
      st.customQuotes.map((c) => ({
        text: c.text,
        author: c.author || 'Reflexión Propia',
      }))
    );
  }
  if (!pool.length) {
    return {
      text: 'Tienes poder sobre tu mente, no sobre los acontecimientos externos.',
      author: 'Marco Aurelio',
    };
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let payload = null;
      if (event.data) {
        try {
          payload = event.data.json();
        } catch (_e) {
          payload = null;
        }
      }
      const q = payload && payload.text ? payload : await pickStoicQuote();
      const cleanText = String(q.text || '').replace(/^[«"]|[»"]$/g, '');
      await self.registration.showNotification(q.author || 'Oráculo Estoico', {
        body: '«' + cleanText + '»',
        icon: './icon-192.png',
        badge: './icon-192.png',
        vibrate: [120, 60, 120],
        tag: 'oraculo-' + Date.now(),
        renotify: true,
        data: { quote: q, url: './?from=push' },
      });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
