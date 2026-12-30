// Talks to the Google Sheet through its Apps Script web app.
// Money data is held in memory only: nothing but the link and the sync key is kept on the device.
const Store = (() => {
  const PREFS = 'cashboard.prefs';
  let prefs = {}, docs = {}, revs = {}, queue = Promise.resolve(), onChange = () => {}, demo = false;
  try { prefs = JSON.parse(localStorage.getItem(PREFS)) || {}; } catch { /* private mode */ }

  // Every failure gets a short code, so the page can say what actually went wrong.
  async function call(body, p = prefs, again = body.op === 'load') {
    let r;
    try {
      r = await fetch(p.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: p.key, ...body }), redirect: 'follow', referrerPolicy: 'no-referrer' });
    } catch {
      // Loading changes nothing, so one dropped connection is worth a second try.
      if (again) { await new Promise(f => setTimeout(f, 800)); return call(body, p, false); }
      throw new Error(navigator.onLine === false ? 'offline' : 'blocked');
    }
    if (!r.ok) throw new Error('http-' + r.status);
    const t = await r.text();
    let j;
    try { j = JSON.parse(t); } catch { throw new Error('not-json'); }
    if (j.error) throw new Error(j.error);
    return j;
  }
  function accept(j) { docs = {}; revs = {}; for (const d of j.docs) { docs[d.path] = d.doc; revs[d.path] = d.rev; } try { onChange(docs); } catch (e) { console.error(e); throw new Error('app: ' + e.message); } }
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
  // A setup code is the saved link and key in letters and digits only, with a check at the end so a cut-off copy is caught.
  const sum = t => { let n = 7; for (const c of t) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n.toString(16).padStart(8, '0'); };
  const pack = p => { const t = p.url + ' ' + p.key; return 'CB1' + [...new TextEncoder().encode(t)].map(b => b.toString(16).padStart(2, '0')).join('') + sum(t); };
  const unpack = c => {
    const m = /^CB1((?:[0-9a-f]{2})+)([0-9a-f]{8})$/i.exec(c.replace(/\s+/g, ''));
    if (!m) return null;
    const t = new TextDecoder().decode(Uint8Array.from(m[1].match(/../g), b => parseInt(b, 16)));
    return sum(t) === m[2].toLowerCase() ? { url: t.split(' ')[0], key: t.split(' ')[1] || '' } : null;
  };
  return {
    code: () => pack(prefs), unpack,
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
