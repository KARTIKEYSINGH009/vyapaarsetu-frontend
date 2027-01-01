import { cpSync, rmSync, mkdirSync, existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
// Binary Figma assets are stored base64 in git (snapshot push is text-only)
// and decoded here so a fresh clone reproduces the exact UI.
function decodeAssets(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) decodeAssets(full);
    else if (entry.name.endsWith('.b64.part001')) {
      const target = full.slice(0, -12);
      if (!existsSync(target)) {
        let encoded = '';
        for (let i = 1; ; i++) {
          const part = `${full.slice(0, -3)}${String(i).padStart(3, '0')}`;
          if (!existsSync(part)) break;
          encoded += readFileSync(part, 'utf8');
        }
        writeFileSync(target, Buffer.from(encoded, 'base64'));
      }
    }
  }
}
decodeAssets('figma-ui/public');
// Exact Figma v11 assets live at site root in the design (/crew, /team.webp...).
for (const name of ['crew','bridge.svg','favicon.png','film.vtt','robots.txt','team.webp','step0.webp','step1.webp','step2.webp','Echo.webp','Pico.webp','Kito.webp','Moss.webp','Aster.webp','Tally.webp']) {
  const src = `figma-ui/public/${name}`;
  if (existsSync(src)) cpSync(src, `public/${name}`, { recursive: true, force: true });
}
rmSync('public/figma-app', { recursive: true, force: true });
mkdirSync('public/figma-app', { recursive: true });
const vite = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite','build','--config','figma-ui/vite.config.ts'], { stdio:'inherit' });
process.exit(vite.status ?? 1);
