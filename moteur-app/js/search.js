/** CircaFrax EPROM - search.js v6 */
const RESULTS = document.getElementById('results');
const STATS = document.getElementById('stats');
const DEBUG = document.getElementById('debug');
const Q = document.getElementById('q');
const BRAND = document.getElementById('brand');
let FICHES = [];

function log(msg){ if(DEBUG) DEBUG.textContent += msg + "\n"; }

function normaliser(texte){
  return String(texte || '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function creerElement(balise, classe, texte){
  const el = document.createElement(balise);
  if(classe) el.className = classe;
  if(texte !== undefined) el.textContent = texte;
  return el;
}

function urlHttps(valeur){
  try{
    const u = new URL(valeur);
    return u.protocol === 'https:' ? u.href : null;
  }catch(e){
    return null;
  }
}

function afficherStats(morceaux){
  STATS.replaceChildren();
  for(const [texte, gras] of morceaux){
    STATS.appendChild(gras ? creerElement('b', '', texte) : document.createTextNode(texte));
  }
}

function render(list, isInitial=false){
  RESULTS.replaceChildren();
  if(isInitial){
    afficherStats([
      ['Tapez pour commencer • ', false],
      [FICHES.length + ' fiches vérifiées disponibles', true]
    ]);
    return;
  }
  if(!list.length){
    RESULTS.appendChild(creerElement('p', 'aucun-resultat', 'Aucune fiche pour cette recherche.'));
    afficherStats([
      ['0 résultat • ', false],
      [FICHES.length + ' fiches vérifiées disponibles', true]
    ]);
    return;
  }
  for(const f of list){
    const div = creerElement('div', 'card');
    const url = urlHttps(f.url);

    const haut = creerElement('div', 'card-top');
    const titre = creerElement('strong');
    if(url){
      const lienTitre = creerElement('a', '', f.nom || f.id || 'Sans nom');
      lienTitre.href = url;
      lienTitre.target = '_blank';
      lienTitre.rel = 'noopener';
      lienTitre.title = 'Ouvrir le site';
      titre.appendChild(lienTitre);
    } else {
      titre.textContent = f.nom || f.id || 'Sans nom';
    }
    haut.appendChild(titre);
    if(f.score) haut.appendChild(creerElement('span', 'score', String(f.score)));
    div.appendChild(haut);

    div.appendChild(creerElement('div', 'card-url', f.url || ''));
    div.appendChild(creerElement('p', '', f.resume || ''));

    if(Array.isArray(f.tags) && f.tags.length){
      const tags = creerElement('div', 'card-tags');
      for(const t of f.tags){
        tags.appendChild(creerElement('span', 'tag', String(t)));
      }
      div.appendChild(tags);
    }

    const liens = creerElement('div', 'card-links');
    const voir = creerElement('a', '', 'voir fiche');
    voir.href = 'fiche/?id=' + encodeURIComponent(f.id || '');
    voir.target = '_blank';
    voir.rel = 'noopener';
    liens.appendChild(voir);
    if(url){
      liens.appendChild(document.createTextNode(' • '));
      const ouvrir = creerElement('a', '', 'ouvrir site');
      ouvrir.href = url;
      ouvrir.target = '_blank';
      ouvrir.rel = 'noopener';
      liens.appendChild(ouvrir);
    }
    div.appendChild(liens);

    RESULTS.appendChild(div);
  }
  if(list.length === FICHES.length){
    afficherStats([
      [FICHES.length + ' fiches vérifiées disponibles', true],
      [' • tapez pour filtrer', false]
    ]);
  } else {
    afficherStats([
      [list.length + ' résultat' + (list.length > 1 ? 's' : '') + ' sur ', false],
      [FICHES.length + ' fiches vérifiées', true]
    ]);
  }
}

function filter(){
  const raw = Q.value || '';
  const mots = normaliser(raw).split(' ').filter(Boolean);
  if(!mots.length){
    render([], true);
    return;
  }
  const out = FICHES.filter(f=>{
    const hay = normaliser(
      (f.id || '') + ' ' +
      (f.nom || '') + ' ' +
      (f.resume || '') + ' ' +
      (f.url || '') + ' ' +
      (f.tags || []).join(' ')
    );
    return mots.every(m => hay.includes(m));
  });
  render(out);
  log(`recherche: "${raw}" → [${mots.join(', ')}] → ${out.length} résultats`);
}

function resetSearch(){
  Q.value = '';
  render([], true);
  Q.focus();
  window.scrollTo({top:0, behavior:'smooth'});
  log('reset par clic sur le titre');
}

function validerFiches(liste){
  const valides = [];
  const idsVus = new Set();
  liste.forEach(function(f, index){
    const etiquette = (f && f.id) ? f.id : 'fiche n°' + (index + 1);
    if(!f || typeof f !== 'object'){
      log('ATTENTION ' + etiquette + ' : fiche illisible, ignorée');
      return;
    }
    if(!f.id || !/^[a-z0-9.-]+$/i.test(f.id) || f.id.includes('..')){
      log('ATTENTION ' + etiquette + ' : identifiant absent ou invalide, fiche ignorée');
      return;
    }
    if(idsVus.has(f.id)){
      log('ATTENTION ' + f.id + ' : identifiant en double, fiche ignorée');
      return;
    }
    idsVus.add(f.id);
    if(!f.nom) log('ATTENTION ' + f.id + ' : nom manquant');
    if(!f.resume) log('ATTENTION ' + f.id + ' : résumé manquant');
    if(!urlHttps(f.url)) log('ATTENTION ' + f.id + ' : URL absente ou non https');
    if(f.tags !== undefined && !Array.isArray(f.tags)){
      log('ATTENTION ' + f.id + ' : tags illisibles, remplacés par une liste vide');
      f.tags = [];
    }
    valides.push(f);
  });
  return valides;
}

async function load(){
  log('Chargement fiches/index.json ...');
  try{
    const r = await fetch('./fiches/index.json?v=' + Date.now(), {cache:'no-store'});
    log(`fetch status: ${r.status}`);
    if(!r.ok) throw new Error('HTTP '+r.status);
    const data = await r.json();
    const brutes = Array.isArray(data) ? data : (data.fiches || null);
    if(!Array.isArray(brutes)) throw new Error('Format index.json inattendu');
    FICHES = validerFiches(brutes);
    log(`OK ${FICHES.length} fiches: ${FICHES.map(f=>f.id).join(', ')}`);
    if(FICHES.length !== brutes.length){
      log((brutes.length - FICHES.length) + ' fiche(s) ignorée(s), voir les ATTENTION ci-dessus');
    }
    render([], true);
  }catch(e){
    log('ERREUR: ' + e.message);
    STATS.textContent = 'Erreur chargement : ' + e.message;
  }
}

Q.addEventListener('input', filter);
BRAND.addEventListener('click', resetSearch);
load();
