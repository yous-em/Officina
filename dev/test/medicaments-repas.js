// Après node dev/build.js, lancer avec Playwright. Aucun accès réseau requis.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const site = path.resolve(__dirname, "../site");
(async () => {
  const browser = await chromium.launch(process.env.OFFICINA_CHROMIUM ? {executablePath: process.env.OFFICINA_CHROMIUM} : {});
  try {
    const page = await browser.newPage({viewport: {width: 375, height: 812}});
    const errors = [];
    page.setDefaultTimeout(4000);
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== "http://localhost") return route.abort();
      return route.fulfill({path: path.join(site, url.pathname)});
    });
    const sw = fs.readFileSync(path.join(site, "sw.js"), "utf8");
    for (const [, file] of sw.matchAll(/"\.\/([^"?]+)(?:\?[^"]*)?"/g))
      assert(fs.existsSync(path.join(site, file)), "Fichier hors ligne manquant " + file);
    await page.goto("http://localhost/index.html");
    assert.deepEqual(errors, []);
    await page.locator('[data-a="tab"][data-t="medicaments"]').first().click();
    const cases = [
      ["Secnol", "nitroimidazoles", /début du repas/],
      ["Flagyl", "nitroimidazoles", /au cours du repas selon le CM4/],
      ["Fasigyne", "nitroimidazoles", /de préférence en dehors des repas/],
      ["Tibéral", "nitroimidazoles", /après le repas du soir/],
      ["Tétralysal", "cyclines", /de préférence en dehors des repas/],
      ["Lipanthyl", "fibrates", /145 mg · avec ou sans repas/],
      ["Actonel", "bisphos", /immédiatement après le petit-déjeuner/],
      ["Duloxétine", "irsna", /Avec ou sans repas/],
      ["Lomexin", "azoles", /3 jours après en cas de mycose récidivante ou rebelle/],
      ["Monazol", "azoles", /si les signes persistent/i],
      ["Myleugyne", "azoles", /lendemain matin seulement/],
      ["Sporanox", "azoles", /immédiatement après un repas complet/],
      ["Quasym", "psychostim", /avant le petit-déjeuner/],
      ["Inipomp", "ipp", /1 heure avant/],
      ["Requip", "agonistes-dopa", /Requip LP · avec ou sans/],
      ["Jardiance", "gliflozines", /Invokana.*avant le premier repas/],
      ["Champix", "varenicline", /avec ou sans repas/],
      ["Inspra", "arm", /avec ou sans repas/],
      ["Tamiflu", "neuraminidase", /avec ou sans repas/],
      ["Motilium", "antidopa-emetique", /15 à 30 min avant les repas/]
    ];
    for (const [q, id, conseil] of cases) {
      await page.locator("#recherche").fill(q);
      await page.locator(`#liste-meds [data-id="${id}"]`).click();
      const section = page.locator("#f-posologies");
      assert.match(await section.innerText(), conseil, q);
      if (id === "nitroimidazoles") {
        assert.match(await page.locator(".spec").first().innerText(), conseil, q);
        assert.equal(await section.locator(".spec").count(), 4);
        assert.doesNotMatch(await section.innerText(), /Pendant les repas|PO, IV, Vag/);
        const first = await section.locator("tbody tr").first().innerText();
        assert.match(first, /500 mg/);
        assert.match(first, /7 jours/);
        assert.doesNotMatch(first, /2 g/);
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Débordement " + q);
      await page.locator('[data-a="cls-close"]').first().click();
    }
    assert.deepEqual(errors, []);
    console.log("Administration et recherche mobile OK", cases.length);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
