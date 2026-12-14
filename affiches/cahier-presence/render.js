// Cahier de présence du RCA : fiche seule, récapitulatif seul et cahier complet (PDF A4) + aperçus PNG
// usage : PW=$(npm root -g)/playwright node render.js
const { chromium } = require(process.env.PW || 'playwright');
const path = require('path');
const SORTIES = [
  ['fiche-presence', 'fiche'],
  ['recapitulatif-mensuel', 'recap'],
  // couverture + mode d'emploi + 3 mois de 9 séances (lundi et jeudi) suivis de leur récapitulatif
  ['cahier-presence-3-mois', 'couverture,guide,fiche*9,recap,fiche*9,recap,fiche*9,recap'],
];
(async () => {
  const b = await chromium.launch();
  for (const [nom, pages] of SORTIES) {
    const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
    p.on('pageerror', (e) => { console.error('ERREUR', e.message); process.exitCode = 1; });
    await p.goto('file://' + path.join(__dirname, 'cahier.html') + '?pages=' + encodeURIComponent(pages), { waitUntil: 'networkidle' });
    await p.waitForSelector('body[data-pret]');
    const deborde = await p.evaluate(() => [...document.querySelectorAll('.page')].flatMap((pg, i) => {
      const r = pg.getBoundingClientRect();
      return [...pg.querySelectorAll('.body > *, .foot')].filter((e) => e.getBoundingClientRect().bottom > r.bottom + .5).map(() => i + 1);
    }));
    if (deborde.length) { console.error(nom, 'débordement pages', [...new Set(deborde)]); process.exitCode = 1; }
    await p.pdf({ path: path.join(__dirname, nom + '.pdf'), width: '210mm', height: '297mm', printBackground: true });
    if (nom !== 'cahier-presence-3-mois') {
      await p.setViewportSize({ width: 794, height: 1123 });
      await p.screenshot({ path: path.join(__dirname, nom + '.png'), clip: { x: 0, y: 0, width: 794, height: 1123 } });
    }
    console.log(nom, await p.evaluate(() => document.querySelectorAll('.page').length), 'page(s)');
    await p.close();
  }
  await b.close();
})();
