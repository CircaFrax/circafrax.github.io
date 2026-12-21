/** CircaFrax EPROM - search.js v4 */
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
  RESULTS.innerHTML = '';
  if(isInitial){
    STATS.innerHTML = `Tapez pour commencer • <b>${FICHES.length} fiches vérifiées disponibles</b>`;
    return;
  }
  if(!list.length){
    RESULTS.innerHTML = '<p style="text-align:center;color:#6b7280;margin-top:24px">Aucune fiche pour cette recherche.</p>';
    STATS.innerHTML = `0 résultat • <b>${FICHES.length} fiches vérifiées disponibles</b>`;
    return;
  }
  for(const f of list){
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong><a href="${f.url}" target="_blank" rel="noopener" title="Ouvrir le site">${f.nom || f.id}</a></strong>
        <span class="score">${f.score||''}</span>
      </div>
      <div style="font-size:11.5px;color:#6b7280;margin:4px 0">${f.url||''}</div>
      <p>${f.resume||''}</p>
      <div style="margin-top:8px">${(f.tags||[]).map(t=>`<span class="tag">${t}</span>`).join('')}</div>
      <div style="margin-top:8px"><a href="fiche/?id=${encodeURIComponent(f.id)}" target="_blank" rel="noopener" style="font-size:11px;color:#334155;text-decoration:underline">voir fiche</a> • <a href="${f.url}" target="_blank" rel="noopener" style="font-size:11px;color:#334155;text-decoration:underline">ouvrir site</a></div>
    `;
    RESULTS.appendChild(div);
  }
  if(list.length === FICHES.length){
    STATS.innerHTML = `<b>${FICHES.length} fiches vérifiées disponibles</b> • tapez pour filtrer`;
  } else {
    STATS.innerHTML = `${list.length} résultat${list.length>1?'s':''} sur <b>${FICHES.length} fiches vérifiées</b>`;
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

async function load(){
  log('Chargement fiches/index.json ...');
  try{
    const r = await fetch('./fiches/index.json?v=' + Date.now(), {cache:'no-store'});
    log(`fetch status: ${r.status}`);
    if(!r.ok) throw new Error('HTTP '+r.status);
    const data = await r.json();
    FICHES = Array.isArray(data) ? data : (data.fiches || []);
    log(`OK ${FICHES.length} fiches: ${FICHES.map(f=>f.id).join(', ')}`);
    render([], true);
  }catch(e){
    log('ERREUR: ' + e.message);
    STATS.textContent = 'Erreur chargement : ' + e.message;
  }
}

Q.addEventListener('input', filter);
BRAND.addEventListener('click', resetSearch);
load();
