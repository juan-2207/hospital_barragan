'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'EncounterDiagnosis',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      encounter_id: { type: DataTypes.INTEGER, allowNull: false },
      pathology_id: { type: DataTypes.INTEGER, allowNull: false },
      diagnosis_type: {
        type: DataTypes.ENUM('admission', 'principal', 'secondary', 'discharge'),
        allowNull: false,
      },
      diagnosed_by: { type: DataTypes.INTEGER, allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      tableName: 'encounter_diagnoses',
      indexes: [
        {
          unique: true,
          fields: ['encounter_id', 'pathology_id', 'diagnosis_type'],
        },
      ],
    },
  );
