import { createHash } from 'node:crypto';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const assets = [
  'public/alps.webp', 'public/body0.webp', 'public/body1.webp', 'public/body2.webp',
  'public/body3.webp', 'public/body4.webp', 'public/body5.webp', 'public/favicon.png',
  'public/favicon.svg', 'public/founder.webp', 'public/team.webp', 'public/voyage.webp',
  'public/assets/table-empty.webp', 'public/assets/prop-calculator.webp', 'public/assets/prop-clipboard.webp',
  'public/assets/prop-directory.webp', 'public/assets/prop-envelopes.webp', 'public/assets/prop-magnifier.webp',
  'public/assets/prop-mug.webp', 'public/assets/prop-notebook.webp', 'public/assets/prop-papers.webp',
  'public/assets/prop-stamp.webp',
  'public/vyapaarsetu.mp4', 'src/data/postal.json',
];
const manifest = {};
for (const target of assets) {
  const data = readFileSync(target);
  manifest[target] = {
    sha256: createHash('sha256').update(data).digest('hex'),
    bytes: data.length,
  };
  for (let i = 1; existsSync(`${target}.b64.part${String(i).padStart(3, '0')}`); i += 1) {
    rmSync(`${target}.b64.part${String(i).padStart(3, '0')}`);
  }
  const encoded = data.toString('base64');
  for (let offset = 0, part = 1; offset < encoded.length; offset += 60000, part += 1) {
    writeFileSync(
      `${target}.b64.part${String(part).padStart(3, '0')}`,
      encoded.slice(offset, offset + 60000),
    );
  }
}
writeFileSync('assets.manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Encoded ${assets.length} production assets for text-only GitHub snapshots.`);
