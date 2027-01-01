import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const manifest = JSON.parse(readFileSync('assets.manifest.json', 'utf8'));
for (const [target, expected] of Object.entries(manifest)) {
  let encoded = '';
  for (let i = 1; ; i += 1) {
    const part = `${target}.b64.part${String(i).padStart(3, '0')}`;
    if (!existsSync(part)) break;
    encoded += readFileSync(part, 'utf8').trim();
  }
  if (!encoded) throw new Error(`Missing encoded asset parts for ${target}`);
  const data = Buffer.from(encoded, 'base64');
  const sha256 = createHash('sha256').update(data).digest('hex');
  if (data.length !== expected.bytes || sha256 !== expected.sha256) {
    throw new Error(`Asset verification failed for ${target}`);
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data);
}
console.log(`Verified and decoded ${Object.keys(manifest).length} production assets.`);
