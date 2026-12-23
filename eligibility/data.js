// Made-up clinic, patients and insurers. The records follow FHIR R4, the format health systems use to share data.
export const CLINIC = { name: 'MAPLE STREET FAMILY CLINIC', npi: '1234567893', id: 'MAPLECLINIC' };
export const DAY = '2027-01-12'; // the Tuesday being checked
const PLANS = { HHP: 'Harbor Health Plan', NWM: 'Northway Mutual', JPC: 'Juniper Care' };

// time, first, last, born, sex, visit, insurer, member number on file, plan on file
const VISITS = [
  ['08:30', 'Rosa', 'Delgado', '1984-03-11', 'female', 'Annual physical', 'HHP', 'HHP4410982', 'Harbor Silver'],
  ['08:50', 'Martin', 'Okafor', '1971-09-02', 'male', 'Blood pressure follow-up', 'NWM', 'NWM2207314', 'Northway Choice'],
  ['09:10', 'Lena', 'Fischer', '1992-12-19', 'female', 'New patient visit', 'JPC', 'JPC771903', 'Juniper Basic'],
  ['09:40', 'Samuel', 'Whitaker', '1958-06-27', 'male', 'Diabetes check', 'HHP', 'HHP4418830', 'Harbor Gold'],
  ['10:00', 'Priya', 'Raman', '1989-01-30', 'female', 'Skin rash', null, null, null],
  ['10:20', 'Theo', 'Lindqvist', '2015-08-14', 'male', 'Well-child visit', 'NWM', 'NWM2210077', 'Northway Family'],
  ['11:00', 'Grace', 'Abara', '1966-04-05', 'female', 'Knee pain', 'HHP', 'HHP4402215', 'Harbor Bronze'],
  ['11:30', 'Daniel', 'Cho', '1995-10-23', 'male', 'Flu symptoms', 'JPC', 'JPC7790041', 'Juniper Plus'],
  ['13:00', 'Ines', 'Moreau', '1979-02-16', 'female', 'Medication review', 'NWM', 'NWM2219945', 'Northway Choice'],
  ['13:30', 'Walter', 'Briggs', '1949-11-08', 'male', 'Shortness of breath', 'JPC', 'JPC7785520', 'Juniper Plus'],
  ['14:10', 'Hana', 'Sato', '2001-05-21', 'female', 'Allergy consult', 'HHP', 'HHP4421763', 'Harbor Silver'],
  ['15:00', 'Omar', 'Haddad', '1987-07-12', 'male', 'Back pain', 'NWM', 'NWM2230618', 'Northway Choice'],
];

const add = (time, min) => { const t = time.split(':').reduce((h, m) => +h * 60 + +m) + min; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
export const BUNDLE = {
  resourceType: 'Bundle', type: 'collection',
  entry: [
    ...Object.entries(PLANS).map(([id, name]) => ({ resourceType: 'Organization', id, name })),
    ...VISITS.flatMap(([time, first, last, birthDate, gender, visit, payer, member, plan], i) => {
      const n = String(i + 1).padStart(2, '0');
      return [
        { resourceType: 'Patient', id: 'pat-' + n, name: [{ family: last, given: [first] }], gender, birthDate },
        ...(payer ? [{ resourceType: 'Coverage', id: 'cov-' + n, status: 'active', subscriberId: member, beneficiary: { reference: 'Patient/pat-' + n }, payor: [{ reference: 'Organization/' + payer }],
          class: [{ type: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/coverage-class', code: 'plan' }] }, value: plan }] }] : []),
        { resourceType: 'Appointment', id: 'apt-' + n, status: 'booked', description: visit, start: `${DAY}T${time}:00-05:00`, end: `${DAY}T${add(time, 20)}:00-05:00`, participant: [{ actor: { reference: 'Patient/pat-' + n }, status: 'accepted' }] },
      ];
    }),
  ].map(resource => ({ resource })),
};

// What the pretend insurers know. A real insurer would look this up in its own systems.
export const MEMBERS = {
  HHP4410982: { last: 'DELGADO', plan: 'Harbor Silver', copay: 30, deductible: 250 },
  NWM2207314: { last: 'OKAFOR', plan: 'Northway Choice', ended: '2026-12-31' },
  HHP4418830: { last: 'WHITAKER', plan: 'Harbor Gold', copay: 15, deductible: 0 },
  NWM2210077: { last: 'LINDQVIST', plan: 'Northway Family', copay: 0, deductible: 0 },
  HHP4402215: { last: 'ABARA', plan: 'Harbor Bronze', copay: 60, deductible: 4200 },
  JPC7790041: { last: 'CHO', plan: 'Juniper Plus', copay: 25, deductible: 300 },
  NWM2219945: { last: 'MOREAU', plan: 'Northway Essential', copay: 45, deductible: 900 },
  JPC7785520: { down: true },
  HHP4421763: { last: 'SATO', plan: 'Harbor Silver', copay: 30, deductible: 500 },
  NWM2230618: { last: 'HADDAD', plan: 'Northway Choice', copay: 35, deductible: 150 },
};
