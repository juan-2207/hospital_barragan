'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'MedicalRecord',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      patient_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      blood_type: { type: DataTypes.STRING(5), allowNull: true },
      allergies: { type: DataTypes.TEXT, allowNull: true },
      medical_history: { type: DataTypes.TEXT, allowNull: true },
      opened_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    { tableName: 'medical_records' },
  );
