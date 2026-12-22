import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import api, { getStoredAccessToken, requestActivity, setStoredAccessToken } from '../src/services/api.js';
import { catalogService } from '../src/services/catalogService.js';
import { universityService } from '../src/services/universityService.js';

async function serve(t, handler) {
  const oldStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const cache = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: key => cache.get(key),
    setItem: (key, value) => cache.set(key, value),
    removeItem: key => cache.delete(key),
  } });
  const previous = api.defaults.baseURL;
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    const result = handler(req, res);
    res.end(JSON.stringify(result));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  api.defaults.baseURL = 'http://127.0.0.1:' + server.address().port;
  t.after(() => {
    server.close();
    api.defaults.baseURL = previous;
    if (oldStorage) Object.defineProperty(globalThis, 'sessionStorage', oldStorage);
    else delete globalThis.sessionStorage;
  });
}

test('university editor sends Bearer tokens on writes and reads raw form values', async t => {
  const requests = [];
  await serve(t, req => {
    requests.push([req.method, req.url, req.headers.authorization]);
    return { data: { id: 3, type: 'public', name: 'Sample' } };
  });
  setStoredAccessToken('admin');
  assert.equal((await universityService.create({ name: 'Sample' })).type, 'Public');
  assert.equal((await universityService.getEditable(3)).type, 'public');
  await universityService.update(3, { name: 'Renamed' });
  assert.deepEqual(requests, [
    ['POST', '/universities', 'Bearer admin'],
    ['GET', '/universities/3', undefined],
    ['PATCH', '/universities/3', 'Bearer admin'],
  ]);
});

test('protected writes retry once with the refreshed Bearer token', async t => {
  const requests = [];
  await serve(t, (req, res) => {
    requests.push([req.url, req.headers.authorization]);
    if (req.url === '/auth/refresh') return { accessToken: 'new' };
    if (req.headers.authorization !== 'Bearer new') res.statusCode = 401;
    return { data: {} };
  });
  setStoredAccessToken('expired');
  await catalogService.setSaved('majors', 5, true);
  assert.deepEqual(requests, [
    ['/saved-majors', 'Bearer expired'],
    ['/auth/refresh', undefined],
    ['/saved-majors', 'Bearer new'],
  ]);
  assert.equal(getStoredAccessToken(), 'new');
  assert.equal(requestActivity.isBusy(), false);
});

test('an expired refresh session stops retries and clears the old token', async t => {
  let calls = 0;
  await serve(t, (req, res) => {
    calls++;
    res.statusCode = 401;
    return { message: 'Login required' };
  });
  setStoredAccessToken('old');
  await assert.rejects(catalogService.registration(4), { status: 401, message: 'Login required' });
  assert.equal(calls, 2);
  assert.equal(getStoredAccessToken(), null);
  assert.equal(requestActivity.isBusy(), false);
});

test('progress stays active until every overlapping request settles, including errors', async t => {
  const events = [];
  t.after(requestActivity.subscribe(() => events.push(requestActivity.isBusy())));
  const first = Promise.withResolvers();
  const second = Promise.withResolvers();
  const started = Promise.withResolvers();
  const slow = api.get('/slow', { adapter: () => first.promise });
  const fast = api.get('/fast', { adapter: () => { started.resolve(); return second.promise; } });
  await started.promise;
  assert.equal(requestActivity.isBusy(), true);
  second.resolve({ status: 200, data: {} });
  await fast;
  assert.equal(requestActivity.isBusy(), true);
  first.reject(new Error('Connection lost'));
  await assert.rejects(slow, { isNetworkError: true });
  assert.deepEqual(events, [true, false]);
});

test('cancelled requests release the loading indicator', async () => {
  const signal = AbortSignal.abort();
  await assert.rejects(api.get('/cancelled', { signal }), { code: 'ERR_CANCELED' });
  assert.equal(requestActivity.isBusy(), false);
});

test('the generic catalog client also respects the university deletion guard', async t => {
  const requests = [];
  await serve(t, (req, res) => {
    requests.push([req.method, req.url]);
    res.statusCode = 503;
    return { message: 'Unavailable on TiDB' };
  });
  await assert.rejects(catalogService.remove('universities', 3), { status: 503 });
  assert.deepEqual(requests, [['GET', '/universities/3/guarded-delete']]);
});
