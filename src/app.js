'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const { getPrisma } = require('./config/db');
const { createCache } = require('./config/cache');
const { swaggerSpec } = require('./config/swagger');
const { createMailer } = require('./config/mailer');
const { errorHandler } = require('./middlewares/errorHandler');
const { notFoundHandler } = require('./middlewares/notFound');

const { createAuthService } = require('./modules/auth/auth.service');
const { createAuthRouter } = require('./modules/auth/auth.routes');
const { createProfileService } = require('./modules/profile/profile.service');
const { createProfileRouter } = require('./modules/profile/profile.routes');
const { createPatientService } = require('./modules/patients/patients.service');
const { createPatientRouter } = require('./modules/patients/patients.routes');
const { createClinicalService } = require('./modules/clinical/clinical.service');
const { createClinicalRouter } = require('./modules/clinical/clinical.routes');
const { createFacilitiesService } = require('./modules/facilities/facilities.service');
const { createFacilitiesRouter } = require('./modules/facilities/facilities.routes');
const { createStaffService } = require('./modules/staff/staff.service');
const { createStaffRouter } = require('./modules/staff/staff.routes');

/**
 * Fábrica de la aplicación. Prisma, el mailer y el caché son inyectables para pruebas.
 */
function createApp({ prisma: prismaClient, mailer, cache: cacheClient } = {}) {
  const app = express();
  const prisma = prismaClient || getPrisma();
  const mail = mailer || createMailer();
  const cache = cacheClient || createCache();

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));

  const authService = createAuthService({ prisma, mailer: mail, cache });
  const profileService = createProfileService({ prisma, cache });
  const patientService = createPatientService({ prisma, cache });
  const clinicalService = createClinicalService({ prisma, cache });
  const facilitiesService = createFacilitiesService({ prisma, cache });
  const staffService = createStaffService({ prisma, cache });

  app.get('/api/v1/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        environment: env.nodeEnv,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.get('/api-docs.json', (_req, res) => {
    res.status(200).json(swaggerSpec);
  });
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.use('/api/v1/auth', createAuthRouter({ authService }));
  app.use('/api/v1', createProfileRouter({ profileService }));
  app.use('/api/v1', createPatientRouter({ patientService }));
  app.use('/api/v1', createClinicalRouter({ clinicalService }));
  app.use('/api/v1', createFacilitiesRouter({ facilitiesService }));
  app.use('/api/v1', createStaffRouter({ staffService }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
