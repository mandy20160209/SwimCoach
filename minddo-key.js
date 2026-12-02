// Server only. Node 22+, no packages. Never import this file in the page.
import { existsSync } from 'node:fs';
const envPath = new URL('./.env', import.meta.url);
if (process.env.VERCEL !== '1' && existsSync(envPath)) process.loadEnvFile(envPath);

let cached = null;
let pending = null;

function keyError(message, fix) {
  console.warn('SwimCoach fix:', fix);
  const error = new Error(message);
  error.fix = fix;
  return error;
}

export async function getKey(forceRefresh = false) {
  if (forceRefresh) cached = null;
  if (cached && cached.expiresAt > Date.now()) return cached.apiKey;
  if (pending) return pending;
  pending = lookupKey();
  try { return await pending; } finally { pending = null; }
}

async function lookupKey() {
  const url = process.env.KEYGEN_URL;
  const token = process.env.KEYGEN_TOKEN;
  if (!url || !token || url === 'paste-here' || token === 'paste-here') {
    throw keyError('The AI key service is not configured.', 'Add KEYGEN_URL and KEYGEN_TOKEN to the server environment.');
  }
  let response;
  try {
    response = await fetch(url.replace(/\/+$/, '') + '/api/lookup-key', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000) });
  } catch {
    throw keyError('The AI key service could not be reached.', 'Check KEYGEN_URL and the server internet connection.');
  }
  let data = {};
  try { data = await response.json(); } catch { /* handled below */ }
  if (data?.error) {
    throw keyError(data.error.message || 'The AI key service could not provide a key.', data.error.fix || 'Check the MindDo key service settings.');
  }
  data = data || {};
  if (!response.ok || typeof data.apiKey !== 'string' || !data.apiKey || !data.expiresAt) {
    throw keyError('The AI key service did not return a usable key.', 'Check the MindDo URL, token, and key service response.');
  }
  const expiresAt = typeof data.expiresAt === 'number' ? data.expiresAt * 1000 : Date.parse(data.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    throw keyError('The AI key service returned an expired key.', 'Check the MindDo key expiration and try again.');
  }
  cached = { apiKey: data.apiKey, expiresAt };
  return cached.apiKey;
}

export function clearKey() { cached = null; }

// The server passes a function that makes its OpenAI request with this key.
// Refresh only for HTTP 401; a failed lookup or second rejection is not retried.
export async function withOpenAIKey(request) {
  const ask = async () => {
    try { return await request(await getKey()); }
    catch (error) {
      if (error.status === 401 || error.statusCode === 401) return { status: 401 };
      throw error;
    }
  };
  let response = await ask();
  if (response.status === 401) {
    clearKey();
    response = await ask();
  }
  if (response.status === 401) {
    clearKey();
    throw keyError('The AI key was rejected.', 'Check the key supplied by MindDo.');
  }
  return response;
}
