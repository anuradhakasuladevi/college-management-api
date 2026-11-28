const Subject = require('../models/Subject');
const Department = require('../models/Department');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { paginateQuery } = require('../utils/pagination');
const { ROLES } = require('../utils/constants');

const SUBJECT_POPULATE = [
  { path: 'department', select: 'name code' },
  { path: 'faculty', select: 'name email employeeId role' },
  { path: 'students', select: 'name email rollNumber year semester' },
];

async function assertDepartmentExists(departmentId) {
  const department = await Department.findById(departmentId);
  if (!department) {
    throw new AppError('Referenced department not found.', 404);
  }
}

async function assertValidFaculty(facultyId) {
  if (!facultyId) return;
  const user = await User.findById(facultyId);
  if (!user) {
    throw new AppError('Faculty user not found.', 404);
  }
  if (user.role !== ROLES.FACULTY) {
    throw new AppError('Assigned user must have the faculty role.', 400);
  }
}

async function assertValidStudents(studentIds) {
  const uniqueIds = [...new Set(studentIds.map(String))];
  const users = await User.find({ _id: { $in: uniqueIds } });
  if (users.length !== uniqueIds.length) {
    throw new AppError('One or more student IDs do not exist.', 404);
  }
  const nonStudents = users.filter((u) => u.role !== ROLES.STUDENT);
  if (nonStudents.length > 0) {
    throw new AppError('All enrolled users must have the student role.', 400);
  }
  return uniqueIds;
}

function normalizeStudentIdsBody(body, query = {}) {
  if (Array.isArray(body.studentIds) && body.studentIds.length > 0) {
    return body.studentIds;
  }
  if (body.studentId) {
    return [body.studentId];
  }
  if (query.studentId) {
    return [query.studentId];
  }
  return [];
}

/**
 * Creates a new subject.
 * POST /api/admin/subjects
 */
const createSubject = asyncHandler(async (req, res) => {
  const { name, code, department, faculty, students, semester, credits } = req.body;

  await assertDepartmentExists(department);
  await assertValidFaculty(faculty);

  let validStudents = [];
  if (Array.isArray(students) && students.length > 0) {
    validStudents = await assertValidStudents(students);
  }

  const created = await Subject.create({
    name,
    code,
    department,
    faculty: faculty || null,
    students: validStudents,
    semester,
    credits,
  });

  const subject = await Subject.findById(created._id).populate(SUBJECT_POPULATE);
  return sendSuccess(res, 201, 'Subject created successfully', { subject });
});

/**
 * Lists all subjects with pagination and optional filters.
 * GET /api/admin/subjects
 */
const getSubjects = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.department) filter.department = req.query.department;
  if (req.query.faculty) filter.faculty = req.query.faculty;
  if (req.query.semester) filter.semester = Number(req.query.semester);
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { code: regex }];
  }

  const { items, meta } = await paginateQuery(Subject, filter, {
    query: req.query,
    populate: SUBJECT_POPULATE,
  });

  return sendSuccess(res, 200, 'Subjects fetched successfully', { subjects: items }, meta);
});

/**
 * Gets a single subject by ID.
 * GET /api/admin/subjects/:id
 */
const getSubjectById = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id).populate(SUBJECT_POPULATE);
  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }
  return sendSuccess(res, 200, 'Subject fetched successfully', { subject });
});

/**
 * Updates a subject by ID.
 * PUT /api/admin/subjects/:id
 */
const updateSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }

  const { name, code, department, faculty, semester, credits } = req.body;

  if (department !== undefined) {
    await assertDepartmentExists(department);
    subject.department = department;
  }
  if (faculty !== undefined) {
    await assertValidFaculty(faculty);
    subject.faculty = faculty || null;
  }
  if (name !== undefined) subject.name = name;
  if (code !== undefined) subject.code = code;
  if (semester !== undefined) subject.semester = semester;
  if (credits !== undefined) subject.credits = credits;

  await subject.save();
  await subject.populate(SUBJECT_POPULATE);

  return sendSuccess(res, 200, 'Subject updated successfully', { subject });
});

/**
 * Deletes a subject and its associated attendance records.
 * DELETE /api/admin/subjects/:id
 */
const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }

  await Promise.all([
    Attendance.deleteMany({ subject: subject._id }),
    subject.deleteOne(),
  ]);

  return sendSuccess(res, 200, 'Subject deleted successfully');
});

/**
 * Assigns or unassigns a faculty member to a subject.
 * PATCH /api/admin/subjects/:id/assign-faculty
 */
const assignFaculty = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }

  const { facultyId } = req.body;
  await assertValidFaculty(facultyId);

  subject.faculty = facultyId || null;
  await subject.save();
  await subject.populate(SUBJECT_POPULATE);

  return sendSuccess(res, 200, 'Faculty assignment updated successfully', { subject });
});

/**
 * Enrolls one or more students into a subject.
 * POST /api/admin/subjects/:id/enroll
 */
const enrollStudents = asyncHandler(async (req, res) => {
  const rawIds = normalizeStudentIdsBody(req.body);
  if (rawIds.length === 0) {
    throw new AppError('Provide studentId or a non-empty studentIds array.', 400);
  }

  const validIds = await assertValidStudents(rawIds);

  const subject = await Subject.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { students: { $each: validIds } } },
    { new: true }
  ).populate(SUBJECT_POPULATE);

  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }

  return sendSuccess(res, 200, 'Students enrolled successfully', { subject });
});

/**
 * Unenrolls one or more students from a subject.
 * DELETE /api/admin/subjects/:id/enroll
 */
const unenrollStudents = asyncHandler(async (req, res) => {
  const rawIds = normalizeStudentIdsBody(req.body || {}, req.query);
  if (rawIds.length === 0) {
    throw new AppError('Provide studentId or a non-empty studentIds array.', 400);
  }

  const uniqueIds = [...new Set(rawIds.map(String))];

  const subject = await Subject.findByIdAndUpdate(
    req.params.id,
    { $pull: { students: { $in: uniqueIds } } },
    { new: true }
  ).populate(SUBJECT_POPULATE);

  if (!subject) {
    throw new AppError('Subject not found.', 404);
  }

  return sendSuccess(res, 200, 'Students unenrolled successfully', { subject });
});

module.exports = {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
  assignFaculty,
  enrollStudents,
  unenrollStudents,
};
