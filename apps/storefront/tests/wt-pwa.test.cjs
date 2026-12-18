const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');

test('manifest uses standalone mode and complete same-origin PNG icon metadata', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/wt-manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.start_url, '/');
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(i => i.sizes === size + 'x' + size);
    assert.ok(icon);
    assert.equal(icon.src, '/pwa-icons/' + size + '.png');
    assert.equal(icon.type, 'image/png');
  }
  assert.ok(manifest.icons.some(i => i.sizes === '512x512' && i.purpose.includes('maskable')));
  const layout = fs.readFileSync(path.join(root, 'src/app/layout.tsx'), 'utf8');
  assert.match(layout, /manifest: '\/wt-manifest\.webmanifest'/);
  assert.match(layout, /<PwaInstall\s*\/>/);
});

test('service worker caches only the offline document and never intercepts mutations or API fetches', async () => {
  const handlers = {};
  const cached = [];
  const deleted = [];
  const offline = { body: 'offline' };
  const ctx = {
    URL, Response,
    self: { location: { origin: 'https://test.worktasker.se' }, addEventListener: (name, fn) => { handlers[name] = fn; } },
    caches: {
      open: async () => ({ add: async url => cached.push(url), match: async () => offline }),
      keys: async () => ['wt-pwa-offline-v0', 'unrelated-cache'],
      delete: async key => deleted.push(key)
    },
    fetch: async () => { throw new Error('Offline'); }
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'public/wt-sw.js'), 'utf8'), ctx);
  let work;
  handlers.install({ waitUntil: p => { work = p; } });
  await work;
  assert.deepEqual(cached, ['/wt-offline.html']);
  handlers.activate({ waitUntil: p => { work = p; } });
  await work;
  assert.deepEqual(deleted, ['wt-pwa-offline-v0']);
  for (const request of [
    { method: 'POST', mode: 'navigate', url: 'https://test.worktasker.se/payment' },
    { method: 'GET', mode: 'cors', url: 'https://test.worktasker.se/api/account' },
    { method: 'GET', mode: 'navigate', url: 'https://other.example/' }
  ]) {
    handlers.fetch({ request, respondWith: () => assert.fail('Unexpected interception') });
  }
  let response;
  handlers.fetch({ request: { method: 'GET', mode: 'navigate', url: 'https://test.worktasker.se/account' }, respondWith: p => { response = p; } });
  assert.equal(await response, offline);
  assert.deepEqual(cached, ['/wt-offline.html']);
});
