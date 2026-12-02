import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

test('progress survives reload and contains no photo or credential data', () => {
  const data = new Map();
  const context = { window: {}, localStorage: { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) } };
  const source = readFileSync(new URL('../storage.js', import.meta.url), 'utf8');
  vm.runInNewContext(source, context);
  context.window.SwimCoachStorage.write({ level: 'learning', completedLessons: ['body'], quizAnswer: 'coach' });
  context.window.SwimCoachStorage.addCheck('Ask your coach about your body line.');
  vm.runInNewContext(source, context);
  const saved = context.window.SwimCoachStorage.read();
  assert.equal(saved.level, 'learning');
  assert.equal(saved.completedLessons[0], 'body');
  assert.equal(saved.checks.length, 1);
  assert.equal(saved.quizAnswer, 'coach');
  assert.ok(!/apiKey|KEYGEN_TOKEN|data:image/.test([...data.values()].join('')));
  assert.ok(context.window.SwimCoachStorage.samples.every(item => item.demo));
  assert.ok(context.window.SwimCoachStorage.reset());
  assert.equal(context.window.SwimCoachStorage.read().level, '');
});

test('unavailable storage does not crash the page', () => {
  const context = { window: {}, localStorage: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } } };
  vm.runInNewContext(readFileSync(new URL('../storage.js', import.meta.url), 'utf8'), context);
  assert.equal(context.window.SwimCoachStorage.write({ level: 'new' }).saved, false);
});
