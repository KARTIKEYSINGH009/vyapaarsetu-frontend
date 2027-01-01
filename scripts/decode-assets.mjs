import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
for (const dir of ['public','src/data']) {
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.b64.part001')) continue;
    const target = `${dir}/${name.slice(0,-12)}`;
    if (existsSync(target) && target !== 'public/vyapaarsetu.mp4') continue;
    let enc='';
    for (let i=1;;i++) { const part=`${dir}/${name.slice(0,-3)}${String(i).padStart(3,'0')}`; if(!existsSync(part)) break; enc+=readFileSync(part,'utf8'); }
    writeFileSync(target, Buffer.from(enc,'base64'));
  }
}
