'use strict';

const bcrypt = require('bcrypt');

const now = () => new Date().toISOString();

function decorate(attributes) {
  const row = { ...attributes };
  Object.defineProperties(row, {
    toJSON: { enumerable: false, value: () => ({ ...row }) },
    get: { enumerable: false, value: (key) => row[key] },
    update: {
      enumerable: false,
      value: async (changes) => {
        Object.assign(row, changes);
        row.updated_at = now();
        return row;
      },
    },
  });
  return row;
}

function matches(row, where = {}) {
  return Object.entries(where).every(([key, value]) => {
    if (value === undefined) return true;
    const current = row[key];
    if (typeof current === 'string' && typeof value === 'string') {
      return current.toLowerCase() === value.toLowerCase();
    }
    return String(current) === String(value);
  });
}

class MemoryModel {
  constructor(name, rows = [], { relations = {}, defaults = {} } = {}) {
    this.name = name;
    this.relations = relations;
    this.defaults = defaults;
    this.rows = rows.map(decorate);
    this.nextId = Math.max(0, ...this.rows.map((row) => Number(row.id))) + 1;
  }

  attach(row, include = []) {
    if (!row) return null;
    for (const item of include || []) {
      const alias = item.as;
      const relation = this.relations[alias];
      if (!relation) continue;
      const target = relation.model.rows.find(
        (candidate) =>
          String(candidate[relation.targetKey || 'id']) === String(row[relation.localKey]),
      );
      row[alias] = target || null;
    }
    return row;
  }

  orderRows(rows, order) {
    if (!order || order.length === 0) return rows;
    const [field, direction] = order[0];
    const sorted = [...rows].sort((a, b) => {
      const left = a[field];
      const right = b[field];
      if (typeof left === 'number' && typeof right === 'number') return left - right;
      return String(left ?? '').localeCompare(String(right ?? ''));
    });
    return String(direction).toUpperCase() === 'DESC' ? sorted.reverse() : sorted;
  }

  async findOne({ where, include } = {}) {
    const row = this.rows.find((candidate) => matches(candidate, where));
    return this.attach(row || null, include);
  }

  async findByPk(id, { include } = {}) {
    const row = this.rows.find((candidate) => String(candidate.id) === String(id));
    return this.attach(row || null, include);
  }

  async findAll({ where, include, order, limit, offset } = {}) {
    let rows = this.rows.filter((row) => matches(row, where));
    rows = this.orderRows(rows, order);
    if (offset) rows = rows.slice(offset);
    if (limit) rows = rows.slice(0, limit);
    return rows.map((row) => this.attach(row, include));
  }

  async findAndCountAll({ where, include, order, limit, offset } = {}) {
    const filtered = this.rows.filter((row) => matches(row, where));
    let rows = this.orderRows(filtered, order);
    if (offset) rows = rows.slice(offset);
    if (limit) rows = rows.slice(0, limit);
    return {
      rows: rows.map((row) => this.attach(row, include)),
      count: filtered.length,
    };
  }

  async create(data) {
    const timestamp = now();
    const row = decorate({
      ...this.defaults,
      ...data,
      id: data.id ?? this.nextId,
      created_at: data.created_at ?? timestamp,
      updated_at: data.updated_at ?? timestamp,
    });
    this.nextId = Math.max(this.nextId + 1, Number(row.id) + 1);
    this.rows.push(row);
    return row;
  }

  async count() {
    return this.rows.length;
  }
}

