import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getKey, clearKey, withOpenAIKey } from '../minddo-key.js';

test('MindDo cache, expiry, errors, and one OpenAI refresh', async () => {
  const originalFetch = globalThis.fetch;
  const originalWarn = console.warn;
  const originalNow = Date.now;
  const savedUrl = process.env.KEYGEN_URL;
  const savedToken = process.env.KEYGEN_TOKEN;
  const fixes = [];
  let calls = 0;
  let now = 1900000000000;
  process.env.KEYGEN_URL = 'https://minddo.example/';
  process.env.KEYGEN_TOKEN = 'test-token';
  Date.now = () => now;
  console.warn = (...args) => fixes.push(args);
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(url, 'https://minddo.example/api/lookup-key');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    return { ok: true, json: async () => ({ apiKey: `key-${calls}`, expiresAt: new Date(now + 10000).toISOString() }) };
  };
  try {
    clearKey();
    assert.deepEqual(await Promise.all([getKey(), getKey()]), ['key-1', 'key-1']);
    assert.equal(calls, 1);
    now += 9999;
    assert.equal(await getKey(), 'key-1');
    now++;
    assert.equal(await getKey(), 'key-2');
    let requests = 0;
    const response = await withOpenAIKey(async key => {
      requests++;
      assert.equal(key, requests === 1 ? 'key-2' : 'key-3');
      return { status: requests === 1 ? 401 : 200 };
    });
    assert.equal(response.status, 200);
    assert.equal(requests, 2);
    requests = 0;
    await assert.rejects(withOpenAIKey(async () => { requests++; throw Object.assign(new Error('rejected'), { status: 401 }); }), /key was rejected/);
    assert.equal(requests, 2);
    clearKey();
    calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return { ok: false, json: async () => ({ error: { message: 'Token expired', fix: 'Replace the MindDo token' } }) };
    };
    await assert.rejects(withOpenAIKey(async () => assert.fail('OpenAI must not be called')), error => error.message === 'Token expired' && error.fix === 'Replace the MindDo token');
    assert.equal(calls, 1);
    assert.deepEqual(fixes.at(-1), ['SwimCoach fix:', 'Replace the MindDo token']);
  } finally {
    clearKey();
    globalThis.fetch = originalFetch;
    console.warn = originalWarn;
    Date.now = originalNow;
    if (savedUrl === undefined) delete process.env.KEYGEN_URL; else process.env.KEYGEN_URL = savedUrl;
    if (savedToken === undefined) delete process.env.KEYGEN_TOKEN; else process.env.KEYGEN_TOKEN = savedToken;
  }
});
