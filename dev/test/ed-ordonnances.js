// node dev/test/ed-ordonnances.js
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(path.resolve(__dirname,"../..",p),"utf8");
const pack=process.argv[2] ? fs.readFileSync(process.argv[2],"utf8") : null;
const ctx=vm.createContext({localStorage:{getItem:()=>pack}});
const files=[...read("index.html").matchAll(/<script defer src="(dev\/src\/[^"?]+\.js)(\?[^"]*)?"/g)];
for (const [,file,version] of files) {
  assert.ok(read("sw.js").includes("./"+file+version),file+" absent du cache");
  if (/\/(data\d*|ed-ordonnances|core|entrainement|revisions)\.js$/.test(file))
    vm.runInContext(read(file),ctx,{filename:file});
}
const {seances,ordos,src,domaines,notions,core}=vm.runInContext("({seances:ENTRAINEMENT.seances,ordos:ORDOS.concat(CAS_SANS_ANOMALIE),src:SRC,domaines:DOMAINES,notions:NOTIONS,core:CORE})",ctx);
const index=new Map(ordos.map(o=>[o.id,o]));
assert.equal(index.size,ordos.length);
if(!pack) {
  for(const s of seances)for(const id of s.ids) assert.ok(index.has(id),id);
  console.log("Catalogue public vérifié. Pour tester les ED locaux, préciser le chemin du fichier JSON en argument.");
  process.exit(0);
}
assert.equal(seances.filter(s=>s.ue==="Dispensation").length,10);
assert.equal(seances.filter(s=>s.ue==="Commentaire").length,13);
assert.equal(new Set(seances.map(s=>s.ue+s.prof+s.num)).size,seances.length);
for(const s of seances){
  assert.ok(s.ids.length,s.label);
  for(const id of s.ids) assert.ok(index.get(id)?.problemes.length,s.label+" "+id);
}
const hbp=seances.find(s=>s.prof==="Boulin" && s.ue==="Dispensation" && s.num===3);
assert.equal(hbp.ids[0],"o58");
assert.equal(index.get("o58").lignes.length,11);
for(const o of ordos.filter(o=>Number(o.id.slice(1))>=58)){
  assert.ok(o.domaines.every(d=>domaines[d]),o.id);
  for(const p of o.problemes){
    assert.ok(p.lignes.every(id=>o.lignes.some(l=>l.id===id)),o.id);
    assert.ok(p.sources.every(k=>src[k]) && notions[p.notion],o.id);
  }
  const flags=o.problemes.map(p=>({ligne:p.cle[0],sfpc:p.sfpc[0],inter:p.interv[0],priorite:p.priorite,partenaires:[]}));
  const auto=Object.fromEntries(o.problemes.map(p=>[p.id,{mecanisme:"juste",conduite:"juste"}]));
  const {score,max}=core.scoreOrdo(core.corrigerOrdo(o,flags),auto);
  assert.ok(score===max && max>0,o.id);
}
console.log(seances.length+" séances, "+index.size+" ordonnances. Liens, sources et notation vérifiés.");
