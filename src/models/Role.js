const mongoose = require('mongoose');
const { ROLE_VALUES } = require('../utils/constants');

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Role name is required'],
      unique: true,
      enum: ROLE_VALUES,
      trim: true,
      lowercase: true,
    },
    permissions: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model('Role', roleSchema);
