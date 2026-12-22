export const columns = ['id', 'customer', 'email', 'address', 'quantity', 'damaged', 'status', 'promised_date'];

export function parseCSV(input) {
  const text = input.replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/)[0];
  const delimiter = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  let rows = [],
    row = [],
    value = '',
    quoted = false,
    closed = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else value += c;
      continue;
    }
    if (c === '"') {
      if (value || closed) throw Error('Neočekávaná uvozovka v CSV.');
      quoted = true;
    } else if (c === delimiter) {
      row.push(value.trim());
      value = '';
      closed = false;
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      value = '';
      closed = false;
    } else {
      if (closed && !/\s/.test(c)) throw Error('Za uzavírací uvozovkou musí být oddělovač.');
      if (!closed) value += c;
    }
  }
  if (quoted) throw Error('V souboru chybí uzavírací uvozovka.');
  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  if (rows.length < 2) throw Error('CSV musí obsahovat hlavičku a alespoň jednu objednávku.');
  const header = rows.shift().map(x => x.toLowerCase());
  if (new Set(header).size !== header.length) throw Error('Hlavička obsahuje opakovaný název sloupce.');
  const missing = columns.filter(x => !header.includes(x));
  if (missing.length) throw Error('Chybí sloupce: ' + missing.join(', ') + '. Použij ukázkový soubor.');
  if (rows.length > 5000) throw Error('Maximum je 5 000 objednávek.');
  return rows.map((r, i) => {
    if (r.length !== header.length) throw Error(`Řádek ${i + 2} má jiný počet sloupců než hlavička.`);
    return Object.fromEntries(columns.map(k => [k, r[header.indexOf(k)]]));
  });
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function validDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T12:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === v;
}

const integer = v => /^\d+$/.test(String(v));

export function analyze(orders, day = today()) {
  const counts = new Map();
  for (const o of orders) if (o.id) counts.set(o.id, (counts.get(o.id) || 0) + 1);
  return orders.map((o, index) => {
    const issues = [];
    const add = (code, label, action) => issues.push({
      code,
      label,
      action
    });
    if (!o.id) add('id', 'Chybí číslo objednávky', 'Doplň číslo podle původního dokladu.');else if (counts.get(o.id) > 1) add('duplicate', 'Duplicitní číslo', 'Ověř, zda jde o dvě objednávky nebo opakovaný záznam.');
    if (!o.customer) add('customer', 'Chybí zákazník', 'Doplň název zákazníka.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) add('email', 'Neplatný nebo chybějící e-mail', 'Ověř kontaktní e-mail; zprávu zatím neodesílej.');
    if (!o.address) add('address', 'Chybí adresa', 'Vyžádej si úplnou doručovací adresu.');
    if (!integer(o.quantity) || Number(o.quantity) < 1) add('quantity', 'Neplatný počet kusů', 'Počet musí být celé číslo větší než nula.');
    if (!integer(o.damaged) || Number(o.damaged) > Number(o.quantity)) add('damaged_invalid', 'Neplatný počet poškozených kusů', 'Zadej celé číslo od nuly do celkového počtu kusů.');else if (Number(o.damaged) > 0) add('damage', 'Poškozené zboží', 'Zdokumentuj poškození a ověř další postup s odpovědnou osobou.');
    if (!['pending', 'ready', 'shipped'].includes(o.status)) add('status', 'Neznámý stav', 'Vyber čeká, připraveno nebo odesláno.');
    if (!validDate(o.promised_date)) add('date', 'Chybí nebo je neplatný termín', 'Doplň dohodnutý termín ve formátu RRRR-MM-DD.');else if (o.status !== 'shipped' && o.promised_date < day) add('late', 'Po termínu odeslání', 'Ověř aktuální termín; zákazníkovi neslibuj neověřené datum.');
    return {
      ...o,
      index,
      issues,
      severity: issues.length ? 'attention' : 'ok'
    };
  });
}

export function draft(o) {
  if (!o.issues.length) return `Dobrý den,\n\nobjednávku ${o.id} evidujeme v našem systému. Děkujeme za Vaši objednávku.\n\nS pozdravem\nzákaznický tým`;
  const codes = new Set(o.issues.map(x => x.code));
  let parts = [];
  if (codes.has('damage')) parts.push(`U objednávky ${o.id || '(číslo k ověření)'} jsme zaznamenali poškození ${o.damaged} z ${o.quantity} kusů. Omlouváme se za komplikace. Další postup ověřujeme.`);
  if (codes.has('late')) parts.push('Dohodnutý termín odeslání již uplynul. Ověřujeme stav objednávky a aktuální možnosti odeslání. Potvrzený termín Vám sdělíme po ověření.');
  if (codes.has('address')) parts.push('Prosíme o doplnění úplné doručovací adresy včetně PSČ.');
  if (!parts.length) parts.push(`U objednávky ${o.id || '(číslo k ověření)'} ověřujeme správnost údajů. Jakmile kontrolu dokončíme, budeme Vás informovat.`);
  return 'Dobrý den,\n\n' + parts.join('\n\n') + '\n\nDěkujeme za pochopení.\n\nS pozdravem\nzákaznický tým';
}

export function csv(rows, header = columns) {
  const safe = v => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  return '\uFEFF' + [header, ...rows.map(o => header.map(k => o[k]))].map(r => r.map(safe).join(';')).join('\r\n');
}

export function demo() {
  const date = delta => {
    const d = new Date();
    d.setDate(d.getDate() + delta);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  return [['OBJ-1041', 'Kavárna Pod lipou', 'kavarna@example.com', 'Lipová 12, Znojmo, 669 02', '20', '5', 'pending', date(1)], ['OBJ-1042', 'Ateliér Sever', 'atelier@example.com', '', '8', '0', 'pending', date(2)], ['OBJ-1043', 'Dílna Novotný', 'dilna@example.com', 'Dlouhá 8, Znojmo, 669 02', '12', '0', 'ready', date(-2)], ['OBJ-1044', 'Studio Forma', 'studio@example.com', 'Polní 24, Brno, 602 00', '6', '0', 'ready', date(1)], ['OBJ-1045', 'Zahrada U lesa', 'zahrada.example.com', 'Lesní 7, Znojmo, 669 02', '15', '0', 'pending', date(3)], ['OBJ-1046', 'Penzion Výhled', 'penzion@example.com', 'Horní 2, Znojmo, 669 02', '10', '0', 'shipped', date(-1)], ['OBJ-1047', 'Malý obchod', 'obchod@example.com', 'Nová 16, Znojmo, 669 02', '4', '0', 'ready', date(2)], ['OBJ-1048', 'Servis Jih', 'servis@example.com', 'Tovární 5, Znojmo, 669 02', '9', '0', 'ready', date(1)]].map(r => Object.fromEntries(columns.map((k, i) => [k, r[i]])));
}
