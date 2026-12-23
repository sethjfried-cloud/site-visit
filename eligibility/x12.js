// Builds and reads the two messages used across US healthcare to check coverage.
// 270: "Is this patient covered?"   271: the insurer's answer.
// This is a teaching subset of version 005010X279A1. A production system would use a clearinghouse and validate every segment.
import { MEMBERS } from './data.js';

const compact = d => d.replaceAll('-', '');
const clean = s => String(s).toUpperCase().replace(/[*~:^]/g, ' ');

function envelope(kind, group, from, to, control, day, body) {
  const num = String(control).padStart(9, '0'), d = compact(day);
  const set = [`ST*${kind}*0001*005010X279A1`, ...body];
  return [
    `ISA*00*${' '.repeat(10)}*00*${' '.repeat(10)}*ZZ*${from.padEnd(15)}*ZZ*${to.padEnd(15)}*${d.slice(2)}*0600*^*00501*${num}*0*T*:`,
    `GS*${group}*${from}*${to}*${d}*0600*${control}*X*005010X279A1`,
    ...set, `SE*${set.length + 1}*0001`, `GE*1*${control}`, `IEA*1*${num}`,
  ].map(s => s + '~').join('\n');
}

const parties = (q, clinic) => [
  'HL*1**20*1', `NM1*PR*2*${clean(q.payerName)}*****PI*${q.payer}`,
  'HL*2*1*21*1', `NM1*1P*2*${clinic.name}*****XX*${clinic.npi}`,
  'HL*3*2*22*0',
];
const person = q => [`NM1*IL*1*${clean(q.last)}*${clean(q.first)}****MI*${clean(q.member)}`, `DMG*D8*${compact(q.born)}*${q.sex === 'female' ? 'F' : 'M'}`];

export function build270(q, clinic, control) {
  return envelope('270', 'HS', clinic.id, q.payer, control, q.day, [
    `BHT*0022*13*${q.visit}*${compact(q.day)}*0600`, ...parties(q, clinic),
    `TRN*1*${q.visit}*9${clinic.id}`, ...person(q), `DTP*291*D8*${compact(q.day)}`, 'EQ*30',
  ]);
}

// Stands in for the insurer: reads the 270 and writes a 271.
export function pretendInsurer(message, clinic, control) {
  const s = parse(message), find = (id, code) => s.find(x => x[0] === id && (!code || x[1] === code));
  const who = find('NM1', 'IL'), payer = find('NM1', 'PR'), dmg = find('DMG'), day = find('DTP', '291')[3], trace = find('TRN')[2];
  const q = { payer: payer[9], payerName: payer[3], last: who[3], first: who[4], member: who[9], born: dmg[2], sex: dmg[3] === 'F' ? 'female' : 'male' };
  const m = MEMBERS[q.member], date = `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}`;
  const top = parties(q, clinic), reply = body => envelope('271', 'HB', q.payer, clinic.id, control, date, [`BHT*0022*11*${trace}*${day}*0600`, ...body]);
  if (m?.down) return reply([...top.slice(0, 1).map(x => x.replace(/1$/, '0')), top[1], 'AAA*Y**42*R']);
  const me = [...top, `TRN*2*${trace}*9${clinic.id}`, ...person(q)];
  if (!m || m.last !== q.last) return reply([...me.slice(0, -1), `AAA*N**${m ? 73 : 72}*C`, me.at(-1)]);
  if (m.ended && m.ended < date) return reply([...me, `DTP*347*D8*${compact(m.ended)}`, `EB*6**30**${clean(m.plan)}`]);
  return reply([...me, `DTP*291*D8*${day}`, `EB*1**30**${clean(m.plan)}`, `EB*B*IND*98***27*${m.copay}`, `EB*C*IND*30***29*${m.deductible}`]);
}

export const parse = message => message.split('~').map(s => s.trim()).filter(Boolean).map(s => s.split('*'));

const REASONS = { 42: 'Insurer’s system was unavailable', 72: 'Member number not recognized', 73: 'Name doesn’t match the member number', 75: 'Member not found' };
const iso = d => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;

// Turns a 271 into the few facts the front desk needs.
export function read271(message) {
  const out = { status: 'unknown', reason: null, plan: null, copay: null, deductible_left: null, plan_ended: null };
  for (const s of parse(message)) {
    if (s[0] === 'AAA') { out.status = s[3] === '42' ? 'no answer' : 'rejected'; out.reason = REASONS[s[3]] || 'Rejected, code ' + s[3]; }
    if (s[0] === 'DTP' && s[1] === '347') out.plan_ended = iso(s[3]);
    if (s[0] !== 'EB') continue;
    if (s[1] === '1') { out.status = 'active'; out.plan = s[5]; }
    if (s[1] === '6') { out.status = 'inactive'; out.plan = s[5]; }
    if (s[1] === 'B') out.copay = Number(s[7]);
    if (s[1] === 'C') out.deductible_left = Number(s[7]);
  }
  return out;
}

// Plain-English meaning of each segment, for the detail view. Envelope lines return null.
export function explain(s) {
  const who = { PR: 'Insurer', '1P': 'Clinic', IL: 'Patient' }, level = { 20: 'insurer', 21: 'clinic', 22: 'patient' };
  switch (s[0]) {
    case 'ST': return s[1] === '270' ? 'This is a coverage question' : 'This is a coverage answer';
    case 'HL': return `Next section: the ${level[s[3]]}`;
    case 'NM1': return `${who[s[1]]}: ${[s[4], s[3]].filter(Boolean).join(' ')}, ID ${s[9]}`;
    case 'TRN': return 'Tracking number that ties the answer to the question';
    case 'DMG': return `Born ${iso(s[2])}`;
    case 'DTP': return s[1] === '347' ? `Coverage ended ${iso(s[3])}` : `Date of the visit: ${iso(s[3])}`;
    case 'EQ': return 'Asking about general health coverage (code 30)';
    case 'AAA': return `Couldn’t answer: ${REASONS[s[3]] || 'code ' + s[3]}`;
    case 'EB': return { 1: `Covered, plan ${s[5]}`, 6: `Not covered, plan ${s[5]}`, B: `Copay $${s[7]} per visit`, C: `Deductible still to pay: $${s[7]}` }[s[1]];
    default: return null;
  }
}
