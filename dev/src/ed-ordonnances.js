// Le contenu des dossiers importés reste local, hors de la sauvegarde de progression.
const ED_LOCAUX = (() => {
  const key = "officina.ed.ph5.v1";
  const empreinte = "f8c065bf961bb60c023a1a298e12f1eadcbea1c192f51b4cff3c2683edf83df5";
  function lire(texte) {
    const data=JSON.parse(texte);
    if(data?.format!=="officina-ed-v1" || !Array.isArray(data.ordos) || data.ordos.length!==13) throw Error();
    const ids=new Set();
    for(const o of data.ordos) {
      if(!/^o(5[89]|6\d|70)$/.test(o.id)||ids.has(o.id)||!o.lignes?.length||!o.problemes?.length) throw Error();
      ids.add(o.id);
      for(const p of o.problemes) {
        if(!/^ed-\d+-p\d+$/.test(p.notion)||!["reg","suivi","inap","poso","pe"].includes(p.niveau)||p.statut!=="partiel") throw Error();
        if(!p.sources.every(k=>Object.hasOwn(data.src,k)||Object.hasOwn(SRC,k))) throw Error();
      }
    }
    for (const [k,v] of Object.entries(data.src)) {
      if(!/^(ed[A-Za-z]+|sourceED\d+)$/.test(k)||Object.hasOwn(SRC,k))throw Error();
      if(v.url && !/^https:\/\/(www\.ema\.europa\.eu|base-donnees-publique\.medicaments\.gouv\.fr)\/[a-zA-Z0-9._/-]+$/.test(v.url))throw Error();
    }
    return data;
  }
  async function importer(fichier) {
    if(fichier.size>500000) throw Error();
    const texte=(await fichier.text()).replace(/\r\n/g,"\n");
    const somme=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(texte));
    if(Array.from(new Uint8Array(somme),x=>x.toString(16).padStart(2,"0")).join("")!==empreinte)throw Error();
    lire(texte);
    localStorage.setItem(key,texte);
  }
  let actif=false;
  try {
    const brut=localStorage.getItem(key);
    if(brut) {
      const data=lire(brut);
      NIVEAUX.suivi={label:"Surveillance et bon usage",court:"Suivi"};
      Object.assign(SRC,data.src);
      for(const o of data.ordos) for(const p of o.problemes) NOTIONS[p.notion]=p.titre;
      ORDOS.push(...data.ordos);
      CAS.find(c=>c.id==="c43").questions[1].r=data.poids;
      actif=true;
    }
  } catch { /* L’import reste disponible si les données locales ne sont plus lisibles. */ }
  return {actif,importer};
})();
