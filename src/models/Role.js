'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Role',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      description: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'roles' },
  );
