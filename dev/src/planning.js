// Les références de bibliothèque liées à un compte restent de simples libellés.
if(typeof SRC!=="undefined") for(const source of Object.values(SRC)){
  if(source?.url && /[?&]account_id=/.test(source.url)) source.url="";
}
// Planning facultatif. Seules les données JSON du suivi sont lues, jamais son code.
function creerPlanning({ app, state, savePlan, esc, ic, fiches, ordos, open, onPlan }) {
  const format = (iso, options) => new Date(iso+"T12:00:00Z").toLocaleDateString("fr-FR",{timeZone:"UTC", ...options});
  const iso = n => new Date(n*86400000).toISOString().slice(0,10);
  const number = d => Date.parse(d+"T00:00:00Z")/86400000;
  const now = () => iso(Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000));
  const short = d => format(d,{day:"numeric",month:"short"});
  const nice = d => format(d,{weekday:"long",day:"numeric",month:"long"});
  const valid = d => typeof d==="string" && /^20\d\d-\d\d-\d\d$/.test(d) && Number.isFinite(number(d)) && iso(number(d))===d;
  const clean = (x,n=350) => typeof x==="string" ? x.trim().slice(0,n) : "";
  const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,9);
  const courseMap = {
    "P-01":"sevrage","P-02":"voyage","P-03":"ophtalmo","P-04":"dermato","P-05":"sport","P-06":"anxiete","P-07":"urgence","P-08":"menopause","P-09":"sgum","C-40":"grossesse-freppel",
    "D-12":"mucoviscidose","D-13":"osteoporose","D-14":"goutte","D-15":"inf-gyn","D-16":"glaucome-dmla","D-17":"anemies","D-18":"bipolaire","D-19":"hbp","D-20":"avc-ait","D-21":"osteite-fagnoni",
    "DE-22":"mucoviscidose","DE-23":"osteoporose","DE-24":"goutte","DE-25":"inf-gyn","DE-26":"glaucome-dmla","DE-28":"bipolaire","DE-29":"hbp","DE-30":"avc-ait","DE-31":"osteite-fagnoni"
  };
  const labels = {D:"Dispensation",DE:"Dispensation",P:"PEC",PE:"PEC",C:"Commentaire",O:"Pratique",B:"Ordonnance"};
  let selected="", date="", mode="", edit=-1, msg="", lastDay=now(), follow=true;
  const all = () => Array.isArray(state().plans) ? state().plans : [];
  const active = () => all().find(x=>x.key===state().planKey);
  const current = () => all().find(x=>x.key===selected)||active()||all()[0];
  const clamp = (p,d) => !d || d< p.from ? p.from : d>p.to ? p.to : d;
  function normalize(p){
    if (!p || !valid(p.from)||!valid(p.to)||p.to<p.from||!clean(p.title)||!Array.isArray(p.tasks)||p.tasks.length>4000) throw Error();
    const seen=new Set();
    const tasks=p.tasks.map(t=>{
      if(!clean(t.id,100)||seen.has(t.id)||!clean(t.label)|| (t.date!=="" && (!valid(t.date)||t.date<p.from||t.date>p.to))) throw Error();
      seen.add(t.id);
      return {id:clean(t.id,100),label:clean(t.label),date:t.date,done:t.done===true,group:clean(t.group,40),pass:!!t.pass,archive:!!t.archive,link:clean(t.link,80)};
    });
    const notes={};
    for (const [k,v] of Object.entries(p.notes||{})) if(valid(k)&&clean(v))notes[k]=clean(v);
    return {key:clean(p.key,100)||uid(),title:clean(p.title,60),from:p.from,to:p.to,tasks,notes,source:clean(p.source,90)};
  }
  function tracker(d) {
    if(!Array.isArray(d.agenda)||!d.agenda.length||!Array.isArray(d.courses))throw Error();
    const from=d.agenda[0].date,to=d.agenda.at(-1).date;
    const title="Session de "+format(to,{month:"long",year:"numeric"});
    const p={key:uid(),source:"suivi-"+from+"-"+to,from,to,title,notes:{},tasks:[]};
    const done=new Set(d.confirmed||[]), passages=new Map();
    for(const c of d.courses)c.dates.forEach((_,i)=>passages.set(c.id+":"+i,c));
    const seen=new Set();
    for (const day of d.agenda){
      if(!valid(day.date))throw Error();
      p.notes[day.date]=day.note;
      for(const t of day.items){
        const id=t.id, c=passages.get(id), ord=/^ordobank-(o\d+)$/.exec(id);
        const fiche=/^fin-dermato-/.test(id)?"dermato":/otologie/i.test(t.label)?"ophtalmo":c && courseMap[c.id];
        const linkedCase=/^cas-cadot-(o6[3-6])$/.exec(id);
        const link=linkedCase&&ordos.some(o=>o.id===linkedCase[1])?"o/"+linkedCase[1]:ord?"o/"+ord[1]:fiche?"f/"+fiche:/^Dermato/i.test(t.label)?"f/dermato":t.kind==="O"?(/^Comptoir/.test(t.label)?"cas":/^Commentaire/.test(t.label)?"examens":"ordonnances"):t.kind==="C"||t.kind==="PE"?"examens":"";
        p.tasks.push({id,date:day.date,label:t.label,archive:t.archive,pass:!!c,done:done.has(id),group:labels[t.kind]||"Autre",link});
        seen.add(id);
      }
    }
    for(const [id,c] of passages)if(!seen.has(id))p.tasks.push({id,date:"",label:c.teacher+" "+c.type+" · "+c.topic+" · P"+(Number(id.split(":")[1])+1),group:c.subject,pass:true,done:done.has(id)});
    return normalize(p);
  }
  function readFile(txt) {
    const data=txt.match(/<script\s+id=["']data["']\s+type=["']application\/json["']\s*>([\s\S]*?)<\/script>/i);
    const raw=JSON.parse(data?data[1]:txt);
    if(raw.version===1&&Array.isArray(raw.checked)){
      const p=current();
      if(!p?.source)throw Error("checks");
      const ids=new Set(raw.checked);
      let count=0;
      for(const t of p.tasks)if(ids.has(t.id)&&!t.done){t.done=true;count++}
      return count+" coche"+(count===1?" ajoutée":"s ajoutées")+". Les autres restent inchangées.";
    }
    const p=tracker(raw);
    const prev=all().find(x=>x.source===p.source);
    if(prev){
      const before=new Map(prev.tasks.map(t=>[t.id,t]));
      const additions=new Set(Array.isArray(raw.newlyConfirmed)?raw.newlyConfirmed:[]);
      for(const t of p.tasks)if(before.has(t.id))t.done=before.get(t.id).done||(t.done&&additions.has(t.id));
      p.tasks.push(...prev.tasks.filter(t=>t.id.startsWith("perso-")&&!p.tasks.some(x=>x.id===t.id)));
      p.key=prev.key;
    }
    activate(p);
    for(const day of raw.agenda){
      const m=/^ÉPREUVE · (Oral d.anglais à [^.]+)/i.exec(day.note||"");
      if(!m)continue;
      const o=state();o.exams??=[];
      const e=o.exams.find(x=>x.date>=p.from&&x.date<=p.to&&/^(oral d.anglais|anglais( oral)?)([ ·]|$)/i.test(x.title));
      if(e){e.date=day.date;e.title=m[1]}
      else o.exams.push({id:uid(),title:m[1],date:day.date,notes:"",format:"autre",fiche:""});
    }
    return "Planning chargé · "+(number(p.to)-number(p.from)+1)+" jours";
  }
  function activate(p){
    state().plans=[p,...all().filter(x=>x.key!==p.key)];
    selected=state().planKey=p.key; follow=true;date=clamp(p,now());
  }
  function score(list){
    const done=list.filter(t=>t.done).length,total=list.length;
    return {done,total,pct:total?Math.round(done/total*100):0};
  }
  function ring(list){
    const {pct,total}=score(list);
    return `<span class="pl-ring" aria-hidden="true"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="25"/><circle cx="28" cy="28" r="25" pathLength="100" stroke-dasharray="${pct} 100" opacity="${pct?1:0}"/></svg><b>${total?pct+"%":"–"}</b></span>`;
  }
  const visible=(p,d)=>p.tasks.filter(t=>t.date===d&&!t.archive);
  function home(){
    const p=active(), d=now();
    if(!p&&!all().length)return `<button class="pl-mini" data-plan="today"><span class="tile">${ic("examens")}</span><span class="grow"><strong>Mon planning</strong><span class="pl-next">Importer mon suivi ou créer une session</span></span>${ic("chevron")}</button>`;
    if(!p||d>p.to||d<p.from)return "";
    const list=visible(p,d),s=score(list),next=list.find(t=>!t.done);
    return `<button class="pl-mini" data-plan="today" aria-label="Planning · ${s.done} sur ${s.total} aujourd’hui">
      ${ring(list)}<span class="grow"><span class="pl-cap">Planning · ${short(d)}</span>
      <strong>${s.total?(next?s.done+" sur "+s.total+" aujourd’hui":"Journée terminée"):"Journée libre"}</strong>
      <span class="pl-next">${esc(next?.label.split(" · ").at(-1)||(next?"":p.title)||p.notes[d]||p.title)}</span></span>${ic("chevron")}</button>`;
  }
  // Résoudre aussi les anciens suivis enregistrés, sans toucher à leurs coches.
  function target(t){
    const link=t.link||"";
    if(t.id.startsWith("perso-"))return link;
    if((!link||link==="examens") && (/^C-40:/.test(t.id)||/fr[ée]pp?el.*grossesse|médicaments à risque (?:et|pour la) grossesse/i.test(t.label)))return "f/grossesse-freppel";
    if(/^P-09:/.test(t.id)&&link==="f/menopause")return "f/sgum";
    if(/^DE-28:/.test(t.id)&&link==="f/bipolaire"&&ordos.some(o=>o.id==="o59"))return "o/o59";
    return link;
  }
  function action(t){
    const link=target(t);
    if(link.startsWith("o/")&&ordos.some(o=>o.id===link.slice(2)))return "Ouvrir";
    if(link.startsWith("f/")&&fiches.some(f=>f.id===link.slice(2)))return "Fiche";
    return ({"cas":"Cas","examens":"Examens","ordonnances":"Ordos","cartes":"Cartes"})[link]||"";
  }
  function row(p,t){
    const i=p.tasks.indexOf(t),link=action(t);
    const l=t.label.split(" · "),head=l.length>=2&&(/^(P|D|C|O\d)/.test(t.id)||t.pass||t.group==="Ordonnance")?l.shift():"";
    return `<div class="pl-task${t.done?" is-done":""}">
      <label><input type="checkbox" data-plan-check="${i}" ${t.done?"checked":""}><span>${head?`<small>${esc(head)}</small>`:""}${esc(l.join(" · "))}</span></label>
      ${link?`<button class="pl-link" data-plan="link" data-index="${i}">${esc(link)}</button>`:""}
      ${t.id.startsWith("perso-")?`<button class="pl-link" data-plan="edit" aria-label="Modifier la tâche" data-index="${i}">•••</button>`:""}</div>`;
  }
  function stats(p){
    const passes=p.tasks.filter(t=>t.pass);
    const s=score(passes.length?passes:p.tasks.filter(t=>!t.archive));
    return `<div class="pl-stats"><div class="row"><span class="grow">${s.done} / ${s.total} ${passes.length?"passages de cours et d’ED":"tâches"}</span><b>${s.pct} %</b></div><progress max="100" value="${s.pct}">${s.pct}%</progress></div>`;
  }
  const imp=`<label class="pl-file btn block">Importer mon suivi<input type="file" accept=".html,.htm,.json,text/html,application/json" id="pl-file"></label>
    <p class="muted">Sélectionne le suivi HTML ou le planning JSON dans Fichiers. Il reste sur cet appareil. Pour récupérer d’autres coches, importe ensuite le fichier JSON exporté depuis ce suivi.</p>`;
  function options(p){
    return `<div class="stack">${all().length?`<label>Session consultée<select id="pl-session">${all().map((a,i)=>`<option value="${i}" ${a===p?"selected":""}>${esc(a.title)}${a===active()?" · active":""}</option>`).join("")}</select></label>
      ${p.to<now()?'<p class="muted">Session terminée et retirée de l’accueil.</p>':`<button class="btn ghost" data-plan="toggle">${active()===p?"Masquer sur l’accueil":"Afficher sur l’accueil"}</button>`}`:""}
      ${imp}<button class="btn ghost" data-plan="new">Créer une session</button>
      <p class="muted">Les coches sont enregistrées avec ta progression Officina. Pour changer d’appareil, exporte ta sauvegarde dans « À revoir ».</p></div>`;
  }
  function form(p){
    const creating=mode==="new",t=p?.tasks[edit];
    const fields=creating?`<label>Nom de la session<input name="title" required maxlength="60" placeholder="Examens de juin"></label>
      <label>Début<input type="date" name="from" min="2000-01-01" max="2099-12-31" required value="${now()}"></label>
      <label>Dernier jour<input type="date" name="to" min="2000-01-01" max="2099-12-31" required value="${iso(number(now())+30)}"></label>`:
      `<label>À faire<input name="label" required maxlength="200" value="${esc(t?.label||"")}" placeholder="Ex. Réviser les cas de comptoir"></label>
      <label>Jour<input type="date" name="date" min="${p.from}" max="${p.to}" required value="${date}"></label>
      <label>Raccourci<select name="link"><option value="">Aucun</option>${[["cas","Cas"],["examens","Examens"],["cartes","Cartes"],["ordonnances","Ordonnances"],...fiches.map(f=>["f/"+f.id,f.title]),...ordos.map(o=>["o/"+o.id,o.id.toUpperCase()+" · "+o.titre])].map(([k,v])=>`<option value="${esc(k)}" ${t?.link===k?"selected":""}>${esc(v)}</option>`).join("")}</select></label>`;
    return `<form id="pl-form" class="card stack"><h2>${creating?"Nouvelle session":t?"Modifier la tâche":"Ajouter une tâche"}</h2>${fields}
      <p role="alert" class="erreur" hidden></p><button class="btn primary">Enregistrer</button>
      <button type="button" class="btn ghost" data-plan="cancel">Annuler</button>
      ${t?`<button type="button" class="pl-link" data-plan="remove">Retirer cette tâche</button>`:""}</form>`;
  }
  function fullCalendar(p){
    const days=number(p.to)-number(p.from)+1;if(days>366)return "";
    return '<details class="pl-full"><summary>Voir les '+days+' jours</summary><div class="pl-cards">'+
    Array.from({length:days},(_,i)=>{
      const d=iso(number(p.from)+i),items=visible(p,d);
      return `<button type="button" class="pl-daycard" data-plan="jump" data-day="${d}"><strong>${nice(d)}</strong>${p.notes[d]?`<small>${esc(p.notes[d])}</small>`:""}${items.map(t=>`<span class="${t.done?'pl-tick':''}">${t.done?'✓':'□'} ${esc(t.label)}</span>`).join("")}</button>`;
    }).join("")+'</div></details>';
  }
  function view(){
    const p=current();
    const top=`<div class="pl-page stack"><div class="row"><button class="back grow" data-a="tab" data-t="accueil">${ic("retour")} Accueil</button><button class="pl-link" data-plan="settings">${mode?"Planning":"Mes sessions"}</button></div>
      ${msg?`<p class="muted" role="status">${esc(msg)}</p>`:""}`;
    if(mode==="new"||mode==="task")return top+form(p)+"</div>";
    if(!p||mode==="settings")return top+`<h1>${p?"Mes sessions":"Mon planning"}</h1><section class="card stack">${options(p)}</section></div>`;
    date=clamp(p,follow?now():date);
    const bilan=date<now()&&!p.notes[date]&&visible(p,date).every(t=>t.done);
    const tasks=visible(p,date), past=p.tasks.filter(t=>t.archive&&t.date===date), prior=p.tasks.filter(t=>!t.date);
    const s=score(tasks);
    const extra=(arr,label)=>arr.length?`<details class="pl-more"><summary>${label} · ${score(arr).done}/${arr.length}</summary>${arr.map(x=>row(p,x)).join("")}</details>`:"";
    return top+`<section class="pl-overview"><div class="pl-cap">Mon planning</div><h1>${esc(p.title)}</h1>${stats(p)}</section>
      ${fullCalendar(p)}
      <div class="pl-dates"><button data-plan="prev" aria-label="Jour précédent" ${date===p.from?"disabled":""}>‹</button>
      <label>${nice(date)}<input type="date" id="pl-date" aria-label="Choisir le jour" min="${p.from}" max="${p.to}" value="${date}"></label>
      <button data-plan="next" aria-label="Jour suivant" ${date===p.to?"disabled":""}>›</button></div>

      <section class="pl-list"><header class="row">${bilan&&!s.total?"":ring(tasks)}<div class="grow"><h2>${bilan&&!s.total?"":s.total?s.done+" / "+s.total+(s.total===1?" tâche":" tâches"):"Aucune tâche"}</h2>
      <p class="muted">${esc(bilan?(tasks.length?"Séances réalisées":""):p.notes[date]|| (date===now()?"Aujourd’hui":short(date)))}</p></div></header>
      ${tasks.map(t=>row(p,t)).join("")}
      <div class="row"><button class="pl-link grow" data-plan="add">＋ Ajouter une tâche</button>${date!==now()&&clamp(p,now())===now()?'<button class="pl-link" data-plan="today">Aujourd’hui</button>':""}</div></section>
      ${extra(past,"Anciens créneaux hors total")}${extra(prior,"Passages déjà lus avant le planning")}</div>`;
  }
  function redraw(top=true){
    if(!onPlan())return;
    app.querySelector("main").innerHTML=view();
    if(top)window.scrollTo(0,0);
  }
  function persist(){
    if(!savePlan())msg="Stockage indisponible. Exporte ta sauvegarde avant de quitter.";
  }
  function reset(){
    mode=msg="";follow=true;selected=active()?.key||"";edit=-1;lastDay=now();
  }
  function tick(){
    if(now()===lastDay)return;
    lastDay=now(); follow=true;
    if(onPlan()&&!mode)redraw();
    const slot=app.querySelector(".pl-slot");
    if(slot)slot.innerHTML=home();
  }
  document.addEventListener?.("visibilitychange",tick);
  window.addEventListener("pageshow",tick);
  window.addEventListener("focus",tick);
  function nextDay(){
    const midnight=new Date();
    midnight.setHours(24,0,0,0);
    setTimeout(()=>{ tick();nextDay() },Math.max(100,midnight.getTime()-Date.now()+50));
  }
  if(typeof setTimeout==="function")nextDay();
  app.addEventListener("click",evt=>{
    const button=evt.target.closest("[data-plan]");
    if(!button?.dataset?.plan)return;
    const a=button.dataset.plan;
    if(!onPlan()){reset();open("planning");return}
    const p=current(),index=Number(button.dataset.index);
    msg="";
    switch(a){
      case "settings":mode=mode?"":"settings";break;
      case "cancel":mode="";break;
      case "toggle":state().planKey=active()===p?"":p.key;persist();mode="";break;
      case "new":mode="new";edit=-1;break;
      case "edit":case "add":edit=a==="edit"?index:-1;mode="task";break;
      case "remove":
        if(!p.tasks[edit]?.id.startsWith("perso-")||!window.confirm("Retirer cette tâche du planning ?"))return;
        p.tasks.splice(edit,1);persist();mode="";break;
      case "jump":date=clamp(p,button.dataset.day);follow=false;break;
      case "prev":case "next":date=clamp(p,iso(number(date)+(a==="prev"?-1:1)));follow=date===now();break;
      case "today":follow=true;break;
      case "link":open(target(p.tasks[index]));return;
    }
    redraw();
  });
  app.addEventListener("change",async e=>{
    const el=e.target,p=current();
    if(el.id==="pl-file"&&el.files[0]){
      try{
        const file=el.files[0];
        if(file.size>3000000)throw Error();
        const txt=await file.text();
        if(!onPlan()||!el.isConnected)return;
        msg=readFile(txt);mode="";persist();
      }catch(err){
        msg=err.message==="checks"?"Importe d’abord le suivi HTML, puis les coches.":"Fichier non reconnu. Utilise le suivi HTML ou son export de coches.";
      }
      redraw();
    }else if(el.id==="pl-date"&&valid(el.value)){
      date=clamp(p,el.value);follow=date===now();msg="";redraw();
    }else if(el.id==="pl-session"){
      selected=all()[Number(el.value)].key;follow=true;mode="";redraw();
    }else if(el.dataset?.planCheck!==undefined){
      const t=p.tasks[Number(el.dataset.planCheck)];
      t.done=el.checked;msg="";persist();
      el.closest(".pl-task").classList.toggle("is-done",t.done);
      app.querySelector(".pl-stats").outerHTML=stats(p);
      const grid=app.querySelector(".pl-full");
      if(grid){const expanded=grid.open;grid.outerHTML=fullCalendar(p);app.querySelector(".pl-full").open=expanded}
      const tasks=visible(p,date),s=score(tasks);
      if(app.querySelector(".pl-list .pl-ring"))app.querySelector(".pl-list .pl-ring").outerHTML=ring(tasks);
      app.querySelector(".pl-list h2").textContent=s.total?s.done+" / "+s.total+(s.total===1?" tâche":" tâches"):"Aucune tâche";
      for(const section of app.querySelectorAll(".pl-more")){
        const checks=section.querySelectorAll("input");
        const summary=section.querySelector("summary");
        summary.textContent=summary.textContent.split(" · ")[0]+" · "+[...checks].filter(x=>x.checked).length+"/"+checks.length;
      }
      if(msg)redraw(false);
    }
  });
  app.addEventListener("submit",e=>{
    if(e.target.id!=="pl-form")return;
    e.preventDefault();
    const fields=Object.fromEntries(new FormData(e.target)),p=current();
    const error=x=>{const el=e.target.querySelector("[role=alert]");el.hidden=false;el.textContent=x};
    if(mode==="new"){
      if(!fields.title.trim()||!valid(fields.from)||!valid(fields.to)||fields.to<fields.from)return error("Vérifie le nom et les dates.");
      activate(normalize({...fields,tasks:[]}));
    }else{
      if(!fields.label.trim()||!valid(fields.date)||fields.date!==clamp(p,fields.date))return error("Vérifie la tâche et le jour.");
      if(edit>=0)Object.assign(p.tasks[edit],fields);
      else p.tasks.push({...fields,id:"perso-"+uid(),done:false,group:"Personnel"});
      date=fields.date;follow=date===now();
    }
    mode="";msg="";persist();redraw();
  });
  function completed(id){
    const p=active(),d=now();
    if(!p||d<p.from||d>p.to)return;
    const task=visible(p,d).find(t=>target(t)==="o/"+id&&!t.done);
    if(task)task.done=true;
  }
  function restore(o){
    if(o.plans!==undefined){
      if(!Array.isArray(o.plans))throw Error();
      o.plans=o.plans.map(normalize);
    }
    reset();
  }
  function liensDuJour(prefix){
    const p=active();
    return p?visible(p,now()).filter(t=>!t.done&&target(t).startsWith(prefix)).map(t=>target(t).slice(2)):[];
  }
  return {view,home,completed,restore,reset,coursDuJour:()=>liensDuJour("f/"),ordosDuJour:()=>liensDuJour("o/")};
}
