CREATE TABLE patients     (id TEXT PRIMARY KEY, name TEXT, born TEXT);
CREATE TABLE coverage     (id TEXT PRIMARY KEY, patient_id TEXT, insurer TEXT, member_number TEXT, plan TEXT);
CREATE TABLE appointments (id TEXT PRIMARY KEY, patient_id TEXT, starts_at TEXT, visit TEXT);
CREATE TABLE checks       (appointment_id TEXT PRIMARY KEY, status TEXT, reason TEXT, plan TEXT,
                           copay REAL, deductible_left REAL, plan_ended TEXT);
