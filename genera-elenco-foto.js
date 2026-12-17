// Eseguito da Vercel a ogni pubblicazione: copia il sito in "public" e crea foto/elenco.json
// con l'elenco delle foto di ogni cartella. Non serve installare niente.
const fs = require('fs'), path = require('path');
const OUT = 'public', IMG = /\.(jpe?g|png|webp|gif|avif)$/i;
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync('sito', OUT, { recursive: true });
fs.cpSync('foto', path.join(OUT, 'foto'), { recursive: true });
const elenco = {}, coll = new Intl.Collator('it', { numeric: true, sensitivity: 'base' });
(function scan(dir, rel) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name), r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) scan(p, r);
    else if (IMG.test(e.name)) (elenco[rel] = elenco[rel] || []).push(e.name);
  }
})('foto', '');
for (const k in elenco) elenco[k].sort(coll.compare);
fs.writeFileSync(path.join(OUT, 'foto', 'elenco.json'), JSON.stringify(elenco));
console.log('Foto trovate:', Object.values(elenco).reduce((a, b) => a + b.length, 0), 'in', Object.keys(elenco).length, 'cartelle');