async function createInMemoryModels() {
  const passwordHash = await bcrypt.hash('Password123!', 4);

  const Role = new MemoryModel('Role', [
    { id: 1, name: 'Administrator', description: 'Administrador del sistema' },
    { id: 2, name: 'Physician', description: 'Médico del hospital' },
    { id: 3, name: 'Statistics_Dept', description: 'Departamento de estadísticas' },
  ]);

  const User = new MemoryModel(
    'User',
    [
      {
        id: 1,
        national_id: '1000000001',
        first_name: 'Ana',
        middle_name: null,
        last_name: 'Torres',
        second_last_name: null,
        email: 'admin@hospital.com',
        password_hash: passwordHash,
        role_id: 1,
        active: true,
        created_at: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 2,
        national_id: '1000000002',
        first_name: 'Elena',
        middle_name: null,
        last_name: 'Vidal',
        second_last_name: null,
        email: 'doctor@hospital.com',
        password_hash: passwordHash,
        role_id: 2,
        active: true,
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ],
    {
      defaults: { active: true },
      relations: {
        role: { model: Role, localKey: 'role_id', targetKey: 'id' },
      },
    },
  );

  const Doctor = new MemoryModel(
    'Doctor',
    [
      {
        id: 1,
        user_id: 2,
        specialty: 'Medicina interna',
        license_number: 'LIC-1001',
        active: true,
      },
    ],
    {
      defaults: { active: true },
      relations: {
        user: { model: User, localKey: 'user_id', targetKey: 'id' },
      },
    },
  );

  const Patient = new MemoryModel('Patient', [
    {
      id: 1,
      national_id: '2000000001',
      is_temporary_id: false,
      first_name: 'Carlos',
      middle_name: null,
      last_name: 'Rojas',
      second_last_name: null,
      birth_date: '1985-04-12',
      gender: 'male',
      phone: '555-0101',
      address: 'Calle 1',
      residence_municipality: 'Bogotá',
      created_at: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 2,
      national_id: 'TMP-0002',
      is_temporary_id: true,
      first_name: 'María',
      middle_name: 'José',
      last_name: 'López',
      second_last_name: 'Ruiz',
      birth_date: '1992-09-30',
      gender: 'female',
      phone: null,
      address: null,
      residence_municipality: null,
      created_at: '2026-01-02T00:00:00.000Z',
    },
  ]);

  const MedicalRecord = new MemoryModel(
    'MedicalRecord',
    [
      {
        id: 1,
        patient_id: 1,
        blood_type: 'O+',
        allergies: 'Penicilina',
        medical_history: 'Hipertensión',
        opened_at: '2026-01-01T00:00:00.000Z',
      },
    ],
    {
      relations: {
        patient: { model: Patient, localKey: 'patient_id', targetKey: 'id' },
      },
    },
  );

  const Encounter = new MemoryModel(
    'Encounter',
    [
      {
        id: 1,
        medical_record_id: 1,
        attending_doctor_id: 1,
        registered_by: 1,
        previous_encounter_id: null,
        admission_origin: 'emergency',
        care_type: 'hospitalization',
        triage_level: 3,
        status: 'open',
        admission_date: '2026-01-10T08:00:00.000Z',
        discharge_date: null,
        admission_reason: 'Dolor abdominal',
        discharge_status: null,
        discharged_by: null,
        transfer_destination: null,
        general_observations: null,
      },
    ],
    {
      defaults: {
        status: 'open',
        previous_encounter_id: null,
        discharge_date: null,
        discharge_status: null,
        discharged_by: null,
        transfer_destination: null,
        general_observations: null,
      },
      relations: {
        medicalRecord: {
          model: MedicalRecord,
          localKey: 'medical_record_id',
          targetKey: 'id',
        },
        attendingDoctor: { model: Doctor, localKey: 'attending_doctor_id', targetKey: 'id' },
        registeredBy: { model: User, localKey: 'registered_by', targetKey: 'id' },
        previousEncounter: { model: null, localKey: 'previous_encounter_id', targetKey: 'id' },
        dischargedBy: { model: Doctor, localKey: 'discharged_by', targetKey: 'id' },
      },
    },
  );
  // Self-reference de encounters después de crear la instancia.
  Encounter.relations.previousEncounter.model = Encounter;

  const HospitalArea = new MemoryModel('HospitalArea', [
    { id: 1, name: 'Urgencias', area_type: 'emergency', active: true },
    { id: 2, name: 'Medicina interna', area_type: 'ward', active: true },
  ]);

  const Bed = new MemoryModel(
    'Bed',
    [
      {
        id: 1,
        bed_number: 'U-01',
        area_id: 1,
        status: 'available',
        observation: null,
      },
    ],
    {
      defaults: { status: 'available', observation: null },
      relations: {
        area: { model: HospitalArea, localKey: 'area_id', targetKey: 'id' },
      },
    },
  );

  const BedAssignment = new MemoryModel('BedAssignment', [], {
    defaults: { released_at: null },
    relations: {
      encounter: { model: Encounter, localKey: 'encounter_id', targetKey: 'id' },
      bed: { model: Bed, localKey: 'bed_id', targetKey: 'id' },
    },
  });

  const ClinicalPathology = new MemoryModel('ClinicalPathology', [
    {
      id: 1,
      code: 'K29',
      category: 'Enfermedades digestivas',
      pathology_description: 'Gastritis',
      active: true,
    },
    {
      id: 2,
      code: 'I10',
      category: 'Enfermedades circulatorias',
      pathology_description: 'Hipertensión esencial',
      active: true,
    },
  ]);

  const EncounterDiagnosis = new MemoryModel('EncounterDiagnosis', [], {
    relations: {
      encounter: { model: Encounter, localKey: 'encounter_id', targetKey: 'id' },
      pathology: { model: ClinicalPathology, localKey: 'pathology_id', targetKey: 'id' },
      diagnosedBy: { model: Doctor, localKey: 'diagnosed_by', targetKey: 'id' },
    },
  });

  const MedicalEvolution = new MemoryModel('MedicalEvolution', [], {
    defaults: { signature_hash: null, signed_at: null, validated: false },
    relations: {
      encounter: { model: Encounter, localKey: 'encounter_id', targetKey: 'id' },
      doctor: { model: Doctor, localKey: 'doctor_id', targetKey: 'id' },
    },
  });

  const DeathRecord = new MemoryModel('DeathRecord', [], {
    relations: {
      encounter: { model: Encounter, localKey: 'encounter_id', targetKey: 'id' },
      basicCausePathology: {
        model: ClinicalPathology,
        localKey: 'basic_cause_pathology_id',
        targetKey: 'id',
      },
      immediateCausePathology: {
        model: ClinicalPathology,
        localKey: 'immediate_cause_pathology_id',
        targetKey: 'id',
      },
      certifiedBy: { model: Doctor, localKey: 'certified_by', targetKey: 'id' },
    },
  });

  return {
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
  };
}

module.exports = { MemoryModel, createInMemoryModels };
