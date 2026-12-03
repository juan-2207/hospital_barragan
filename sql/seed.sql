-- Datos de demostración. Ejecutar después de sql/schema.sql:
--   mysql -u root -p hospital_registry < sql/seed.sql
--
-- Contraseña de todos los usuarios demo: Password123!
-- admin@hospital.com   -> Administrator
-- doctor@hospital.com  -> Physician
-- stats@hospital.com   -> Statistics_Dept

INSERT IGNORE INTO roles (id, name, description) VALUES
  (1, 'Administrator', 'Administrador del sistema'),
  (2, 'Physician', 'Médico del hospital'),
  (3, 'Statistics_Dept', 'Departamento de estadísticas');

INSERT IGNORE INTO users
  (id, national_id, first_name, middle_name, last_name, second_last_name, email, password_hash, role_id, active, created_at)
VALUES
  (1, '1000000001', 'Ana', NULL, 'Torres', NULL, 'admin@hospital.com',
   '$2b$10$rMK4CdLLb3Vetc9vJwTDYei/ntVlRAvoPG8dSBNEbPFEMvMpxfSxW',
   (SELECT id FROM roles WHERE name = 'Administrator'), TRUE, NOW()),
  (2, '1000000002', 'Elena', NULL, 'Vidal', NULL, 'doctor@hospital.com',
   '$2b$10$rMK4CdLLb3Vetc9vJwTDYei/ntVlRAvoPG8dSBNEbPFEMvMpxfSxW',
   (SELECT id FROM roles WHERE name = 'Physician'), TRUE, NOW()),
  (3, '1000000003', 'Sofía', NULL, 'Ramírez', NULL, 'stats@hospital.com',
   '$2b$10$rMK4CdLLb3Vetc9vJwTDYei/ntVlRAvoPG8dSBNEbPFEMvMpxfSxW',
   (SELECT id FROM roles WHERE name = 'Statistics_Dept'), TRUE, NOW());

INSERT IGNORE INTO doctors (id, user_id, specialty, license_number, active) VALUES
  (1, 2, 'Medicina interna', 'LIC-1001', TRUE);

INSERT IGNORE INTO patients
  (id, national_id, is_temporary_id, first_name, middle_name, last_name, second_last_name,
   birth_date, gender, phone, address, residence_municipality, created_at)
VALUES
  (1, '2000000001', FALSE, 'Carlos', NULL, 'Rojas', NULL, '1985-04-12', 'male',
   '555-0101', 'Calle 1 # 10-20', 'Bogotá', NOW()),
  (2, 'TMP-0002', TRUE, 'María', 'José', 'López', 'Ruiz', '1992-09-30', 'female',
   NULL, NULL, NULL, NOW());

INSERT IGNORE INTO medical_records
  (id, patient_id, blood_type, allergies, medical_history, opened_at)
VALUES
  (1, 1, 'O+', 'Penicilina', 'Hipertensión arterial controlada', NOW());

INSERT IGNORE INTO clinical_pathologies
  (id, code, category, pathology_description, active)
VALUES
  (1, 'K29', 'Enfermedades digestivas', 'Gastritis', TRUE),
  (2, 'I10', 'Enfermedades circulatorias', 'Hipertensión esencial', TRUE);

INSERT IGNORE INTO hospital_areas (id, name, area_type, active) VALUES
  (1, 'Urgencias', 'emergency', TRUE),
  (2, 'Medicina interna', 'ward', TRUE);

INSERT IGNORE INTO beds (id, bed_number, area_id, status, observation) VALUES
  (1, 'U-01', 1, 'occupied', NULL),
  (2, 'MI-01', 2, 'available', NULL);

INSERT IGNORE INTO encounters
  (id, medical_record_id, attending_doctor_id, registered_by, previous_encounter_id,
   admission_origin, care_type, triage_level, status, admission_date, discharge_date,
   admission_reason, discharge_status, discharged_by, transfer_destination, general_observations)
VALUES
  (1, 1, 1, 1, NULL, 'emergency', 'hospitalization', 3, 'open',
   DATE_SUB(NOW(), INTERVAL 2 DAY), NULL, 'Dolor abdominal en epigastrio', NULL, NULL, NULL, NULL);

INSERT IGNORE INTO bed_assignments (id, encounter_id, bed_id, assigned_at, released_at) VALUES
  (1, 1, 1, DATE_SUB(NOW(), INTERVAL 2 DAY), NULL);

INSERT IGNORE INTO encounter_diagnoses
  (id, encounter_id, pathology_id, diagnosis_type, diagnosed_by, created_at)
VALUES
  (1, 1, 1, 'admission', 1, DATE_SUB(NOW(), INTERVAL 2 DAY));

INSERT IGNORE INTO medical_evolutions
  (id, encounter_id, doctor_id, evolution_date, symptoms_notes,
   signature_hash, signed_at, validated)
VALUES
  (1, 1, 1, DATE_SUB(NOW(), INTERVAL 1 DAY),
   'Paciente con dolor abdominal en descenso, tolera vía oral, signos vitales estables.',
   NULL, NULL, FALSE);
