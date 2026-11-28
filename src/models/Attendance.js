const mongoose = require('mongoose');
const { ATTENDANCE_STATUS_VALUES } = require('../utils/constants');
const { normalizeUtcDate } = require('../utils/date');

const attendanceSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject is required'],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student is required'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      set: normalizeUtcDate,
    },
    status: {
      type: String,
      required: [true, 'Attendance status is required'],
      enum: ATTENDANCE_STATUS_VALUES,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Marked by faculty is required'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

attendanceSchema.index({ subject: 1, student: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
