// Talks to the Google Sheet through its Apps Script web app.
// Money data is held in memory only: nothing but the link and the sync key is kept on the device.
const Store = (() => {
  const PREFS = 'cashboard.prefs';
  let prefs = {}, docs = {}, revs = {}, queue = Promise.resolve(), onChange = () => {}, demo = false;
  try { prefs = JSON.parse(localStorage.getItem(PREFS)) || {}; } catch { /* private mode */ }

  async function call(body, p = prefs) {
    const r = await fetch(p.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: p.key, ...body }), redirect: 'follow', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error('network');
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j;
  }
  function accept(j) { docs = {}; revs = {}; for (const d of j.docs) { docs[d.path] = d.doc; revs[d.path] = d.rev; } onChange(docs); }
  const enqueue = f => { const p = queue.then(f); queue = p.catch(() => {}); return p; };
  const load = () => enqueue(async () => accept(await call({ op: 'load' })));

  // Each save names the revision it started from, so two devices can't silently overwrite each other.
  const write = (path, doc) => enqueue(async () => {
    try {
      const j = await call({ op: 'write', path, doc, rev: revs[path] || 0 });
      if (doc) { docs[path] = JSON.parse(JSON.stringify(doc)); revs[path] = j.rev; } else { delete docs[path]; delete revs[path]; }
      onChange(docs);
    } catch (e) {
      if (e.message === 'conflict') accept(await call({ op: 'load' }));
      throw e;
    }
  });
  return {
    get on() { return !!(prefs.url && prefs.key); },
    get size() { return Object.keys(docs).length; },
    listen(f) { onChange = f; }, load,
    async connect(url, key) {
      const p = { url, key }, j = await call({ op: 'load' }, p);
      prefs = p; try { localStorage.setItem(PREFS, JSON.stringify(p)); } catch { /* stays for this visit */ }
      accept(j);
    },
    forget() { prefs = {}; docs = {}; revs = {}; try { localStorage.removeItem(PREFS); } catch { /* nothing stored */ } },
    doc: path => ({ set: d => write(path, d), delete: () => write(path, null) }),
    backup: () => JSON.stringify({ cashboard: 1, docs }, null, 1),
    restore: d => enqueue(async () => { await call({ op: 'restore', docs: d }); accept(await call({ op: 'load' })); })
  };
})();
