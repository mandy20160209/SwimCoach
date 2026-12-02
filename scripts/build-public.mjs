// Publish only these browser assets; never copy the project folder or environment.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const publicAssets = ['index.html', 'styles.css', 'app.js', 'storage.js', 'sample-posture.svg'];
const root = new URL('../', import.meta.url);
const output = new URL('public/', root);

export function buildPublic() {
  mkdirSync(output, { recursive: true });
  const unexpected = readdirSync(output).filter(name => !publicAssets.includes(name));
  if (unexpected.length) throw new Error('The generated public folder contains unexpected files. Check it before building.');
  for (const name of publicAssets) copyFileSync(new URL(name, root), new URL(name, output));
  console.log(`Prepared ${publicAssets.length} public browser assets.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) buildPublic();
