// Exécuter après node dev/build.js avec Playwright disponible.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
(async()=>{
  const browser=await chromium.launch(process.env.OFFICINA_CHROMIUM ? {executablePath:process.env.OFFICINA_CHROMIUM} : {});
  try{
    const page=await browser.newPage({viewport:{width:375,height:812},timezoneId:"Europe/Paris"});
    page.setDefaultTimeout(4000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",route=>{
      const u=new URL(route.request().url());
      if(u.origin!=="http://localhost"||!u.pathname.startsWith("/dev/src/")&&!["/index.html","/neuropsy-ph3.js","/neuropsy-ph3.css"].includes(u.pathname))return route.abort();
      return route.fulfill({path:path.join(__dirname,"../site",u.pathname)});
    });
    await page.clock.setFixedTime(new Date("2030-04-04T21:59:00Z"));
    await page.goto("http://localhost/index.html#planning");
    const plan={
      courses:[{id:"D-10",dates:["04/04"]}],
      agenda:[
        {date:"2030-04-04",items:[{id:"D-10:0",label:"Un cours",kind:"D"},{id:"x",label:"Déplacé",archive:true}]},
        {date:"2030-04-05",items:[{id:"x2",label:"Nouvel exercice",kind:"X"}]}
      ]
    };
    await page.setInputFiles("#pl-file",{name:"suivi.html",mimeType:"text/html",buffer:Buffer.from('<script id="data" type="application/json">'+JSON.stringify(plan)+'</script>')});
    await page.locator(".pl-list input").check();
    await page.reload();
    assert.equal(await page.locator(".pl-list input").isChecked(),true);
    assert.match(await page.locator(".pl-stats").innerText(),/1 \/ 1/);
    await page.clock.setFixedTime(new Date("2030-04-04T22:01:00Z"));
    await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
    assert.equal(await page.locator("#pl-date").inputValue(),"2030-04-05");
    assert.equal(await page.locator(".pl-list input").isChecked(),false);
    await page.click("nav [data-t=accueil]");
    await page.locator(".pl-mini").waitFor();
    await page.clock.setFixedTime(new Date("2030-04-05T22:01:00Z"));
    await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
    assert.equal(await page.locator(".pl-mini").count(),0);
    assert.deepEqual(errors,[]);
    console.log("Planning OK");
  }finally{await browser.close()}
})().catch(err=>{console.error(err); process.exitCode=1});
