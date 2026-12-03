'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'HospitalArea',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
      area_type: { type: DataTypes.STRING(30), allowNull: false },
      active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'hospital_areas' },
  );
