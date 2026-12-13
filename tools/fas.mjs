// Skriver fältet "fas" (+ "fasText") i konceptfilen, så att Carl ser läget i Kontrolltornet.
//   node tools/fas.mjs "bygger spelet" "Pussel och lösare klara, grafiken ritas"
import fs from 'fs';
const F = 'D:/GamesProjects/studio/fabrik/koncept/k-202612132026-1.json';
const [fas, fasText = ''] = process.argv.slice(2);
const j = JSON.parse(fs.readFileSync(F, 'utf8'));
j.fas = fas; j.fasText = fasText; j.fasTid = new Date().toISOString();
fs.writeFileSync(F, JSON.stringify(j, null, 2) + '\n');
console.log('fas:', fas, '–', fasText);
