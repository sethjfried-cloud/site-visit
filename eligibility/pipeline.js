// The whole overnight run: clinic records in, coverage checks out, everything stored in SQL tables.
import { build270, pretendInsurer, read271 } from './x12.js';

export function run(db, schema, bundle, clinic) {
  db.run(schema);
  const all = type => bundle.entry.map(e => e.resource).filter(r => r.resourceType === type);
  const id = ref => ref.reference.split('/')[1];
  const patients = new Map(all('Patient').map(p => [p.id, p])), insurers = new Map(all('Organization').map(o => [o.id, o.name]));
  const covers = new Map(all('Coverage').map(c => [id(c.beneficiary), c]));
  const trail = new Map(); // kept so staff can see exactly how each answer was reached
  for (const p of patients.values()) db.run('INSERT INTO patients VALUES (?,?,?)', [p.id, `${p.name[0].given[0]} ${p.name[0].family}`, p.birthDate]);
  for (const [pid, c] of covers) db.run('INSERT INTO coverage VALUES (?,?,?,?,?)', [c.id, pid, insurers.get(id(c.payor[0])), c.subscriberId, c.class[0].value]);
  all('Appointment').forEach((a, i) => {
    const pid = id(a.participant[0].actor), p = patients.get(pid), c = covers.get(pid);
    db.run('INSERT INTO appointments VALUES (?,?,?,?)', [a.id, pid, a.start.slice(0, 16).replace('T', ' '), a.description]);
    const record = { records: [a, p, c].filter(Boolean) };
    if (c) {
      const payer = id(c.payor[0]);
      record.sent = build270({ visit: a.id.toUpperCase(), day: a.start.slice(0, 10), payer, payerName: insurers.get(payer), member: c.subscriberId, first: p.name[0].given[0], last: p.name[0].family, born: p.birthDate, sex: p.gender }, clinic, i + 1);
      record.received = pretendInsurer(record.sent, clinic, i + 1);
      const r = read271(record.received);
      db.run('INSERT INTO checks VALUES (?,?,?,?,?,?,?)', [a.id, r.status, r.reason, r.plan, r.copay, r.deductible_left, r.plan_ended]);
    }
    trail.set(a.id, record);
  });
  return trail;
}

export function query(db, sql) {
  const [r] = db.exec(sql);
  return r ? { columns: r.columns, rows: r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) } : { columns: [], rows: [] };
}
