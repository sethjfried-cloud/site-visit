import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { BUNDLE, CLINIC } from '../eligibility/data.js';
import { build270, pretendInsurer, read271, parse, explain } from '../eligibility/x12.js';
import { run, query } from '../eligibility/pipeline.js';

const file = f => readFileSync(new URL('../eligibility/' + f, import.meta.url), 'utf8');
const SQL = await createRequire(import.meta.url)('../eligibility/vendor/sql-wasm.js')();
const db = new SQL.Database(), trail = run(db, file('schema.sql'), BUNDLE, CLINIC), { rows } = query(db, file('triage.sql'));
const by = n => rows.find(r => r.name.endsWith(n));

test('every visit gets exactly one row', () => { assert.equal(rows.length, 12); assert.equal(new Set(rows.map(r => r.id)).size, 12); });
test('each problem is caught', () => {
  assert.match(by('Okafor').problem, /ended 2026-12-31/);
  assert.match(by('Fischer').problem, /not recognized/);
  assert.match(by('Raman').problem, /No insurance/);
  assert.match(by('Abara').problem, /\$4200/);
  assert.match(by('Moreau').problem, /NORTHWAY ESSENTIAL/);
  assert.match(by('Briggs').problem, /unavailable/);
});
test('covered visits are ready, with a copay', () => { const ready = rows.filter(r => !r.problem); assert.equal(ready.length, 6); assert.ok(ready.every(r => r.next_step === 'Ready' && r.copay !== null)); });
test('problems come first', () => assert.deepEqual(rows.map(r => !r.problem), [...Array(6).fill(false), ...Array(6).fill(true)]));
test('messages are well formed', () => {
  for (const { sent, received } of trail.values()) for (const m of [sent, received].filter(Boolean)) {
    assert.equal(m.split('\n')[0].length, 106, 'ISA is always 106 characters');
    const s = parse(m), at = id => s.findIndex(x => x[0] === id);
    assert.equal(Number(s[at('SE')][1]), at('SE') - at('ST') + 1, 'SE counts its segments');
    assert.equal(s[at('ISA')][13], s[at('IEA')][2]);
    assert.ok(s.every(x => explain(x) !== undefined));
  }
});
const q = { visit: 'V1', day: '2027-01-12', payer: 'HHP', payerName: 'Harbor', member: 'HHP4410982', first: 'Rosa', last: 'Delgado', born: '1984-03-11', sex: 'female' };
const ask = x => read271(pretendInsurer(build270({ ...q, ...x }, CLINIC, 1), CLINIC, 1));
test('a wrong name is rejected, not approved', () => { const r = ask({ last: 'Smith' }); assert.equal(r.status, 'rejected'); assert.match(r.reason, /Name/); });
test('names can’t break the message format', () => { const m = build270({ ...q, last: 'O*NE~IL' }, CLINIC, 1); assert.equal(parse(m).find(s => s[1] === 'IL')[9], 'HHP4410982'); });
test('an unreadable answer is never treated as covered', () => assert.equal(read271('garbage').status, 'unknown'));
