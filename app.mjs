import { analyze, parseCSV, draft, demo, csv, columns } from './core.mjs';
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[c]);
let rows = demo(),
  selected = 0,
  edit = false,
  analysis = [];

function notify(s) {
  $('feedback').textContent = s;
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], {
    type: 'text/csv;charset=utf-8'
  }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function render() {
  analysis = analyze(rows);
  const errors = analysis.filter(x => x.issues.length).length;
  $('total').textContent = rows.length;
  $('attention').textContent = errors;
  $('clean').textContent = rows.length - errors;
  const q = $('search').value.toLocaleLowerCase();
  const filter = $('filter').value;
  const visible = analysis.filter(o => (o.id + ' ' + o.customer).toLocaleLowerCase().includes(q) && (filter === 'all' || o.severity === filter));
  if (!visible.some(x => x.index === selected)) selected = visible[0]?.index ?? null;
  $('count').textContent = `${visible.length} z ${rows.length}`;
  $('orders').innerHTML = visible.length ? visible.map(o => `<button class="order ${o.index === selected ? 'active' : ''}" data-index="${o.index}" aria-pressed="${o.index === selected}"><span><strong>${esc(o.id || 'Bez čísla')}</strong><span class="customer">${esc(o.customer || 'Neznámý zákazník')}</span></span><span class="badge ${o.severity}">${o.issues.length ? `${o.issues.length} ${o.issues.length === 1 ? 'problém' : o.issues.length < 5 ? 'problémy' : 'problémů'}` : 'Bez chyby'}</span></button>`).join('') : '<div class="empty">Žádné objednávky neodpovídají filtru. Zkus jiné hledání nebo zobraz všechny.</div>';
  $('orders').querySelectorAll('button').forEach(b => b.onclick = () => {
    selected = Number(b.dataset.index);
    edit = false;
    render();
  });
  renderDetail();
}

function renderDetail() {
  const o = analysis.find(x => x.index === selected);
  if (!o) {
    $('detail').innerHTML = '<div class="empty">Vyber objednávku ze seznamu.</div>';
    return;
  }
  $('detail').innerHTML = `<div class="detail-top"><div><small>DETAIL OBJEDNÁVKY</small><h2>${esc(o.id || 'Bez čísla')}</h2></div><span class="badge ${o.severity}">${o.issues.length ? 'K řešení' : 'Bez nalezené chyby'}</span></div><p class="customer-line">${esc(o.customer || 'Neznámý zákazník')}<br>${esc(o.email || 'E-mail není vyplněn')}</p><h3>Výsledek kontroly</h3>${o.issues.length ? '<ul class="issues">' + o.issues.map(x => `<li class="issue"><strong>${esc(x.label)}</strong><p>${esc(x.action)}</p></li>`).join('') + '</ul>' : '<div class="success">Zadané údaje prošly dostupnými kontrolami. Nejde o potvrzení skutečného stavu zásilky.</div>'}<button class="edit-toggle" id="edit">${edit ? 'Zavřít úpravu' : 'Zobrazit a opravit údaje'}</button><div id="edit-area"></div><div class="message-head"><h3>Návrh zprávy zákazníkovi</h3><span>Šablona</span></div><label class="sr-only" for="message">Text zprávy k úpravě</label><textarea id="message" class="message"></textarea><p class="draft-note">Text můžeš upravit. Před použitím ověř údaje a další postup. Zpráva se automaticky neodesílá.</p><button class="copy" id="copy">Kopírovat návrh zprávy</button>`;
  $('message').value = draft(o);
  $('edit').onclick = () => {
    edit = !edit;
    renderDetail();
  };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('message').value);
      notify('Návrh zprávy je zkopírovaný. Před odesláním ho zkontroluj.');
    } catch {
      $('message').focus();
      $('message').select();
      notify('Automatické kopírování není dostupné. Vybraný text zkopíruj pomocí Ctrl+C.');
    }
  };
  if (edit) {
    const names = {
      id: 'Číslo objednávky',
      customer: 'Zákazník',
      email: 'E-mail',
      address: 'Doručovací adresa',
      quantity: 'Celkem kusů',
      damaged: 'Poškozené kusy',
      promised_date: 'Termín odeslání'
    };
    $('edit-area').innerHTML = `<form id="edit-form" class="edit-form">${Object.entries(names).map(([k, label]) => `<label class="${['address', 'email'].includes(k) ? 'wide' : ''}">${label}<input name="${k}" value="${esc(o[k])}" type="${k === 'promised_date' ? 'date' : 'text'}"></label>`).join('')}<label>Stav<select name="status"><option value="pending">Čeká</option><option value="ready">Připraveno</option><option value="shipped">Odesláno</option></select></label><button class="primary wide" type="submit">Uložit a znovu zkontrolovat</button></form>`;
    $('edit-form').elements.status.value = ['pending', 'ready', 'shipped'].includes(o.status) ? o.status : 'pending';
    $('edit-form').onsubmit = e => {
      e.preventDefault();
      rows[selected] = Object.fromEntries(columns.map(k => [k, String(new FormData(e.target).get(k) ?? '').trim()]));
      edit = false;
      notify('Změny jsou uložené v této relaci. Kontrola byla přepočítána.');
      render();
    };
  }
}
$('search').oninput = () => {
  edit = false;
  render();
};
$('filter').onchange = () => {
  edit = false;
  render();
};
$('upload-button').onclick = () => $('upload').click();
$('upload').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 5 * 1024 * 1024) throw Error('Soubor je větší než 5 MB.');
    const incoming = parseCSV(await file.text());
    rows = incoming;
    selected = 0;
    edit = false;
    $('search').value = '';
    $('filter').value = 'all';
    $('source').textContent = file.name;
    $('source-note').textContent = ' — importováno pouze do tohoto prohlížeče.';
    notify(`Načteno ${rows.length} objednávek.`);
    render();
  } catch (err) {
    notify('Import se nezdařil: ' + err.message + ' Původní data zůstala zachována.');
  } finally {
    e.target.value = '';
  }
};
$('reset').onclick = () => {
  if (!confirm('Obnovit ukázku? Aktuálně načtené údaje a úpravy se nahradí.')) return;
  rows = demo();
  selected = 0;
  edit = false;
  $('search').value = '';
  $('filter').value = 'all';
  $('source').textContent = 'Ukázková data';
  $('source-note').textContent = ' — fiktivní objednávky pro vyzkoušení.';
  notify('Ukázková data jsou obnovená.');
  render();
};
$('sample').onclick = () => download('skladpilot-ukazka.csv', csv(demo()));
$('export').onclick = () => download('skladpilot-kontrola.csv', csv(analysis.map(o => ({
  ...o,
  result: o.issues.length ? 'K řešení' : 'Bez nalezené chyby',
  issues: o.issues.map(i => i.label).join(' | ')
})), [...columns, 'result', 'issues']));
$('guide').onclick = () => $('help').showModal();
$('close-help').onclick = () => $('help').close();
render();
