'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Bed',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      bed_number: { type: DataTypes.STRING(20), allowNull: false, unique: true },
      area_id: { type: DataTypes.INTEGER, allowNull: false },
      status: {
        type: DataTypes.ENUM('available', 'occupied', 'maintenance', 'disinfection'),
        allowNull: false,
        defaultValue: 'available',
      },
      observation: { type: DataTypes.STRING(255), allowNull: true },
    },
    { tableName: 'beds' },
  );
