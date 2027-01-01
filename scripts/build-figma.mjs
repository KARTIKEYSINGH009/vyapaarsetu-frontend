import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
// Exact Figma v11 assets live at site root in the design (/crew, /team.webp...).
for (const name of ['crew','bridge.svg','favicon.png','film.vtt','robots.txt','team.webp','step0.webp','step1.webp','step2.webp','Echo.webp','Pico.webp','Kito.webp','Moss.webp','Aster.webp','Tally.webp']) {
  const src = `figma-ui/public/${name}`;
  if (existsSync(src)) cpSync(src, `public/${name}`, { recursive: true, force: true });
}
rmSync('public/figma-app', { recursive: true, force: true });
mkdirSync('public/figma-app', { recursive: true });
const vite = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite','build','--config','figma-ui/vite.config.ts'], { stdio:'inherit' });
process.exit(vite.status ?? 1);
