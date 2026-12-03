import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLogger, createRequestId, installGlobalErrorLogging, logger } from '../src/utils/logger.js';
import { fetchApi } from '../src/utils/api.js';

test('production filtering, safe fields and throwing sinks', () => {
  const records = [];
  const log = createLogger({ development: false, level: 'warn', sink: (_, line) => records.push(JSON.parse(line)) });
  log.debug('hidden');
  log.info('hidden');
  log.error('safe.event', { password: 'secret', token: 'secret', body: { password: 'secret' },
    path: '/api/products?token=secret', error: new Error('private-input'), source: 'test' });
  assert.equal(records.length, 1);
  assert.equal(records[0].path, '/api/products');
  assert.deepEqual(records[0].error, { type: 'Error' });
  assert.doesNotMatch(JSON.stringify(records), /secret|private-input/);
  const broken = createLogger({ level: 'debug', sink() { throw new Error('sink failed'); } });
  assert.doesNotThrow(() => broken.error('safe.event'));
  assert.match(createRequestId(), /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i);
});

test('API requests carry correlation, preserve response bodies and record HTTP/network/cancellation failures', async t => {
  const records = [];
  for (const level of ['debug', 'warn', 'error']) t.mock.method(logger, level, (event, context) => records.push({ level, event, ...context }));
  const removed = [];
  globalThis.localStorage = { getItem: () => 'token-secret', removeItem: key => removed.push(key) };
  globalThis.window = { location: { href: '' } };
  t.after(() => { delete globalThis.localStorage; delete globalThis.window; });
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url, options };
    return new Response('{"ok":true}', { status: 200, headers: { 'X-Request-ID': options.headers.get('x-request-id') } });
  });
  const response = await fetchApi('/products?token=query-secret', {
    method: 'POST', body: '{"password":"body-secret"}', headers: [['content-type', 'application/custom']],
  });
  assert.equal(await response.text(), '{"ok":true}');
  assert.equal(sent.options.headers.get('authorization'), 'Bearer token-secret');
  assert.equal(sent.options.headers.get('content-type'), 'application/custom');
  assert.equal(records[0].requestId, sent.options.headers.get('x-request-id'));
  assert.equal(records[0].level, 'debug');
  globalThis.fetch = async () => new Response('{}', { status: 401 });
  await fetchApi('/users/login', {}, { authenticated: false });
  assert.equal(removed.length, 0);
  assert.equal(window.location.href, '');
  await fetchApi('/products');
  assert.deepEqual(removed, ['userToken', 'userData']);
  assert.equal(window.location.href, '/login');
  globalThis.fetch = async () => new Response('{}', { status: 500 });
  await fetchApi('/products');
  assert.equal(records.at(-1).level, 'error');
  const networkError = new TypeError('Failed to fetch');
  globalThis.fetch = async () => { throw networkError; };
  await assert.rejects(fetchApi('/products'), error => error === networkError);
  assert.equal(records.at(-1).event, 'http.request.network_error');
  const abort = new Error('cancelled'); abort.name = 'AbortError';
  globalThis.fetch = async () => { throw abort; };
  await assert.rejects(fetchApi('/products'), error => error === abort);
  assert.equal(records.at(-1).event, 'http.request.cancelled');
  assert.equal(records.at(-1).level, 'debug');
  assert.ok(!records.some(record => record.headers || record.body || record.token));
});

test('global handlers record errors without suppressing browser handling and can be removed', t => {
  const records = [];
  t.mock.method(logger, 'error', event => records.push(event));
  const target = new EventTarget();
  const cleanup = installGlobalErrorLogging(target);
  const error = new Event('error', { cancelable: true });
  target.dispatchEvent(error);
  target.dispatchEvent(new Event('unhandledrejection'));
  assert.deepEqual(records, ['app.uncaught_error', 'app.unhandled_rejection']);
  assert.equal(error.defaultPrevented, false);
  cleanup();
  target.dispatchEvent(new Event('error'));
  assert.equal(records.length, 2);
});
