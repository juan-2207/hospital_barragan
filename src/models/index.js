'use strict';

const { DataTypes } = require('sequelize');
const { getSequelize } = require('../config/db');

const sequelize = getSequelize();

const Role = require('./Role')(sequelize, DataTypes);
const User = require('./User')(sequelize, DataTypes);
const Doctor = require('./Doctor')(sequelize, DataTypes);
const Patient = require('./Patient')(sequelize, DataTypes);
const MedicalRecord = require('./MedicalRecord')(sequelize, DataTypes);
const Encounter = require('./Encounter')(sequelize, DataTypes);
const HospitalArea = require('./HospitalArea')(sequelize, DataTypes);
const Bed = require('./Bed')(sequelize, DataTypes);
const BedAssignment = require('./BedAssignment')(sequelize, DataTypes);
const ClinicalPathology = require('./ClinicalPathology')(sequelize, DataTypes);
const EncounterDiagnosis = require('./EncounterDiagnosis')(sequelize, DataTypes);
const MedicalEvolution = require('./MedicalEvolution')(sequelize, DataTypes);
const DeathRecord = require('./DeathRecord')(sequelize, DataTypes);

// roles 1:N users
Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });

// users 1:1 doctors
User.hasOne(Doctor, { foreignKey: 'user_id', as: 'doctor' });
Doctor.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// patients 1:1 medical_records
Patient.hasOne(MedicalRecord, { foreignKey: 'patient_id', as: 'medicalRecord' });
MedicalRecord.belongsTo(Patient, { foreignKey: 'patient_id', as: 'patient' });

// medical_records 1:N encounters
MedicalRecord.hasMany(Encounter, { foreignKey: 'medical_record_id', as: 'encounters' });
Encounter.belongsTo(MedicalRecord, { foreignKey: 'medical_record_id', as: 'medicalRecord' });

// doctors/users -> encounters
Doctor.hasMany(Encounter, { foreignKey: 'attending_doctor_id', as: 'attendedEncounters' });
Encounter.belongsTo(Doctor, { foreignKey: 'attending_doctor_id', as: 'attendingDoctor' });
User.hasMany(Encounter, { foreignKey: 'registered_by', as: 'registeredEncounters' });
Encounter.belongsTo(User, { foreignKey: 'registered_by', as: 'registeredBy' });
Doctor.hasMany(Encounter, { foreignKey: 'discharged_by', as: 'dischargedEncounters' });
Encounter.belongsTo(Doctor, { foreignKey: 'discharged_by', as: 'dischargedBy' });

// encounters auto-relación (emergencia -> hospitalización)
Encounter.hasMany(Encounter, { foreignKey: 'previous_encounter_id', as: 'followUpEncounters' });
Encounter.belongsTo(Encounter, { foreignKey: 'previous_encounter_id', as: 'previousEncounter' });

// hospital_areas 1:N beds
HospitalArea.hasMany(Bed, { foreignKey: 'area_id', as: 'beds' });
Bed.belongsTo(HospitalArea, { foreignKey: 'area_id', as: 'area' });

// encounters/beds -> bed_assignments
Encounter.hasMany(BedAssignment, { foreignKey: 'encounter_id', as: 'bedAssignments' });
BedAssignment.belongsTo(Encounter, { foreignKey: 'encounter_id', as: 'encounter' });
Bed.hasMany(BedAssignment, { foreignKey: 'bed_id', as: 'assignments' });
BedAssignment.belongsTo(Bed, { foreignKey: 'bed_id', as: 'bed' });

// encounters/pathologies/doctors -> encounter_diagnoses
Encounter.hasMany(EncounterDiagnosis, { foreignKey: 'encounter_id', as: 'diagnoses' });
EncounterDiagnosis.belongsTo(Encounter, { foreignKey: 'encounter_id', as: 'encounter' });
ClinicalPathology.hasMany(EncounterDiagnosis, { foreignKey: 'pathology_id', as: 'diagnoses' });
EncounterDiagnosis.belongsTo(ClinicalPathology, { foreignKey: 'pathology_id', as: 'pathology' });
Doctor.hasMany(EncounterDiagnosis, { foreignKey: 'diagnosed_by', as: 'diagnoses' });
EncounterDiagnosis.belongsTo(Doctor, { foreignKey: 'diagnosed_by', as: 'diagnosedBy' });

// encounters/doctors -> medical_evolutions
Encounter.hasMany(MedicalEvolution, { foreignKey: 'encounter_id', as: 'evolutions' });
MedicalEvolution.belongsTo(Encounter, { foreignKey: 'encounter_id', as: 'encounter' });
Doctor.hasMany(MedicalEvolution, { foreignKey: 'doctor_id', as: 'evolutions' });
MedicalEvolution.belongsTo(Doctor, { foreignKey: 'doctor_id', as: 'doctor' });

// death_records (1:1 con encounter)
Encounter.hasOne(DeathRecord, { foreignKey: 'encounter_id', as: 'deathRecord' });
DeathRecord.belongsTo(Encounter, { foreignKey: 'encounter_id', as: 'encounter' });
ClinicalPathology.hasMany(DeathRecord, {
  foreignKey: 'basic_cause_pathology_id',
  as: 'basicCauseDeathRecords',
});
DeathRecord.belongsTo(ClinicalPathology, {
  foreignKey: 'basic_cause_pathology_id',
  as: 'basicCausePathology',
});
ClinicalPathology.hasMany(DeathRecord, {
  foreignKey: 'immediate_cause_pathology_id',
  as: 'immediateCauseDeathRecords',
});
DeathRecord.belongsTo(ClinicalPathology, {
  foreignKey: 'immediate_cause_pathology_id',
  as: 'immediateCausePathology',
});
Doctor.hasMany(DeathRecord, { foreignKey: 'certified_by', as: 'certifiedDeathRecords' });
DeathRecord.belongsTo(Doctor, { foreignKey: 'certified_by', as: 'certifiedBy' });

async function syncModels(options = {}) {
  await sequelize.sync(options);
}

module.exports = {
  sequelize,
  DataTypes,
  Role,
  User,
  Doctor,
  Patient,
  MedicalRecord,
  Encounter,
  HospitalArea,
  Bed,
  BedAssignment,
  ClinicalPathology,
  EncounterDiagnosis,
  MedicalEvolution,
  DeathRecord,
  // Alias de compatibilidad con la estructura de modelos anterior.
  Usuario: User,
  Paciente: Patient,
  RecordMedico: MedicalRecord,
  PatologiaMedica: ClinicalPathology,
  EvolucionMedica: MedicalEvolution,
  syncModels,
};
