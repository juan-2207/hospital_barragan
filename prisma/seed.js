'use strict';

require('dotenv').config();

const bcrypt = require('bcrypt');
const { getPrisma, closeDb } = require('../src/config/db');

const prisma = getPrisma();

async function main() {
  const bcryptRounds = Number(process.env.BCRYPT_ROUNDS) || 12;
  const passwordHash = await bcrypt.hash('Password123!', bcryptRounds);

  // 1. Roles base
  const adminRole = await prisma.role.upsert({
    where: { name: 'Administrator' },
    update: { description: 'Administrador del sistema' },
    create: {
      name: 'Administrator',
      description: 'Administrador del sistema',
    },
  });

  const physicianRole = await prisma.role.upsert({
    where: { name: 'Physician' },
    update: { description: 'Médico del hospital' },
    create: {
      name: 'Physician',
      description: 'Médico del hospital',
    },
  });

  const statsRole = await prisma.role.upsert({
    where: { name: 'Statistics_Dept' },
    update: { description: 'Departamento de estadísticas' },
    create: {
      name: 'Statistics_Dept',
      description: 'Departamento de estadísticas',
    },
  });

  // 2. Usuarios base
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@hospital.com' },
    update: {
      first_name: 'Ana',
      last_name: 'Torres',
      password_hash: passwordHash,
      role_id: adminRole.id,
      active: true,
    },
    create: {
      national_id: '1000000001',
      first_name: 'Ana',
      middle_name: null,
      last_name: 'Torres',
      second_last_name: null,
      email: 'admin@hospital.com',
      password_hash: passwordHash,
      role_id: adminRole.id,
      active: true,
    },
  });

  const doctorUser = await prisma.user.upsert({
    where: { email: 'doctor@hospital.com' },
    update: {
      first_name: 'Elena',
      last_name: 'Vidal',
      password_hash: passwordHash,
      role_id: physicianRole.id,
      active: true,
    },
    create: {
      national_id: '1000000002',
      first_name: 'Elena',
      middle_name: null,
      last_name: 'Vidal',
      second_last_name: null,
      email: 'doctor@hospital.com',
      password_hash: passwordHash,
      role_id: physicianRole.id,
      active: true,
    },
  });

  // 3. Perfil médico para doctor@hospital.com
  const doctor = await prisma.doctor.upsert({
    where: { user_id: doctorUser.id },
    update: {
      specialty: 'Medicina Interna',
      license_number: 'LIC-1001',
      active: true,
    },
    create: {
      user_id: doctorUser.id,
      specialty: 'Medicina Interna',
      license_number: 'LIC-1001',
      active: true,
    },
  });

  // 4. Área hospitalaria y cama
  const area = await prisma.hospitalArea.upsert({
    where: { name: 'Urgencias' },
    update: {
      area_type: 'emergency',
      active: true,
    },
    create: {
      name: 'Urgencias',
      area_type: 'emergency',
      active: true,
    },
  });

  const bed = await prisma.bed.upsert({
    where: { bed_number: 'U-01' },
    update: {
      area_id: area.id,
      status: 'available',
      observation: 'Cama de urgencias lista para asignación',
    },
    create: {
      bed_number: 'U-01',
      area_id: area.id,
      status: 'available',
      observation: 'Cama de urgencias lista para asignación',
    },
  });

  // 5. Patología clínica (CIE-10)
  const pathology = await prisma.clinicalPathology.upsert({
    where: { code: 'K29' },
    update: {
      category: 'Enfermedades digestivas',
      pathology_description: 'Gastritis y duodenitis',
      active: true,
    },
    create: {
      code: 'K29',
      category: 'Enfermedades digestivas',
      pathology_description: 'Gastritis y duodenitis',
      active: true,
    },
  });

  // 6. Paciente e historia médica
  const patient = await prisma.patient.upsert({
    where: { national_id: '2000000001' },
    update: {
      first_name: 'Carlos',
      last_name: 'Rojas',
      birth_date: new Date('1985-04-12T00:00:00.000Z'),
      gender: 'male',
      phone: '555-0101',
      address: 'Calle 1 # 10-20',
      residence_municipality: 'Bogotá',
    },
    create: {
      national_id: '2000000001',
      is_temporary_id: false,
      first_name: 'Carlos',
      middle_name: null,
      last_name: 'Rojas',
      second_last_name: null,
      birth_date: new Date('1985-04-12T00:00:00.000Z'),
      gender: 'male',
      phone: '555-0101',
      address: 'Calle 1 # 10-20',
      residence_municipality: 'Bogotá',
    },
  });

  const medicalRecord = await prisma.medicalRecord.upsert({
    where: { patient_id: patient.id },
    update: {
      blood_type: 'O+',
      allergies: 'Penicilina',
      medical_history: 'Hipertensión arterial controlada',
    },
    create: {
      patient_id: patient.id,
      blood_type: 'O+',
      allergies: 'Penicilina',
      medical_history: 'Hipertensión arterial controlada',
    },
  });

  console.log('Seed completado correctamente:', {
    roles: [adminRole.name, physicianRole.name, statsRole.name],
    users: [adminUser.email, doctorUser.email],
    doctor: { id: doctor.id, license_number: doctor.license_number },
    area: { id: area.id, name: area.name },
    bed: { id: bed.id, bed_number: bed.bed_number },
    pathology: { id: pathology.id, code: pathology.code },
    patient: { id: patient.id, national_id: patient.national_id },
    medicalRecord: { id: medicalRecord.id, patient_id: medicalRecord.patient_id },
  });
}

main()
  .catch((error) => {
    console.error('Error ejecutando seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
