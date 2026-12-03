'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'DeathRecord',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      encounter_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      death_datetime: { type: DataTypes.DATE, allowNull: false },
      basic_cause_pathology_id: { type: DataTypes.INTEGER, allowNull: false },
      immediate_cause_pathology_id: { type: DataTypes.INTEGER, allowNull: true },
      certificate_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
      certified_by: { type: DataTypes.INTEGER, allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    { tableName: 'death_records' },
  );
