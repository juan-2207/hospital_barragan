'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Encounter',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      medical_record_id: { type: DataTypes.INTEGER, allowNull: false },
      attending_doctor_id: { type: DataTypes.INTEGER, allowNull: false },
      registered_by: { type: DataTypes.INTEGER, allowNull: false },
      previous_encounter_id: { type: DataTypes.INTEGER, allowNull: true },
      admission_origin: {
        type: DataTypes.ENUM('emergency', 'consultation'),
        allowNull: false,
      },
      care_type: {
        type: DataTypes.ENUM('hospitalization', 'outpatient_consultation'),
        allowNull: false,
      },
      triage_level: { type: DataTypes.SMALLINT, allowNull: true },
      status: {
        type: DataTypes.ENUM('open', 'closed', 'audited'),
        allowNull: false,
        defaultValue: 'open',
      },
      admission_date: { type: DataTypes.DATE, allowNull: false },
      discharge_date: { type: DataTypes.DATE, allowNull: true },
      admission_reason: { type: DataTypes.TEXT, allowNull: false },
      discharge_status: {
        type: DataTypes.ENUM(
          'medical_discharge',
          'deceased',
          'transfer',
          'requested_discharge',
        ),
        allowNull: true,
      },
      discharged_by: { type: DataTypes.INTEGER, allowNull: true },
      transfer_destination: { type: DataTypes.STRING(150), allowNull: true },
      general_observations: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      tableName: 'encounters',
      indexes: [
        { fields: ['medical_record_id'] },
        { fields: ['admission_date'] },
        { fields: ['status', 'care_type'] },
      ],
    },
  );
