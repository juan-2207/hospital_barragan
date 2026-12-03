'use strict';

const request = require('supertest');
const { createTestContext, expectSchema } = require('../setup');
const schemas = require('../../src/schemas/responseSchemas');

describe('Recursos hospitalarios', () => {
  let app;
  let token;

  beforeEach(async () => {
    ({ app, token } = await createTestContext());
  });

  const authorized = (req) => req.set('Authorization', `Bearer ${token}`);

  test('GET /api/health responde con el estado del servicio', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expectSchema(schemas.healthResponseSchema, response.body);
    expect(response.body.data.status).toBe('ok');
  });

  test('GET /api/patients lista pacientes con metadatos de paginación', async () => {
    const response = await authorized(request(app).get('/api/patients?limit=10&offset=0'));

    expect(response.status).toBe(200);
    const parsed = expectSchema(schemas.patientListSchema, response.body);
    expect(parsed.data.length).toBe(2);
    expect(parsed.data[0].gender).toBe('female');
    expect(parsed.meta).toEqual({ limit: 10, offset: 0, count: 2 });
  });

  test('POST /api/patients crea un paciente y GET /api/patients/:id lo recupera', async () => {
    const createResponse = await authorized(request(app).post('/api/patients')).send({
      national_id: '2000000099',
      first_name: 'Laura',
      last_name: 'Méndez',
      birth_date: '1998-03-15',
      gender: 'female',
      phone: '555-0110',
      residence_municipality: 'Medellín',
    });

    expect(createResponse.status).toBe(201);
    const created = expectSchema(schemas.patientResponseSchema, createResponse.body);
    expect(created.data.national_id).toBe('2000000099');

    const getResponse = await authorized(request(app).get(`/api/patients/${created.data.id}`));
    expect(getResponse.status).toBe(200);
    const fetched = expectSchema(schemas.patientResponseSchema, getResponse.body);
    expect(fetched.data.id).toBe(created.data.id);
  });

  test('POST /api/patients rechaza un género fuera del enum', async () => {
    const response = await authorized(request(app).post('/api/patients')).send({
      national_id: '2000000098',
      first_name: 'Laura',
      last_name: 'Méndez',
      gender: 'F',
    });

    expect(response.status).toBe(400);
    expectSchema(schemas.apiErrorSchema, response.body);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });

  test('GET /api/medical-records lista la historia médica con su paciente', async () => {
    const response = await authorized(request(app).get('/api/medical-records'));

    expect(response.status).toBe(200);
    const parsed = expectSchema(schemas.medicalRecordListSchema, response.body);
    expect(parsed.data).toHaveLength(1);
    expect(parsed.data[0].patient).toBe('Carlos Rojas');
    expect(parsed.data[0].blood_type).toBe('O+');
  });

  test('POST /api/clinical-pathologies crea una patología con código único', async () => {
    const response = await authorized(request(app).post('/api/clinical-pathologies')).send({
      code: 'E11',
      category: 'Endocrinas',
      pathology_description: 'Diabetes mellitus tipo 2',
    });

    expect(response.status).toBe(201);
    const parsed = expectSchema(schemas.pathologyResponseSchema, response.body);
    expect(parsed.data).toMatchObject({ code: 'E11', active: true });
  });

  test('POST /api/encounters crea una atención y GET /api/encounters/:id la recupera', async () => {
    const createResponse = await authorized(request(app).post('/api/encounters')).send({
      medical_record_id: 1,
      attending_doctor_id: 1,
      registered_by: 1,
      admission_origin: 'consultation',
      care_type: 'outpatient_consultation',
      triage_level: 4,
      admission_date: '2026-02-01T09:00:00.000Z',
      admission_reason: 'Control de hipertensión',
    });

    expect(createResponse.status).toBe(201);
    const created = expectSchema(schemas.encounterResponseSchema, createResponse.body);
    expect(created.data.status).toBe('open');
    expect(created.data.care_type).toBe('outpatient_consultation');

    const getResponse = await authorized(
      request(app).get(`/api/encounters/${created.data.id}`),
    );
    expect(getResponse.status).toBe(200);
    const fetched = expectSchema(schemas.encounterResponseSchema, getResponse.body);
    expect(fetched.data.id).toBe(created.data.id);
  });

  test('GET /api/encounters filtra por estado y care_type', async () => {
    const response = await authorized(
      request(app).get('/api/encounters?status=open&care_type=hospitalization'),
    );

    expect(response.status).toBe(200);
    const parsed = expectSchema(schemas.encounterListSchema, response.body);
    expect(parsed.data).toHaveLength(1);
    expect(parsed.data[0].admission_origin).toBe('emergency');
  });

  test('PATCH /api/encounters/:id cierra la atención y POST audit la audita', async () => {
    const closeResponse = await authorized(request(app).patch('/api/encounters/1')).send({
      discharge_date: '2026-01-15T12:00:00.000Z',
      discharge_status: 'medical_discharge',
      discharged_by: 1,
      general_observations: 'Paciente estable',
    });

    expect(closeResponse.status).toBe(200);
    const closed = expectSchema(schemas.encounterResponseSchema, closeResponse.body);
    expect(closed.data.status).toBe('closed');
    expect(closed.data.discharge_status).toBe('medical_discharge');

    const auditResponse = await authorized(request(app).post('/api/encounters/1/audit'));
    expect(auditResponse.status).toBe(200);
    const audited = expectSchema(schemas.encounterResponseSchema, auditResponse.body);
    expect(audited.data.status).toBe('audited');
  });

  test('POST /api/encounters/:id/diagnoses registra y lista diagnósticos', async () => {
    const createResponse = await authorized(
      request(app).post('/api/encounters/1/diagnoses'),
    ).send({
      pathology_id: 1,
      diagnosis_type: 'principal',
      diagnosed_by: 1,
    });

    expect(createResponse.status).toBe(201);
    const created = expectSchema(schemas.diagnosisResponseSchema, createResponse.body);
    expect(created.data.encounter_id).toBe(1);

    const listResponse = await authorized(
      request(app).get('/api/encounters/1/diagnoses'),
    );
    expect(listResponse.status).toBe(200);
    const parsed = expectSchema(schemas.diagnosisListSchema, listResponse.body);
    expect(parsed.data).toHaveLength(1);
  });

  test('POST /api/encounters/:id/evolutions registra una evolución médica', async () => {
    const response = await authorized(request(app).post('/api/encounters/1/evolutions')).send({
      doctor_id: 1,
      evolution_date: '2026-01-11T10:00:00.000Z',
      symptoms_notes: 'Dolor abdominal en descenso',
      validated: false,
    });

    expect(response.status).toBe(201);
    const parsed = expectSchema(schemas.evolutionResponseSchema, response.body);
    expect(parsed.data).toMatchObject({ encounter_id: 1, doctor_id: 1, validated: false });
  });

  test('POST /api/encounters/:id/death-record crea el registro y cierra la atención', async () => {
    const response = await authorized(
      request(app).post('/api/encounters/1/death-record'),
    ).send({
      death_datetime: '2026-01-20T18:30:00.000Z',
      basic_cause_pathology_id: 2,
      immediate_cause_pathology_id: 1,
      certificate_number: 'CERT-2026-0001',
      certified_by: 1,
    });

    expect(response.status).toBe(201);
    const parsed = expectSchema(schemas.deathRecordResponseSchema, response.body);
    expect(parsed.data.certificate_number).toBe('CERT-2026-0001');

    const encounter = await authorized(request(app).get('/api/encounters/1'));
    expect(encounter.body.data.status).toBe('closed');
    expect(encounter.body.data.discharge_status).toBe('deceased');
  });

  test('GET /api/hospital-areas y POST /api/hospital-areas gestionan áreas', async () => {
    const listResponse = await authorized(request(app).get('/api/hospital-areas'));
    expect(listResponse.status).toBe(200);
    const parsed = expectSchema(schemas.areaListSchema, listResponse.body);
    expect(parsed.data.length).toBeGreaterThan(0);

    const createResponse = await authorized(request(app).post('/api/hospital-areas')).send({
      name: 'Pediatría',
      area_type: 'ward',
    });
    expect(createResponse.status).toBe(201);
    const created = expectSchema(schemas.areaResponseSchema, createResponse.body);
    expect(created.data).toMatchObject({ name: 'Pediatría', active: true });
  });

  test('GET /api/beds, POST /api/beds y PATCH /api/beds/:id gestionan camas', async () => {
    const listResponse = await authorized(request(app).get('/api/beds?area_id=1'));
    expect(listResponse.status).toBe(200);
    const parsed = expectSchema(schemas.bedListSchema, listResponse.body);
    expect(parsed.data[0].bed_number).toBe('U-01');

    const createResponse = await authorized(request(app).post('/api/beds')).send({
      bed_number: 'U-02',
      area_id: 1,
    });
    expect(createResponse.status).toBe(201);
    const created = expectSchema(schemas.bedResponseSchema, createResponse.body);
    expect(created.data.status).toBe('available');

    const updateResponse = await authorized(
      request(app).patch(`/api/beds/${created.data.id}`),
    ).send({ status: 'maintenance', observation: 'Revisión técnica' });
    expect(updateResponse.status).toBe(200);
    const updated = expectSchema(schemas.bedResponseSchema, updateResponse.body);
    expect(updated.data.status).toBe('maintenance');
  });

  test('POST /api/bed-assignments asigna y libera una cama', async () => {
    const assignResponse = await authorized(request(app).post('/api/bed-assignments')).send({
      encounter_id: 1,
      bed_id: 1,
    });

    expect(assignResponse.status).toBe(201);
    const assigned = expectSchema(schemas.bedAssignmentResponseSchema, assignResponse.body);
    expect(assigned.data.released_at).toBeNull();

    const duplicate = await authorized(request(app).post('/api/bed-assignments')).send({
      encounter_id: 1,
      bed_id: 1,
    });
    expect(duplicate.status).toBe(409);

    const releaseResponse = await authorized(
      request(app).patch(`/api/bed-assignments/${assigned.data.id}/release`),
    ).send({});
    expect(releaseResponse.status).toBe(200);
    const released = expectSchema(schemas.bedAssignmentResponseSchema, releaseResponse.body);
    expect(released.data.released_at).not.toBeNull();
  });

  test('GET /api/roles, POST /api/roles, GET /api/staff/users y GET /api/doctors', async () => {
    const rolesResponse = await authorized(request(app).get('/api/roles'));
    expect(rolesResponse.status).toBe(200);
    const roles = expectSchema(schemas.roleListSchema, rolesResponse.body);
    expect(roles.data.map((role) => role.name)).toContain('Physician');

    const createRoleResponse = await authorized(request(app).post('/api/roles')).send({
      name: 'Auditor',
      description: 'Auditoría clínica',
    });
    expect(createRoleResponse.status).toBe(201);
    expectSchema(schemas.roleResponseSchema, createRoleResponse.body);

    const usersResponse = await authorized(request(app).get('/api/staff/users'));
    expect(usersResponse.status).toBe(200);
    const users = expectSchema(schemas.staffUserListSchema, usersResponse.body);
    expect(users.data[0].password_hash).toBeUndefined();

    const doctorsResponse = await authorized(request(app).get('/api/doctors'));
    expect(doctorsResponse.status).toBe(200);
    const doctors = expectSchema(schemas.doctorListSchema, doctorsResponse.body);
    expect(doctors.data[0].license_number).toBe('LIC-1001');
  });

  test('POST /api/staff/users y POST /api/doctors crean personal y médico', async () => {
    const userResponse = await authorized(request(app).post('/api/staff/users')).send({
      national_id: '1000000100',
      first_name: 'Marta',
      last_name: 'Salas',
      email: 'marta@hospital.com',
      password: 'Password123!',
      role_id: 2,
    });
    expect(userResponse.status).toBe(201);
    const user = expectSchema(schemas.staffUserResponseSchema, userResponse.body);
    expect(user.data.role_id).toBe(2);

    const doctorResponse = await authorized(request(app).post('/api/doctors')).send({
      user_id: user.data.id,
      specialty: 'Cardiología',
      license_number: 'LIC-2002',
    });
    expect(doctorResponse.status).toBe(201);
    const doctor = expectSchema(schemas.doctorResponseSchema, doctorResponse.body);
    expect(doctor.data).toMatchObject({ user_id: user.data.id, active: true });
  });

  test('GET /api-docs.json expone perfil y los nuevos recursos clínicos', async () => {
    const response = await request(app).get('/api-docs.json');

    expect(response.status).toBe(200);
    expect(response.body.paths['/api/profile']).toBeDefined();
    expect(response.body.paths['/api/profile_update']).toBeDefined();
    expect(response.body.paths['/api/encounters']).toBeDefined();
    expect(response.body.paths['/api/encounters/{id}/death-record']).toBeDefined();
    expect(response.body.paths['/api/bed-assignments']).toBeDefined();
    expect(response.body.components.schemas.Profile).toBeDefined();
    expect(response.body.components.schemas.Encounter).toBeDefined();
    expect(response.body.components.securitySchemes.bearerAuth).toBeDefined();
  });

  test('GET /api-docs sirve la interfaz de Swagger UI', async () => {
    const response = await request(app).get('/api-docs/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Swagger UI');
  });
});
