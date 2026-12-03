'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'ClinicalPathology',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      code: { type: DataTypes.STRING(10), allowNull: false, unique: true },
      category: { type: DataTypes.STRING(100), allowNull: true },
      pathology_description: { type: DataTypes.TEXT, allowNull: false },
      active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'clinical_pathologies' },
  );
