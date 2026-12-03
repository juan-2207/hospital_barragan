-- Esquema MySQL/MariaDB del sistema de registro hospitalario.
-- Modelo: roles, usuarios, médicos, pacientes, historia médica, atenciones,
-- diagnósticos, evoluciones, defunciones, áreas, camas y asignaciones.

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS death_records;
DROP TABLE IF EXISTS medical_evolutions;
DROP TABLE IF EXISTS encounter_diagnoses;
DROP TABLE IF EXISTS bed_assignments;
DROP TABLE IF EXISTS beds;
DROP TABLE IF EXISTS hospital_areas;
DROP TABLE IF EXISTS encounters;
DROP TABLE IF EXISTS medical_records;
DROP TABLE IF EXISTS patients;
DROP TABLE IF EXISTS doctors;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS clinical_pathologies;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  national_id VARCHAR(20) NOT NULL UNIQUE,
  first_name VARCHAR(50) NOT NULL,
  middle_name VARCHAR(50) NULL,
  last_name VARCHAR(50) NOT NULL,
  second_last_name VARCHAR(50) NULL,
  email VARCHAR(100) NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role_id INT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE doctors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  specialty VARCHAR(100) NOT NULL,
  license_number VARCHAR(30) NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_doctors_user FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE patients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  national_id VARCHAR(20) NOT NULL UNIQUE,
  is_temporary_id BOOLEAN NOT NULL DEFAULT FALSE,
  first_name VARCHAR(50) NOT NULL,
  middle_name VARCHAR(50) NULL,
  last_name VARCHAR(50) NOT NULL,
  second_last_name VARCHAR(50) NULL,
  birth_date DATE NULL,
  gender ENUM('female', 'male', 'other') NOT NULL,
  phone VARCHAR(20) NULL,
  address VARCHAR(255) NULL,
  residence_municipality VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medical_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL UNIQUE,
  blood_type VARCHAR(5) NULL,
  allergies TEXT NULL,
  medical_history TEXT NULL,
  opened_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_medical_records_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE encounters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  medical_record_id INT NOT NULL,
  attending_doctor_id INT NOT NULL,
  registered_by INT NOT NULL,
  previous_encounter_id INT NULL,
  admission_origin ENUM('emergency', 'consultation') NOT NULL,
  care_type ENUM('hospitalization', 'outpatient_consultation') NOT NULL,
  triage_level SMALLINT NULL,
  status ENUM('open', 'closed', 'audited') NOT NULL DEFAULT 'open',
  admission_date DATETIME NOT NULL,
  discharge_date DATETIME NULL,
  admission_reason TEXT NOT NULL,
  discharge_status ENUM('medical_discharge', 'deceased', 'transfer', 'requested_discharge') NULL,
  discharged_by INT NULL,
  transfer_destination VARCHAR(150) NULL,
  general_observations TEXT NULL,
  CONSTRAINT fk_encounters_record FOREIGN KEY (medical_record_id) REFERENCES medical_records(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_encounters_attending FOREIGN KEY (attending_doctor_id) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_encounters_registered FOREIGN KEY (registered_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_encounters_previous FOREIGN KEY (previous_encounter_id) REFERENCES encounters(id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_encounters_discharged FOREIGN KEY (discharged_by) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_encounters_record (medical_record_id),
  INDEX idx_encounters_admission (admission_date),
  INDEX idx_encounters_status_care (status, care_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE hospital_areas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  area_type VARCHAR(30) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE beds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bed_number VARCHAR(20) NOT NULL UNIQUE,
  area_id INT NOT NULL,
  status ENUM('available', 'occupied', 'maintenance', 'disinfection') NOT NULL DEFAULT 'available',
  observation VARCHAR(255) NULL,
  CONSTRAINT fk_beds_area FOREIGN KEY (area_id) REFERENCES hospital_areas(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_beds_area_status (area_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE bed_assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  encounter_id INT NOT NULL,
  bed_id INT NOT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  released_at DATETIME NULL,
  CONSTRAINT fk_assignments_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_assignments_bed FOREIGN KEY (bed_id) REFERENCES beds(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_assignments_bed_active (bed_id, released_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE clinical_pathologies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  category VARCHAR(100) NULL,
  pathology_description TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE encounter_diagnoses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  encounter_id INT NOT NULL,
  pathology_id INT NOT NULL,
  diagnosis_type ENUM('admission', 'principal', 'secondary', 'discharge') NOT NULL,
  diagnosed_by INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_diagnoses_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_diagnoses_pathology FOREIGN KEY (pathology_id) REFERENCES clinical_pathologies(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_diagnoses_doctor FOREIGN KEY (diagnosed_by) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE KEY uq_diagnosis (encounter_id, pathology_id, diagnosis_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medical_evolutions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  encounter_id INT NOT NULL,
  doctor_id INT NOT NULL,
  evolution_date DATETIME NOT NULL,
  symptoms_notes TEXT NOT NULL,
  signature_hash VARCHAR(255) NULL,
  signed_at DATETIME NULL,
  validated BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_evolutions_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_evolutions_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_evolutions_encounter_date (encounter_id, evolution_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE death_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  encounter_id INT NOT NULL UNIQUE,
  death_datetime DATETIME NOT NULL,
  basic_cause_pathology_id INT NOT NULL,
  immediate_cause_pathology_id INT NULL,
  certificate_number VARCHAR(30) NOT NULL UNIQUE,
  certified_by INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_death_encounter FOREIGN KEY (encounter_id) REFERENCES encounters(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_death_basic_cause FOREIGN KEY (basic_cause_pathology_id) REFERENCES clinical_pathologies(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_death_immediate_cause FOREIGN KEY (immediate_cause_pathology_id) REFERENCES clinical_pathologies(id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_death_certified FOREIGN KEY (certified_by) REFERENCES doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Roles base indicados en el modelo.
INSERT INTO roles (name, description) VALUES
  ('Administrator', 'Administrador del sistema'),
  ('Physician', 'Médico del hospital'),
  ('Statistics_Dept', 'Departamento de estadísticas')
ON DUPLICATE KEY UPDATE description = VALUES(description);
