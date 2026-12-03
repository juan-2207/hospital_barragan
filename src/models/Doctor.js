'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Doctor',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      specialty: { type: DataTypes.STRING(100), allowNull: false },
      license_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
      active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'doctors' },
  );
