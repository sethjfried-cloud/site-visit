import { BUNDLE, CLINIC } from './data.js';
import { parse, explain } from './x12.js';
import { run, query } from './pipeline.js';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const text = f => fetch('/eligibility/' + f).then(r => { if (!r.ok) throw new Error(f); return r.text(); });
const clock = s => { const [h, m] = s.slice(11).split(':'); return `${h % 12 || 12}:${m}`; };

const PICKS = {
  'Who needs a call?': null, // the triage query itself
  'Problems by insurer': `SELECT c.insurer,
       COUNT(*) AS visits,
       SUM(k.status <> 'active') AS not_confirmed
FROM coverage c
JOIN appointments a ON a.patient_id = c.patient_id
JOIN checks k       ON k.appointment_id = a.id
GROUP BY c.insurer
ORDER BY not_confirmed DESC;`,
  'Copays to collect': `SELECT p.name, k.copay
FROM checks k
JOIN appointments a ON a.id = k.appointment_id
JOIN patients p     ON p.id = a.patient_id
WHERE k.status = 'active' AND k.copay > 0
ORDER BY k.copay DESC;`,
};

function message(title, raw) {
  const box = el('div'); box.append(el('h3', title));
  const list = el('ul', null, 'msg');
  for (const s of parse(raw)) { const meaning = explain(s); if (!meaning) continue; const li = el('li'); li.append(el('p', meaning), el('code', s.join('*'))); list.append(li); }
  const d = el('details'); d.append(el('summary', 'Full message'), el('pre', raw));
  box.append(list, d); return box;
}

function detail(row, record) {
  const d = $('detail'), sent = record.sent;
  d.replaceChildren(el('h2', row.name), el('p', row.problem || 'Coverage confirmed', row.problem ? 'problem' : 'ready'), el('p', row.next_step === 'Ready' ? `Nothing to do. Collect $${row.copay} at check-in.` : row.next_step + '.'));
  if (sent) {
    const asked = el('details'); asked.append(el('summary', 'What the clinic asked (270)'), message('The question, line by line', sent));
    d.append(message('The insurer answered (271)', record.received), asked);
  }
  else d.append(el('p', 'No question was sent, because there is no insurer to ask.'));
  const f = el('details'); f.append(el('summary', 'Clinic records (FHIR)'), el('pre', JSON.stringify(record.records, null, 2)));
  const back = el('button', 'Back to visits', 'back'); back.onclick = () => { const b = document.querySelector('#visits [aria-pressed=true]'); b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); };
  d.append(f, back); d.scrollTop = 0;
}

function table({ columns, rows }) {
  if (!rows.length) return el('p', 'The query ran and returned no rows.');
  const t = el('table'), head = el('tr'); columns.forEach(c => { const h = el('th', c); h.scope = 'col'; head.append(h); });
  const th = el('thead'), tb = el('tbody'); th.append(head);
  rows.slice(0, 200).forEach(r => { const tr = el('tr'); columns.forEach(c => tr.append(el('td', r[c] ?? 'none'))); tb.append(tr); });
  t.append(th, tb); return t;
}

try {
  const [SQL, schema, triage] = await Promise.all([
    Promise.resolve().then(() => globalThis.initSqlJs({ locateFile: f => '/eligibility/vendor/' + f })),
    text('schema.sql'), text('triage.sql')]);
  const db = new SQL.Database(), trail = run(db, schema, BUNDLE, CLINIC), { rows } = query(db, triage);
  const bad = rows.filter(r => r.problem).length;
  $('sum').textContent = `${bad} of ${rows.length} visits need attention. The other ${rows.length - bad} are ready.`;
  for (const r of rows) {
    const li = el('li'), b = el('button'), who = el('span', null, 'who');
    who.append(el('b', r.name), `, ${r.visit.toLowerCase()}`);
    const time = el('time', clock(r.starts_at)); time.dateTime = r.starts_at;
    b.append(time, who, el('span', r.problem || 'Ready', r.problem ? 'problem' : 'ready'));
    if (r.problem) b.append(el('span', r.next_step, 'next'));
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      document.querySelectorAll('#visits button').forEach(x => x.setAttribute('aria-pressed', x === b));
      detail(r, trail.get(r.id));
      if (matchMedia('(max-width:820px)').matches) { $('detail').focus({ preventScroll: true }); $('detail').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
    };
    li.append(b); $('visits').append(li);
  }
  const first = $('visits').querySelector('button'); first.setAttribute('aria-pressed', 'true'); detail(rows[0], trail.get(rows[0].id));

  const go = () => { try { $('out').replaceChildren(table(query(db, $('sql').value))); } catch (e) { $('out').replaceChildren(el('p', 'That query didn’t run: ' + e.message, 'error')); } };
  for (const [name, sql] of Object.entries(PICKS)) { const b = el('button', name); b.onclick = () => { $('sql').value = (sql || triage).trim(); go(); }; $('picks').append(b); }
  $('sql').value = PICKS['Problems by insurer']; $('go').onclick = go;
} catch (e) {
  console.error(e); $('sum').textContent = 'The demo didn’t load. Refresh the page to try again.';
}
