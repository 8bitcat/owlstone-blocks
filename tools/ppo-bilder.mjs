// Bilderna till produktsidans prov (Product Page Optimization, bonus 13, app/tools/asc-ppo.mjs): variant B visar samma
// butiksbilder som standard, men klostret som byggs först. Standardordningen (tools/shot.mjs --butik) är
// drag, kombo, film, dagens, kloster; variant B blir kloster, film, dagens, drag, kombo.
//   node tools/ppo-bilder.mjs      app/store/skarmbilder/<en|sv>/ → app/store/skarmbilder/<en|sv>-b/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORDNING = [5, 3, 4, 1, 2];   // ny plats 1..5 ← standardbildens nummer
for (const sprak of ['en', 'sv']) {
  const fran = path.join(ROOT, 'app/store/skarmbilder', sprak), till = path.join(ROOT, 'app/store/skarmbilder', `${sprak}-b`);
  fs.mkdirSync(till, { recursive: true });
  for (const prefix of ['iphone69', 'iphone65', 'ipad']) {
    ORDNING.forEach((gammal, i) => fs.copyFileSync(path.join(fran, `${prefix}-${gammal}.png`), path.join(till, `${prefix}-${i + 1}.png`)));
  }
  console.log(`✓ ${sprak}-b: ${ORDNING.length} bilder × 3 storlekar`);
}
