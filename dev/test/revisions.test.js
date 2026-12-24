const assert=require("node:assert/strict");
const { chromium }=require("playwright");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.OFFICINA_CHROMIUM,args:["--no-sandbox"]});
  try {
    const p=await b.newPage({viewport:{width:360,height:780}});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.route("https://**",r=>r.abort());
    await p.goto(new URL("Officina.html",process.env.OFFICINA_URL).href);
    const click=(a,s="")=>p.locator(`[data-a="${a}"]${s}`).first().click();
    const tab=t=>click("tab",`[data-t="${t}"]`);
    const txt=()=>p.locator("main").innerText();
    await click("seance-du-jour");
    await click("rev-montrer");
    await click("maitrise");
    await click("rev-montrer");
    await click("rev-note",'[data-g="2"]');
    await click("rev-close");
    await tab("progres");
    await p.locator("summary").filter({hasText:"Carnet d’erreurs (1)"}).click();
    await click("erreurs"); await click("rev-montrer"); await click("rev-note",'[data-g="4"]');
    await click("rev-close");
    assert.match(await txt(),/Carnet d’erreurs \(0\)/);
    await tab("cas"); await click("mystere"); assert.match(await txt(),/Patient mystère/);
    await click("cas-next"); await click("cas-q"); await click("cas-next");
    await p.fill("#hyp","Réponse à garder");
    await p.reload(); await tab("accueil"); await click("reprendre");
    assert.equal(await p.inputValue("#hyp"),"Réponse à garder");
    await click("cas-close"); await tab("ordonnances");
    await click("tirage-ordo"); assert.match(await txt(),/Ordonnance mystère/);await click("ordo-close");
    for(const id of ["o56","o57"]){
      await click("ordo-open",`[data-id="${id}"]`); await click("ordo-valider"); await click("ordo-valider");
      assert.match(await txt(),/100 %/);assert.doesNotMatch(await txt(),/NaN|undefined|0\/0/);
      await click("ordo-save");await click("ordo-close");
    }
    await tab("medicaments");
    await p.fill("#recherche","migraine");await click("cls-open",'[data-id="bb"]');
    await p.locator("summary").filter({hasText:"Comparer deux classes"}).click();
    await p.selectOption('[data-i="comparer"]',"iec");
    assert.match(await txt(),/Points à retenir/);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log("Maîtrise, carnet, reprise, tirages, conformité et comparaison validés.");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
