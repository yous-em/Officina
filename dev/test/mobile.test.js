const assert = require("node:assert/strict");
const { chromium, devices } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.OFFICINA_CHROMIUM, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage(devices["iPhone 13"]);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(process.env.OFFICINA_URL || pathToFileURL(path.resolve(__dirname, "../dist/index.html")).href);
    const click = (action, other = "") => page.locator(`[data-a="${action}"]${other}`).first().click();
    const session = await page.context().newCDPSession(page);
    const scrollY = () => page.evaluate(() => window.scrollY);
    async function swipe() {
      const touch = (type, y) => session.send("Input.dispatchTouchEvent", {
        type, touchPoints: type === "touchEnd" ? [] : [{ x: 160, y }] });
      await touch("touchStart", 590);
      for (let y = 520; y >= 170; y -= 70) await touch("touchMove", y);
      await touch("touchEnd");
    }
    assert.equal(await page.locator("main .hero h2").textContent(), "Séance du jour");
    const reflexe = page.locator("main .home-reflex h1");
    assert.equal(await reflexe.textContent(), "Réflexe au comptoir");
    assert(await reflexe.evaluate(h => h.getBoundingClientRect().bottom < document.querySelector("nav").getBoundingClientRect().top));
    assert(await page.locator("main .card.tap > svg").first().evaluate(svg => svg.getBoundingClientRect().width <= 20));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const navbar = () => page.locator("nav").evaluate(nav => nav.getBoundingClientRect().top);
    const homeNav = await navbar();
    await swipe();
    await page.waitForFunction(() => window.scrollY > 50);
    assert(await scrollY() > 50);
    assert.equal(await navbar(), homeNav);

    await click("tab", '[data-t="fiches"]');
    const titres = await page.locator("#fc-liste .fc-entry strong").allTextContents();
    assert(titres.includes("Hypertension artérielle"));
    assert(titres.includes("Bronchite / Pneumonie"));
    for (const titre of ["Anxiété, insomnie & fatigue", "Dermatologie", "Ophtalmologie – Otologie", "Premiers soins & Urgences", "Pathologies du sportif", "Sevrage Tabagique", "Le voyageur"]) {
      assert(titres.includes(titre), titre);
    }
    for (const section of await page.locator("#fc-liste > section").all()) {
      const noms = await section.locator(".fc-entry strong").allTextContents();
      assert.deepEqual(noms, [...noms].sort((a,b) => a.localeCompare(b,"fr",{sensitivity:"base"})));
    }
    await click("fiche-ouvrir", '[data-id="voyage"]');
    const heading = page.getByRole("heading", { name: "Le voyageur", exact: true });
    await heading.waitFor();
    await swipe();
    await page.waitForFunction(() => window.scrollY > 30);
    assert.equal(await heading.count(), 1);
    assert(page.url().endsWith("#fiches/voyage"));

    await click("tab", '[data-t="examens"]');
    await click("epreuve-choix", '[data-id="o20"]');
    await click("epreuve-lancer");
    const reponse = page.getByLabel("Ta réponse");
    await reponse.fill("Mon brouillon");
    await click("epreuve-annuler");
    await click("epreuve-garder");
    assert.equal(await reponse.inputValue(), "Mon brouillon");
    await page.getByRole("button", { name: "‹ Examens", exact: true }).click();
    await click("epreuve-annuler");
    await click("epreuve-annuler-ok");
    await click("epreuve-choix", '[data-id="o21"]');
    await click("epreuve-lancer");
    assert.equal(await reponse.inputValue(), "");
    await reponse.fill("Nouvelle copie");
    await click("epreuve-confirmer");
    await click("epreuve-remettre");
    assert(await page.getByRole("heading", { name: "Correction et relecture" }).isVisible());
    async function noter(value) {
      await page.getByRole("spinbutton", { name: "Ma note sur 20" }).fill(value);
      await page.getByRole("button", { name: "Enregistrer la note" }).click();
    }
    await noter("12.5");
    await click("epreuve-liste");
    await click("epreuve-choix", '[data-id="o21"]');
    await click("epreuve-lancer");
    await reponse.fill("Deuxième copie");
    await click("epreuve-confirmer");
    await click("epreuve-remettre");
    await noter("16");
    await click("epreuve-liste");
    const notes = page.locator('.epreuve-ligne').filter({ has: page.locator('[data-a="epreuve-choix"][data-id="o21"]') });
    assert.deepEqual(await notes.locator('.note-essai b').allTextContents(), ["16/20", "12,5/20"]);
    assert.equal(await notes.locator('.note-essai small').count(), 2);

    await click("tab", '[data-t="medicaments"]');
    assert.equal(await page.locator("#med-support").count(), 0);
    await page.locator("#recherche").fill("Cellcept");
    await click("cls-open", '[data-id="antipurines"]');
    assert(await page.getByRole("heading", { name: /Immunosuppresseurs inhibiteurs de la synthèse des purines/ }).isVisible());
    assert.match(await page.locator("main").textContent(), /Prévention du rejet/);
    await click("cls-close");

    await page.locator("#recherche").fill("Acénocoumarol");
    await click("cls-open", '[data-id="avk"]');
    assert(await page.getByRole("heading", { name: "Antivitamines K (AVK)" }).isVisible());
    assert(await page.getByRole("heading", { name: "Mécanisme", exact: true }).isVisible());
    await click("cls-close");

    await page.locator("#recherche").fill("Janumet");
    await click("cls-open", '[data-id="antidiabetiques-assoc"]');
    assert(await page.getByRole("heading", { name: "À retenir en analyse d’ordonnance" }).isVisible());
    assert(await page.locator("mark").filter({hasText: "100 mg/j de sitagliptine"}).isVisible());
    await click("cls-close");

    await page.locator("#recherche").fill("Leqvio");
    await click("cls-open", '[data-id="arn-pcsk9"]');
    assert(await page.getByRole("heading", { name: "ARN interférents ciblant PCSK9" }).isVisible());
    assert(await page.locator("mark").filter({hasText: "284 mg sous-cutanés"}).isVisible());
    await click("cls-close");

    await page.locator("#recherche").fill("Créon");
    await click("cls-open", '[data-id="enzymes-pancreatiques"]');
    assert(await page.getByRole("heading", { name: "Enzymes pancréatiques de substitution", exact: true }).isVisible());
    assert.match(await page.locator("main").textContent(), /Substitution enzymatique/);

    await click("tab", '[data-t="fiches"]');
    await click("fiche-ouvrir", '[data-id="menopause"]');
    assert(await page.getByRole("heading", { name: "Ménopause", exact: true }).isVisible());
    assert.match(await page.getByRole("article").filter({ hasText: "Replens Hydratation vaginale" }).innerText(), /tous les trois jours/);
    assert(await page.getByAltText("Replens Hydratation vaginale").count());
    await click("cas-par-cours", '[data-id="menopause"]');
    assert.equal(await page.locator('[data-a="cas-open"]').count(), 6);
    await click("cas-open", '[data-id="chalumeau-secheresse"]');
    await click("cas-next");
    for (const id of ["q1", "q2", "q3", "q4"]) await page.locator(`[data-q="${id}"]`).click();
    await click("cas-next");
    await page.locator("#hyp").fill("Sécheresse au quotidien sans signe d’alerte");
    await click("cas-next");
    await page.getByRole("button", { name: /Proposer un hydratant non hormonal/ }).click();
    await click("cas-next");
    assert(await page.getByRole("heading", { name: "Bonne décision" }).isVisible());
    assert.match(await page.getByRole("article").filter({ hasText: "Replens Hydratation vaginale" }).innerText(), /tous les trois jours/);
    await click("cas-auto", '[data-v="juste"]');
    await click("cas-save");
    await click("cas-close");
    assert.deepEqual(await page.locator('[data-a="cas-open"][data-id="chalumeau-secheresse"] .note-essai b').allTextContents(), ["20/20", "—"]);
    await click("cas-open", '[data-id="chalumeau-secheresse"]');
    await click("cas-next");
    await page.locator('[data-q="q1"]').click();
    await click("cas-next");
    await page.locator("#hyp").fill("Sécheresse");
    await click("cas-next");
    await page.getByRole("button", { name: /Proposer un hydratant non hormonal/ }).click();
    await click("cas-next");
    await click("cas-auto", '[data-v="incomplet"]');
    await click("cas-save");
    await click("cas-close");
    const caseNotes = page.locator('[data-a="cas-open"][data-id="chalumeau-secheresse"] .note-essai');
    assert.notEqual(await caseNotes.first().locator("b").textContent(), "20/20");
    assert.equal(await caseNotes.last().locator("b").textContent(), "20/20");
    assert.equal(await caseNotes.locator("small").count(), 2);
    await click("cas-apprendre");
    await page.getByRole("heading", { name: "Ménopause", exact: true }).waitFor();
    await click("tab", '[data-t="cas"]');
    await page.locator("#cas-cours").selectOption("petit");
    assert.equal(await page.locator('[data-a="cas-open"]').count(), 37);
    await page.getByLabel("Rechercher un cas").fill("cas n°37 tabac");
    assert.equal(await page.locator('[data-a="cas-open"]').count(), 1);
    assert.equal(await page.locator('[data-a="cas-open"]').getAttribute("data-id"), "petit-ed1-37");
    await page.getByLabel("Rechercher un cas").fill("introuvable");
    assert(await page.getByText("Aucun cas ne correspond.").isVisible());

    await click("tab", '[data-t="examens"]');
    const savedNotes = page.locator('.epreuve-ligne').filter({ has: page.locator('[data-a="epreuve-choix"][data-id="o21"]') });
    assert.deepEqual(await savedNotes.locator('.note-essai b').allTextContents(), ["16/20", "12,5/20"]);
    await click("epreuve-mode", '[data-mode="calendrier"]');
    await click("exam-ouvrir");
    await page.getByLabel("Matière ou épreuve").fill("Prise en charge · PH5");
    await page.getByLabel("Date (si connue)").fill("2099-01-25");
    await page.getByLabel("Format", { exact: true }).selectOption("ed");
    await page.getByLabel("Fiche à réviser").selectOption("menopause");
    await page.getByLabel("Chapitres prioritaires et consignes").fill("Revoir le conseil au comptoir");
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    assert(await page.getByText("Revoir le conseil au comptoir").isVisible());
    await click("tab", '[data-t="accueil"]');
    await page.reload();
    await click("exam-calendrier");
    assert(await page.getByText(/25 janvier 2099/).isVisible());
    await page.getByRole("button", { name: "Réviser la fiche" }).click();
    assert(await page.getByRole("heading", { name: "Ménopause", exact: true }).isVisible());
    await click("tab", '[data-t="examens"]');
    await click("exam-pratiquer", '[data-v="ed"]');
    assert(await page.getByRole("heading", { name: "ED 1 · M. Petit · partie 1" }).isVisible());
    await click("epreuve-mode", '[data-mode="calendrier"]');
    await click("exam-ouvrir", '[data-id]');
    await page.getByLabel("Matière ou épreuve").fill("Dispensation · PH5");
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    assert(await page.getByText("Dispensation · PH5").isVisible());
    await click("exam-ouvrir", '[data-id]');
    await page.getByText("Retirer cette épreuve", { exact: true }).click();
    await click("exam-retirer");
    assert.equal(await page.getByText("Dispensation · PH5").count(), 0);

    assert.deepEqual(errors, []);
    console.log("Viewport iPhone, flèches, défilement tactile, abandon, recherche, calendrier et nouvelle copie vérifiés.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
