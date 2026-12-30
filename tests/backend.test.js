// node tests/backend.test.js
const assert = require('assert'), s = require('./fake-sheet')();
const doc = { acct: 'Main', from: '2026-01-01', to: '2026-01-31', imported: '2026-02-01', rows: [{ d: '2026-01-02', t: '=SUM(1)', a: 5.5, w: 'A' }, { d: '2026-01-03', t: 'Shop', a: -2, w: '' }] };
assert.equal(JSON.parse(s.post('{"key":"no","op":"load"}')).error, 'bad-key');
assert.equal(JSON.parse(s.post('nope')).error, 'bad-request');
assert.equal(s.call({ op: 'write', path: '../x', doc: {} }).error, 'bad-request');
assert.equal(s.call({ op: 'write', path: 'tx/a', doc, rev: 0 }).rev, 1);
assert.equal(s.call({ op: 'write', path: 'tx/a', doc, rev: 0 }).error, 'conflict');
assert.equal(s.call({ op: 'write', path: 'tx/man-1', doc: { acct: 'Main', from: '2026-02-01', to: '2026-02-01', manual: true, rows: [] }, rev: 0 }).rev, 1);
s.call({ op: 'write', path: 'config/x', doc: { n: 1 }, rev: 0 }); s.call({ op: 'write', path: 'config/x', doc: { n: 2 }, rev: 1 });
let d = Object.fromEntries(s.call({ op: 'load' }).docs.map(x => [x.path, x]));
assert.deepEqual(d['tx/a'].doc, doc); assert.equal(d['tx/man-1'].doc.manual, true); assert.equal(d['config/x'].doc.n, 2); assert.equal(d['config/x'].rev, 2);
s.call({ op: 'write', path: 'tx/man-1', doc: null, rev: 1 });
d = Object.fromEntries(s.call({ op: 'load' }).docs.map(x => [x.path, x])); assert.deepEqual(Object.keys(d).sort(), ['config/x', 'tx/a']); assert.deepEqual(d['tx/a'].doc, doc);
s.call({ op: 'restore', docs: { 'config/y': { n: 3 } } }); assert.deepEqual(s.call({ op: 'load' }).docs.map(x => x.path), ['config/y']);
console.log('backend ok');
