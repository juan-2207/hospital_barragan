'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'BedAssignment',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      encounter_id: { type: DataTypes.INTEGER, allowNull: false },
      bed_id: { type: DataTypes.INTEGER, allowNull: false },
      assigned_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      released_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'bed_assignments' },
  );
