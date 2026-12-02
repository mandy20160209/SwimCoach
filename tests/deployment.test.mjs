import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { buildPublic, publicAssets } from '../scripts/build-public.mjs';

test('Vercel public output contains only the page assets, with no server or secret files', () => {
  buildPublic();
  const output = new URL('../public/', import.meta.url);
  assert.deepEqual(readdirSync(output).sort(), [...publicAssets].sort());
  for (const name of publicAssets) {
    assert.deepEqual(readFileSync(new URL(name, output)), readFileSync(new URL(`../${name}`, import.meta.url)));
  }
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)));
  assert.equal(config.outputDirectory, 'public');
  assert.ok(config.functions['api/coach.py'].includeFiles.includes('BRIEF.md'));
});

test('Node server helper never loads a local environment file on Vercel', async () => {
  const load = process.loadEnvFile;
  const previous = process.env.VERCEL;
  process.env.VERCEL = '1';
  process.loadEnvFile = () => assert.fail('Vercel must read injected environment variables only');
  try { await import('../minddo-key.js?vercel-env-check'); }
  finally {
    process.loadEnvFile = load;
    if (previous === undefined) delete process.env.VERCEL; else process.env.VERCEL = previous;
  }
});
