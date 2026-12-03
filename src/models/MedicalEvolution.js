'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'MedicalEvolution',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      encounter_id: { type: DataTypes.INTEGER, allowNull: false },
      doctor_id: { type: DataTypes.INTEGER, allowNull: false },
      evolution_date: { type: DataTypes.DATE, allowNull: false },
      symptoms_notes: { type: DataTypes.TEXT, allowNull: false },
      signature_hash: { type: DataTypes.STRING(255), allowNull: true },
      signed_at: { type: DataTypes.DATE, allowNull: true },
      validated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    { tableName: 'medical_evolutions' },
  );
