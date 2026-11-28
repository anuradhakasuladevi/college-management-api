const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { paginateQuery } = require('../utils/pagination');
const { normalizeUtcDate } = require('../utils/date');

/**
 * Returns the logged-in student's own profile.
 * GET /api/student/profile
 */
const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Student profile fetched successfully', {
    profile: req.user,
  });
});

/**
 * Lists subjects the logged-in student is enrolled in.
 * GET /api/student/subjects
 */
const getEnrolledSubjects = asyncHandler(async (req, res) => {
  const filter = { students: req.user._id };

  const { items, meta } = await paginateQuery(Subject, filter, {
    query: req.query,
    select: '-students',
    populate: [
      { path: 'department', select: 'name code' },
      { path: 'faculty', select: 'name email employeeId' },
    ],
  });

  return sendSuccess(res, 200, 'Enrolled subjects fetched successfully', { subjects: items }, meta);
});

/**
 * Lists the logged-in student's own attendance records (optional ?subjectId=).
 * GET /api/student/attendance
 */
const getOwnAttendance = asyncHandler(async (req, res) => {
  const filter = { student: req.user._id };

  if (req.query.subjectId) {
    filter.subject = req.query.subjectId;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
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
      { path: 'subject', select: 'name code semester credits' },
      { path: 'markedBy', select: 'name email' },
    ],
  });

  return sendSuccess(res, 200, 'Attendance records fetched successfully', { attendance: items }, meta);
});

module.exports = {
  getProfile,
  getEnrolledSubjects,
  getOwnAttendance,
};
