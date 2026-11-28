const Attendance = require('../models/Attendance');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { paginateQuery } = require('../utils/pagination');
const { normalizeUtcDate } = require('../utils/date');
const AppError = require('../utils/AppError');

/**
 * Lists all attendance records across the institution (Admin only).
 * GET /api/admin/attendance
 */
const getAllAttendance = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.subjectId) filter.subject = req.query.subjectId;
  if (req.query.studentId) filter.student = req.query.studentId;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.date) {
    try {
      filter.date = normalizeUtcDate(req.query.date);
    } catch {
      throw new AppError('Invalid date query parameter.', 400);
    }
  }

  const { items, meta } = await paginateQuery(Attendance, filter, {
    query: req.query,
    sort: { date: -1, createdAt: -1 },
    populate: [
      { path: 'subject', select: 'name code semester' },
      { path: 'student', select: 'name email rollNumber' },
      { path: 'markedBy', select: 'name email employeeId' },
    ],
  });

  return sendSuccess(res, 200, 'Attendance records fetched successfully', { attendance: items }, meta);
});

module.exports = {
  getAllAttendance,
};
