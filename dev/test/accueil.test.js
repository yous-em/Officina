const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({executablePath:process.env.OFFICINA_CHROMIUM,args:["--no-sandbox"]});
  try {
    const p = await b.newPage({viewport:{width:390,height:844}});
    const errors = [];
    p.on("pageerror", e=>errors.push(e.message));
    await p.route("https://**",r=>r.abort());
    await p.goto(process.env.OFFICINA_URL);
    p.setDefaultTimeout(3000);
    const click = a=>p.locator(a).first().click();
    const tab = t=>click('nav [data-t="'+t+'"]');
    const card = ()=>p.locator(".home-reflex p").innerText();
    const remaining = ()=>p.evaluate(()=>JSON.parse(localStorage.getItem("officina.reflexes.v1")).left.length);
    assert.match(await p.locator('[lang="ar"][dir="rtl"]').textContent(),/الرَّحِيمِ/);
    const count = await remaining();
    const first = await card();
    await p.reload();
    assert.notEqual(await card(),first);
    await tab("cas"); await tab("accueil");
    await p.waitForLoadState();
    assert.equal(await remaining(),count-2);
    await tab("accueil");
    assert.equal(await remaining(),count-3);
    const texts = await p.evaluate(()=>{
      const all = [];
      const next = ()=>document.querySelector('[data-a="refl-autre"]').click();
      const n = JSON.parse(localStorage.getItem("officina.reflexes.v1")).size;
      while(JSON.parse(localStorage.getItem("officina.reflexes.v1")).left.length) next();
      for(let i=0;i<n;i++) { next(); all.push(document.querySelector(".home-reflex p").textContent); }
      return all;
    });
    assert.equal(new Set(texts).size,count+1);
    console.log(texts.length,"réflexes distincts");
    await p.evaluate(()=>{window.dispatchEvent(new Event("pagehide"));window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}));});
    assert.equal(await remaining(),count);
    await tab("ordonnances");
    await p.fill('[data-i="ordo-q"]',"clarithromycine");
    assert(await p.locator('#ordo-results [data-id="o1"]').count());
    await tab("fiches");
    console.log(await p.locator("#fc-liste .fc-entry").count(),"fiches de cours");
    await p.fill("#fc-recherche","verrues");
    await click('[data-id="dermato"]');
    await click('[data-a="passage"]');
    assert(await p.locator(".passage-actif").isVisible());
    await tab("medicaments");
    for (const id of ["fq","methotrexate","fluoropyr"]) {
      await click('[data-a="cls-open"][data-id="'+id+'"]');
      assert.equal(await p.locator(".vigilance summary").count(),2);
      await click(".vigilance summary");
      await click('[data-a="cls-close"]');
    }
    await p.goto(new URL("Officina.html",process.env.OFFICINA_URL).href);
    await tab("fiches");
    await click('.fc-entry:has-text("Antidépresseurs")');
    await p.locator(".ph3-map img").evaluate(img=>img.decode());
    await tab("accueil");
    for(const width of [320,390,768]) {
      await p.setViewportSize({width,height:844});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    assert.deepEqual(errors,[]);
    console.log("Accueil, recherche, vigilances et carte intégrée OK");
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
