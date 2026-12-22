import assert from 'node:assert/strict';
import { parseCSV, analyze, csv, demo, validDate, draft } from './core.mjs';

const rows = demo();
assert.equal(analyze(rows).filter(x => x.issues.length).length, 4);
assert.deepEqual(parseCSV(csv(rows)), rows);

const special = {
  ...rows[0],
  customer: 'Dílna "A"; Praha\nPobočka'
};
assert.deepEqual(parseCSV(csv([special])), [special]);
assert.throws(() => parseCSV('id,id\n1,2'), /opakovaný/);
assert.throws(() => parseCSV('id;customer\n1;x'), /Chybí/);
assert.throws(() => parseCSV('id\n"oops'), /uvozovka/);

const checks = analyze([{
  ...rows[0],
  damaged: '21',
  quantity: '20',
  promised_date: '2026-02-30'
}, {
  ...rows[0],
  damaged: '-1',
  quantity: 'abc'
}]);
assert(checks.every(o => o.issues.some(i => i.code === 'duplicate')));
assert(checks[0].issues.some(i => i.code === 'damaged_invalid'));
assert(checks[0].issues.some(i => i.code === 'date'));
assert(checks[1].issues.some(i => i.code === 'quantity'));
assert.equal(validDate('2026-02-30'), false);
assert.equal(validDate('2028-02-29'), true);
assert(!analyze([{
  ...rows[0],
  damaged: '0',
  status: 'shipped',
  promised_date: '2020-01-01'
}])[0].issues.some(i => i.code === 'late'));
assert(csv([{
  id: '=SUM(A1)'
}], ['id']).includes("'=SUM(A1)"));
assert(draft(analyze(rows)[0]).includes('5 z 20'));
assert(!draft(analyze(rows)[0]).includes('refund'));
console.log('PASS: demo, CSV round-trip/quoting, malformed imports, duplicates, quantities, dates, shipped orders, safe export, draft facts.');
