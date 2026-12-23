-- One row per visit. The first rule that matches decides what staff should do.
SELECT
  a.id,
  a.starts_at,
  p.name,
  a.visit,
  CASE
    WHEN c.id IS NULL              THEN 'No insurance on file'
    WHEN k.status = 'inactive'     THEN 'Coverage ended ' || k.plan_ended
    WHEN k.status = 'rejected'     THEN k.reason
    WHEN k.status = 'no answer'    THEN k.reason
    WHEN k.status = 'active'
     AND UPPER(c.plan) <> k.plan   THEN 'Plan changed to ' || k.plan
    WHEN k.deductible_left >= 1000 THEN 'High deductible: $' || CAST(k.deductible_left AS INTEGER) || ' left'
    WHEN k.status = 'active'       THEN NULL
    ELSE 'Check didn’t finish'
  END AS problem,
  CASE
    WHEN c.id IS NULL              THEN 'Ask the patient for their insurance details'
    WHEN k.status = 'inactive'     THEN 'Ask the patient for their new insurance'
    WHEN k.status = 'rejected'     THEN 'Confirm the details on the patient’s card'
    WHEN k.status = 'no answer'    THEN 'Run the check again, then call the insurer'
    WHEN k.status = 'active'
     AND UPPER(c.plan) <> k.plan   THEN 'Confirm the new plan and update the record'
    WHEN k.deductible_left >= 1000 THEN 'Give the patient a cost estimate before the visit'
    WHEN k.status = 'active'       THEN 'Ready'
    ELSE 'Check coverage by hand'
  END AS next_step,
  k.copay
FROM appointments a
JOIN patients p      ON p.id = a.patient_id
LEFT JOIN coverage c ON c.patient_id = p.id      -- LEFT JOIN keeps visits with no insurance
LEFT JOIN checks k   ON k.appointment_id = a.id
ORDER BY problem IS NULL, a.starts_at;
