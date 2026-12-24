const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "../dist/index.html"), "utf8");
const script = fs.readFileSync(path.join(__dirname, "../dist/neuropsy-ph3.js"), "utf8") + "\n" + html.match(/<script>([\s\S]*?)<\/script>/)[1];
const storage = new Map();
let now = Date.parse("2026-12-06T12:00:00Z");
let hash = "";
const location = {
  get hash() { return hash; },
  set hash(value) { hash = "#" + value.replace(/^#/, ""); }
};
const boot = () => {
  const handlers = {}, main = { scrollTop: 0 }, timers = [];
  const app = {
    innerHTML: "",
    querySelector: () => main,
    addEventListener: (event, fn) => { const prev = handlers[event]; handlers[event] = prev ? e => { prev(e); fn(e); } : fn; }
  };
  const ctx = {
    window: { addEventListener() {}, scrollTo() {} }, location,
    document: { getElementById: id => id === "app" ? app : null },
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } },
    localStorage: { getItem: id => storage.get(id), setItem: (id, value) => storage.set(id, value) },
    setInterval: (fn, delay) => timers.push({ fn, delay })
  };
  vm.runInNewContext(script, ctx, { filename: "Officina" });
  return {
    click(a, props = {}) {
      const match = new RegExp('<button[^>]+data-a="' + a + '"[^>]*>');
      assert(match.test(app.innerHTML), a);
      handlers.click({ target: { closest: () => ({ dataset: { a, ...props } }) } });
    },
    input(i, value) { handlers.input({ target: { dataset: { i }, value } }); },
    text(expected) { assert(app.innerHTML.includes(expected), expected); },
    hidden(expected) { assert(!app.innerHTML.includes(expected), expected); },
    count(pattern) { return [...app.innerHTML.matchAll(pattern)].length; },
    tick(ms) { now += ms; timers.find(timer => timer.delay === 250).fn(); },
    restore(backup) {
      handlers.change({ target: { id: "sv-fichier", dataset: {}, files: [{ text: async () => JSON.stringify(backup) }] } });
      return new Promise(resolve => setImmediate(resolve));
    }
  };
};
const saved = () => JSON.parse(storage.get("officina.v1"));
let ui = boot();
const submit = () => { ui.click("epreuve-confirmer"); ui.click("epreuve-remettre"); };
const tab = t => ui.click("tab", { t });

(async () => {
  ui.hidden("Je sais appliquer");
  ui.click("seance-du-jour");
  ui.input("rev-reponse", "Réponse test <b>");
  ui.click("rev-montrer");
  ui.text("Réponse test &lt;b&gt;");
  ui.click("rev-note", { g: "1" });
  ui.click("rev-close");
  tab("progres");
  ui.text("Revoir une carte");

  tab("examens");
  assert.equal(ui.count(/data-a="epreuve-choix"/g), 10);
  ui.click("epreuve-choix", { id: "o20" });
  ui.click("epreuve-lancer");
  ui.hidden("Correction et relecture");
  assert.equal(ui.count(/class="ligne"/g), 6);
  ui.input("epreuve-texte", "Mes points de vigilance");
  ui = boot();
  ui.text("Mes points de vigilance");
  submit();
  ui.text("Annale sans corrigé");
  ui.click("epreuve-relire", { id: "p1", v: "non" });
  tab("accueil");
  tab("progres");
  ui.text("Antibiotiques de l&#39;enfant");
  ui.text("Relire ma copie"); // Les autres corrections pédiatriques sont partielles.

  tab("examens");
  ui.click("epreuve-mode", { mode: "ed" });
  assert.equal(ui.count(/data-a="epreuve-choix"/g), 32);
  ui.click("epreuve-choix", { id: "petit-ed1-6" });
  ui.text("Cas n°6");
  ui.input("epreuve-duree", "1");
  ui.click("epreuve-lancer");
  ui.text("Temps restant");
  ui.hidden("Questions attendues");
  ui.input("epreuve-texte", "Questions à poser");
  ui.tick(61_000);
  ui.text("Questions attendues");
  ui.text("Cromabak 20 mg/mL");
  ui.text("Questions à poser");
  assert.equal(saved().simulations.active, null);

  ui.click("epreuve-liste");
  ui.click("epreuve-mode", { mode: "oral" });
  ui.click("epreuve-tirage");
  ui.click("epreuve-lancer");
  assert(ui.count(/class="ligne"/g) >= 4);
  submit();
  ui.text("Médicaments à réviser");

  ui.click("epreuve-liste");
  ui.click("epreuve-mode", { mode: "perso" });
  ui.click("epreuve-nouveau");
  ui.input("sujet-titre", "Mon annale");
  ui.input("sujet-enonce", "Exercice 1\nExercice 2");
  ui.input("sujet-corrige", "Ce texte est le corrigé");
  ui.click("epreuve-ajouter");
  const sujet = Object.keys(saved().simulations.sujets)[0];
  ui.click("epreuve-choix", { id: sujet });
  ui.click("epreuve-lancer");
  ui.text("Exercice 2");
  ui.hidden("Ce texte est le corrigé");
  submit();
  ui.text("Ce texte est le corrigé");
  ui.click("epreuve-liste");
  ui.click("epreuve-copie", { id: "perso:" + sujet });
  ui.text("Ce texte est le corrigé");

  tab("accueil");
  tab("progres");
  const backup = saved();
  await ui.restore({ v: 1, cards: {}, reviews: [], attempts: [], days: {} });
  ui.text("Progression restaurée depuis le fichier.");
  assert.deepEqual(saved().simulations, { active: null, copies: {}, sujets: {} });
  await ui.restore(backup);
  assert.equal(Object.keys(saved().simulations.copies).length, 4);
  console.log("Annales, ED, oral, sujet personnel, flashcard et restauration vérifiés.");
})().catch(error => { console.error(error); process.exitCode = 1; });
