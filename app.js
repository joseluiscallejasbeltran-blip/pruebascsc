import data from './data.js';

const $ = id => document.getElementById(id);
const search = $('search');
const listEl = $('list');
const itemInfo = $('item-info');
const capture = $('capture');
const codeEl = $('code');
const descEl = $('desc');
const groupEl = $('group');
const costEl = $('cost');
const qtyEl = $('qty');
const addBtn = $('add');
const cancelBtn = $('cancel');
const scanSim = $('scan-sim');
const exportBtn = $('export');
const clearBtn = $('clear');
const totalItems = $('total-items');
const totalQty = $('total-qty');

let catalog = data.map(it => ({
  code: String(it['Código']),
  desc: it['Descripción'],
  grupo: it['Grupo'],
  costo: it['Costo Promedio']
}));

// State: captures stored in localStorage
const KEY = 'inv_capturas_v1';
let captures = JSON.parse(localStorage.getItem(KEY) || '[]');

function saveState(){
  localStorage.setItem(KEY, JSON.stringify(captures));
  renderList();
}

function formatMoney(v){
  const n = Number(String(v).replace(/,/g,''));
  if (Number.isNaN(n)) return v;
  return n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
}

function findByCode(q){
  q = String(q).trim();
  return catalog.find(it => it.code === q);
}

function fuzzySearch(term){
  term = String(term).toLowerCase().trim();
  if (!term) return catalog.slice(0,50);
  return catalog.filter(it => it.code.includes(term) || it.desc.toLowerCase().includes(term)).slice(0,100);
}

function showItem(it){
  codeEl.textContent = it.code;
  descEl.textContent = it.desc;
  groupEl.textContent = it.grupo;
  costEl.textContent = formatMoney(it.costo);
  capture.classList.remove('hidden');
  itemInfo.classList.add('hidden');
  qtyEl.value = 1;
  qtyEl.focus();
}

function hideCapture(){
  capture.classList.add('hidden');
  itemInfo.classList.remove('hidden');
}

function renderList(){
  listEl.innerHTML = '';
  let totalPieces = 0;
  captures.forEach((c, idx) => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = `
      <div class="left">
        <div><strong>${c.code}</strong> — ${c.desc}</div>
        <div class="small">${c.grupo} • Costo: ${formatMoney(c.costo)}</div>
      </div>
      <div class="right">
        <div class="small">x ${c.qty}</div>
        <button data-idx="${idx}" class="rm">Eliminar</button>
      </div>
    `;
    listEl.appendChild(row);
    row.querySelector('.rm').addEventListener('click', ()=> {
      captures.splice(idx,1);
      saveState();
    });
    totalPieces += Number(c.qty || 0);
  });
  totalItems.textContent = captures.length;
  totalQty.textContent = totalPieces;
}

search.addEventListener('input', (e)=>{
  const val = e.target.value.trim();
  // quick exact-code open
  const exact = findByCode(val);
  if (exact){
    showItem(exact);
    return;
  }
  capture.classList.add('hidden');
  itemInfo.classList.remove('hidden');
  const matches = fuzzySearch(val);
  // show quick list inside item-info
  itemInfo.innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card';
  const header = document.createElement('div');
  header.innerHTML = `<div class="small">Resultados (${matches.length})</div>`;
  card.appendChild(header);
  matches.slice(0,60).forEach(m => {
    const r = document.createElement('div');
    r.className = 'item-row';
    r.style.margin = '6px 0';
    r.innerHTML = `<div class="left"><strong>${m.code}</strong> — ${m.desc}<div class="small">${m.grupo}</div></div>
                   <div class="right"><button data-code="${m.code}">Seleccionar</button></div>`;
    card.appendChild(r);
  });
  itemInfo.appendChild(card);
  itemInfo.classList.remove('hidden');

  // attach handlers
  itemInfo.querySelectorAll('button[data-code]').forEach(btn=>{
    btn.addEventListener('click', e=>{
      const code = e.currentTarget.dataset.code;
      const it = findByCode(code);
      if (it) showItem(it);
    });
  });
});

addBtn.addEventListener('click', ()=>{
  const code = codeEl.textContent;
  const it = findByCode(code);
  if (!it) return;
  const qty = Math.max(0, Math.round(Number(qtyEl.value) || 0));
  captures.push({ code: it.code, desc: it.desc, grupo: it.grupo, costo: it.costo, qty });
  saveState();
  hideCapture();
  search.value = '';
  itemInfo.innerHTML = '<div class="card empty"><div class="meta">Ítem agregado</div></div>';
});

cancelBtn.addEventListener('click', hideCapture);

scanSim.addEventListener('click', ()=>{
  // Simula un código: toma primer elemento de catálogo
  const it = catalog[0];
  if (it) {
    showItem(it);
  }
});

exportBtn.addEventListener('click', ()=>{
  if (captures.length === 0) {
    alert('No hay capturas para exportar.');
    return;
  }
  const headers = ['Código','Descripción','Grupo','Costo Promedio','Cantidad'];
  const rows = captures.map(c => [c.code, `"${c.desc.replace(/"/g,'""')}"`, `"${c.grupo.replace(/"/g,'""')}"`, c.costo, c.qty]);
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `captura_inventario_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

clearBtn.addEventListener('click', ()=>{
  if (!confirm('Limpiar todas las capturas guardadas?')) return;
  captures = [];
  saveState();
});

// initial render
renderList();

// support enter on search as code lookup
search.addEventListener('keydown', (e)=>{
  if (e.key === 'Enter') {
    const val = search.value.trim();
    const it = findByCode(val);
    if (it) showItem(it);
  }
});