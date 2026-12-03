'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Patient',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      national_id: { type: DataTypes.STRING(20), allowNull: false, unique: true },
      is_temporary_id: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      first_name: { type: DataTypes.STRING(50), allowNull: false },
      middle_name: { type: DataTypes.STRING(50), allowNull: true },
      last_name: { type: DataTypes.STRING(50), allowNull: false },
      second_last_name: { type: DataTypes.STRING(50), allowNull: true },
      birth_date: { type: DataTypes.DATEONLY, allowNull: true },
      gender: {
        type: DataTypes.ENUM('female', 'male', 'other'),
        allowNull: false,
      },
      phone: { type: DataTypes.STRING(20), allowNull: true },
      address: { type: DataTypes.STRING(255), allowNull: true },
      residence_municipality: { type: DataTypes.STRING(100), allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    { tableName: 'patients' },
  );
