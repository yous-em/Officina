/* Index pédagogique des médicaments cités dans les exercices publiés. */
const cleMedicament = value => String(value || "").normalize("NFD").replace(/\p{M}/gu, "")
  .toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();

function indexMedicamentsExercices(data, supports = {}, specialites = {}) {
  const clean = cleMedicament;
  const catalog = new Map(), aliases = new Map(), bySubject = new Map();
  const classes = new Map();
  const nameAliases = new Map(Object.entries({
    "aspirine": "Acide acétylsalicylique", "aspegic": "Acide acétylsalicylique",
    "kardegic": "Acide acétylsalicylique", "bactrim forte": "Cotrimoxazole", "bactrim": "Cotrimoxazole",
    "creon": "Pancréatine", "lovenox": "Énoxaparine", "acupan": "Néfopam",
    "innohep": "Tinzaparine", "inipomp": "Pantoprazole", "ogastoro": "Lansoprazole",
    "ventoline": "Salbutamol", "colobreathe": "Colistiméthate",
    "seretide": "Fluticasone + salmétérol", "seretide diskus": "Fluticasone + salmétérol",
    "modopar": "Lévodopa + bensérazide", "sinemet": "Lévodopa + carbidopa",
    "liptruzet": "Ézétimibe + atorvastatine", "slenyto": "Mélatonine",
    "aturgyl": "Oxymétazoline", "nerisone": "Diflucortolone",
    "forlax": "Macrogol", "polaramine": "Dexchlorphéniramine", "novonorm": "Répaglinide",
    "xanax": "Alprazolam", "motilium": "Dompéridone", "solupred": "Prednisolone",
    "oflocet": "Ofloxacine", "moclamine": "Moclobémide", "colprone": "Médrogestone",
    "diamicron": "Gliclazide", "ozempic": "Sémaglutide", "resitune": "Acide acétylsalicylique",
    "tasmar": "Tolcapone", "zyprexa": "Olanzapine", "apokinon": "Apomorphine",
    "requip": "Ropinirole", "neo mercazole": "Carbimazole", "seresta": "Oxazépam",
    "haldol": "Halopéridol", "dedrogyl": "Calcifédiol", "tercian": "Cyamémazine",
    "monazole": "Sertaconazole", "spasfon": "Phloroglucinol", "aldara": "Imiquimod",
    "depamide": "Valpromide", "risperdal": "Rispéridone", "spiriva respimat": "Tiotropium",
    "onbrez breezhaler": "Indacatérol", "moventig": "Naloxégol", "movymia": "Tériparatide",
    "victoza": "Liraglutide", "lexomil": "Bromazépam", "toco": "Vitamine E", "a 313": "Vitamine A", "mag 2": "Magnésium", "sacubitril valsartan": "Sacubitril + valsartan", "mag": "Magnésium",
    "calcidose": "Calcium", "perindopril arginine + amlodipine": "Périndopril + amlodipine",
    "laroxyl": "Amitriptyline", "difficlir": "Fidaxomicine", "kalydeco": "Ivacaftor",
    "pulmozyme": "Dornase alfa", "temerit": "Nébivolol", "perindopril arginine": "Périndopril",
    "metoprolol tartrate": "Métoprolol", "macrogol 4000": "Macrogol",
    "calcium + vitamine d3": "Calcium + cholécalciférol",
    "carbonate de calcium + cholecalciferol": "Calcium + cholécalciférol",
    "cholecalciferol + calcium": "Calcium + cholécalciférol",
    "dimeticone": "Diméticone", "icaridine": "Icaridine", "deet": "DEET", "ir3535": "IR3535",
    "vitamine c": "Vitamine C"
  }));
  function register(name) {
    const key = clean(name);
    if (!catalog.has(key)) catalog.set(key, { key, name, names: new Set(), uses: new Map() });
    return catalog.get(key);
  }
  function alias(entry, name) {
    const key = clean(name);
    if (key.length < 4 || /^\d/.test(key)) return;
    if (!aliases.has(key)) aliases.set(key, entry);
    else if (aliases.get(key) !== entry) aliases.set(key, null);
    entry.names.add(name);
  }
  for (const f of data.FICHES) for (const [name, brands] of f.mols) {
    if (brands === undefined) continue;
    classes.set(clean(name), f.id);
    const entry = register(name);
    alias(entry, name);
    for (const brand of brands.split(/[,;]/)) {
      const label = brand.split("(")[0].trim();
      if (label && !/^(generiques?|divers|hospitalier|aucun|association|non |—)/.test(clean(label))) alias(entry, label);
    }
  }
  const drugs = new Map();
  for (const [id, drug] of Object.entries(data.DRUGS)) {
    const name = drug.dci;
    const entry = register(nameAliases.get(clean(name)) || name);
    entry.drug = id;
    drugs.set(id, entry);
    alias(entry, name);
  }
  for (const [name, canonical] of nameAliases) {
    const entry = register(canonical);
    aliases.set(name, entry);
    entry.names.add(name);
  }
  function add(entry, subject, line) {
    if (!entry.uses.has(subject.id)) entry.uses.set(subject.id, { subject, lines: [] });
    if (line) {
      entry.names.add(line.libelle);
      entry.uses.get(subject.id).lines.push(line);
    }
    if (!bySubject.has(subject.id)) bySubject.set(subject.id, new Set());
    bySubject.get(subject.id).add(entry);
    entry.classe = data.CLASSE_DE[entry.drug] || classes.get(entry.key);
  }
  for (const subject of data.ORDOS) for (const line of subject.lignes) {
    const label = clean(line.libelle);
    if (/^(aiguilles|capteur|bandelettes|lancettes|psychotrope du coucher)( |$)/.test(label)) continue;
    const head = line.libelle.replace(/\([^)]*\)/g, "").split(",")[0].trim();
    const parts = head.split(/\s*\+\s*|\s+\/\s+(?=[a-zà-ÿ])/i);
    const normalized = parts.map(part => part.replace(/\s+\d[\s\S]*$/, "").replace(/\s+(LP|LM|orodispersible|nasal|gastro-?résistant)$/i, "").trim()).join(" + ");
    const entry = drugs.get(line.drug) || aliases.get(clean(head)) || (label.startsWith("a 313 ") ? aliases.get("a 313") : null) || aliases.get(clean(normalized)) || register(normalized || line.libelle);
    aliases.set(clean(entry.name), entry);
    add(entry, subject, line);
  }
  const escaped = value => value.replace(/\+/g, "\\+");
  const matches = [...aliases].filter(([name, entry]) => entry && !/^(insuline|calcium|oxygene|fer|sodium)$/.test(name))
    .map(([name, entry]) => [new RegExp("(^| )" + escaped(name) + "( |$)"), entry]);
  for (const subject of data.CAS) {
    for (const id of subject.drugs || []) if (drugs.has(id)) add(drugs.get(id), subject);
    for (const id of subject.produits || []) {
      const product = data.PRODUITS_COMPTOIR[id];
      if (!product) continue;
      const entry = register(product.nom);
      entry.product = id;
      add(entry, subject);
    }
    const body = clean(JSON.stringify([subject.demande, subject.patient, subject.questions, subject.hypothese, subject.synthese, subject.options]));
    for (const [pattern, entry] of matches) if (pattern.test(body)) add(entry, subject);
  }
  for (const [support, mentions] of Object.entries(supports)) {
    for (const [name, brands] of mentions) {
      const entry = aliases.get(clean(name)) || register(name);
      entry.classe ||= classes.get(entry.key);
      entry.supports ||= new Set();
      entry.supports.add(support);
      for (const brand of (brands || "").split(",").map(label => label.trim()).filter(Boolean)) entry.names.add(brand);
      if (specialites[name]) {
        entry.specialites ||= new Map();
        for (const row of specialites[name]) entry.specialites.set(row[0], row);
      }
    }
  }
  const entries = [...catalog.values()].filter(entry => entry.uses.size || entry.supports?.size)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return { entries, bySubject, catalog };
}
if (typeof module !== "undefined") module.exports = indexMedicamentsExercices;
