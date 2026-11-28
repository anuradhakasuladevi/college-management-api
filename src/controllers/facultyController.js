const Subject = require('../models/Subject');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { paginateQuery } = require('../utils/pagination');
const { normalizeUtcDate } = require('../utils/date');

/**
 * Fetches a subject and enforces that the requesting faculty user is assigned to it.
 * @param {string} subjectId
 * @param {import('mongoose').Types.ObjectId} facultyId
 */
async function getOwnedSubjectOrFail(subjectId, facultyId) {
  const subject = await Subject.findById(subjectId);
  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }
  if (!subject.faculty || !subject.faculty.equals(facultyId)) {
    throw new AppError('Access denied. You are not assigned to this subject.', 403);
  }
  return subject;
}

/**
 * Lists subjects assigned to the logged-in faculty member.
 * GET /api/faculty/subjects
 */
const getAssignedSubjects = asyncHandler(async (req, res) => {
  const filter = { faculty: req.user._id };
  const { items, meta } = await paginateQuery(Subject, filter, {
    query: req.query,
    populate: [{ path: 'department', select: 'name code' }],
    select: '-students',
  });

  return sendSuccess(res, 200, 'Assigned subjects fetched successfully', { subjects: items }, meta);
});

/**
 * Lists students enrolled in a subject owned by the logged-in faculty member.
 * GET /api/faculty/subjects/:id/students
 */
const getSubjectStudents = asyncHandler(async (req, res) => {
  const subject = await getOwnedSubjectOrFail(req.params.id, req.user._id);

  const filter = { _id: { $in: subject.students } };
  const { items, meta } = await paginateQuery(User, filter, {
    query: req.query,
    sort: { rollNumber: 1, name: 1 },
    populate: [{ path: 'department', select: 'name code' }],
  });

  return sendSuccess(
    res,
    200,
    'Enrolled students fetched successfully',
    {
      subject: { _id: subject._id, name: subject.name, code: subject.code },
      students: items,
    },
    meta
  );
});

/**
 * Marks bulk attendance for students in an owned subject on a given date.
 * POST /api/faculty/attendance
 */
const markAttendance = asyncHandler(async (req, res) => {
  const { subjectId, date, records } = req.body;

  const subject = await getOwnedSubjectOrFail(subjectId, req.user._id);

  let normalizedDate;
  try {
    normalizedDate = normalizeUtcDate(date);
  } catch {
    throw new AppError('Invalid date format.', 400);
  }

  const enrolledSet = new Set(subject.students.map((id) => id.toString()));
  const seenStudents = new Set();

  for (const record of records) {
    const sid = String(record.studentId);
    if (seenStudents.has(sid)) {
      throw new AppError(`Duplicate studentId in payload: ${sid}`, 400);
    }
    seenStudents.add(sid);

    if (!enrolledSet.has(sid)) {
      throw new AppError(`Student ${sid} is not enrolled in this subject.`, 400);
    }
  }

  const existing = await Attendance.find({
    subject: subject._id,
    date: normalizedDate,
    student: { $in: [...seenStudents] },
  }).select('student');

  if (existing.length > 0) {
    throw new AppError(
      'Attendance already marked for one or more students on this date. Use PUT /api/faculty/attendance/:id to update.',
      409
    );
  }

  const docs = records.map((record) => ({
    subject: subject._id,
    student: record.studentId,
    date: normalizedDate,
    status: record.status,
    markedBy: req.user._id,
  }));

  const created = await Attendance.insertMany(docs);
  const populated = await Attendance.find({ _id: { $in: created.map((d) => d._id) } })
    .populate('student', 'name email rollNumber')
    .populate('subject', 'name code');

  return sendSuccess(res, 201, 'Attendance marked successfully', { attendance: populated });
});

/**
 * Updates an existing attendance record if the faculty owns the subject.
 * PUT /api/faculty/attendance/:id
 */
const updateAttendance = asyncHandler(async (req, res) => {
  const attendance = await Attendance.findById(req.params.id);
  if (!attendance) {
    throw new AppError('Attendance record not found.', 404);
  }

  await getOwnedSubjectOrFail(attendance.subject, req.user._id);

  const { status, date } = req.body;
  if (status !== undefined) attendance.status = status;
  if (date !== undefined) {
    try {
      attendance.date = normalizeUtcDate(date);
    } catch {
      throw new AppError('Invalid date format.', 400);
    }
  }
  attendance.markedBy = req.user._id;

  await attendance.save();
  await attendance.populate([
    { path: 'subject', select: 'name code' },
    { path: 'student', select: 'name email rollNumber' },
    { path: 'markedBy', select: 'name email employeeId' },
  ]);

  return sendSuccess(res, 200, 'Attendance updated successfully', { attendance });
});

/**
 * Lists attendance records for a subject owned by the logged-in faculty member.
 * GET /api/faculty/subjects/:id/attendance
 */
const getSubjectAttendance = asyncHandler(async (req, res) => {
  const subject = await getOwnedSubjectOrFail(req.params.id, req.user._id);

  const filter = { subject: subject._id };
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
      { path: 'student', select: 'name email rollNumber' },
      { path: 'markedBy', select: 'name email employeeId' },
    ],
  });

  return sendSuccess(
    res,
    200,
    'Subject attendance fetched successfully',
    {
      subject: { _id: subject._id, name: subject.name, code: subject.code },
      attendance: items,
    },
    meta
  );
});

module.exports = {
  getAssignedSubjects,
  getSubjectStudents,
  markAttendance,
  updateAttendance,
  getSubjectAttendance,
};
