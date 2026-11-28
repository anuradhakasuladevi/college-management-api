const express = require('express');
const { body, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { validate, validateObjectIdParam } = require('../middleware/validate');
const { ROLES, ROLE_VALUES, ATTENDANCE_STATUS_VALUES } = require('../utils/constants');

const {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  updateUserRole,
  deleteUser,
} = require('../controllers/adminUserController');
const {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/adminDepartmentController');
const {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
  assignFaculty,
  enrollStudents,
  unenrollStudents,
} = require('../controllers/adminSubjectController');
const { getAllAttendance } = require('../controllers/adminAttendanceController');

const router = express.Router();

router.use(authenticate, authorize(ROLES.ADMIN));

// Users
router.post(
  '/users',
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password')
      .isString()
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('role')
      .isIn(ROLE_VALUES)
      .withMessage(`Role must be one of: ${ROLE_VALUES.join(', ')}`),
    body('department')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('Department must be a valid ID'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    body('rollNumber').optional().trim().notEmpty().withMessage('rollNumber cannot be empty'),
    body('year').optional().isInt({ min: 1, max: 6 }).withMessage('year must be between 1 and 6'),
    body('semester')
      .optional()
      .isInt({ min: 1, max: 12 })
      .withMessage('semester must be between 1 and 12'),
    body('employeeId').optional().trim().notEmpty().withMessage('employeeId cannot be empty'),
    validate,
  ],
  createUser
);

router.get(
  '/users',
  [
    query('role').optional().isIn(ROLE_VALUES).withMessage('Invalid role filter'),
    query('department').optional().isMongoId().withMessage('Invalid department filter'),
    validate,
  ],
  getUsers
);

router.get('/users/:id', [validateObjectIdParam('id'), validate], getUserById);

router.put(
  '/users/:id',
  [
    validateObjectIdParam('id'),
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty').isLength({ max: 120 }),
    body('email').optional().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password')
      .optional()
      .isString()
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('department')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('Department must be a valid ID'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
    body('rollNumber').optional().trim().notEmpty().withMessage('rollNumber cannot be empty'),
    body('year').optional().isInt({ min: 1, max: 6 }).withMessage('year must be between 1 and 6'),
    body('semester')
      .optional()
      .isInt({ min: 1, max: 12 })
      .withMessage('semester must be between 1 and 12'),
    body('employeeId').optional().trim().notEmpty().withMessage('employeeId cannot be empty'),
    validate,
  ],
  updateUser
);

router.patch(
  '/users/:id/role',
  [
    validateObjectIdParam('id'),
    body('role')
      .isIn(ROLE_VALUES)
      .withMessage(`Role must be one of: ${ROLE_VALUES.join(', ')}`),
    validate,
  ],
  updateUserRole
);

router.delete('/users/:id', [validateObjectIdParam('id'), validate], deleteUser);

// Departments
router.post(
  '/departments',
  [
    body('name').trim().notEmpty().withMessage('Department name is required').isLength({ max: 120 }),
    body('code').trim().notEmpty().withMessage('Department code is required').isLength({ max: 20 }),
    body('description').optional().trim().isLength({ max: 500 }),
    validate,
  ],
  createDepartment
);

router.get('/departments', getDepartments);
router.get('/departments/:id', [validateObjectIdParam('id'), validate], getDepartmentById);

router.put(
  '/departments/:id',
  [
    validateObjectIdParam('id'),
    body('name').optional().trim().notEmpty().withMessage('Department name cannot be empty').isLength({ max: 120 }),
    body('code').optional().trim().notEmpty().withMessage('Department code cannot be empty').isLength({ max: 20 }),
    body('description').optional().trim().isLength({ max: 500 }),
    validate,
  ],
  updateDepartment
);

router.delete('/departments/:id', [validateObjectIdParam('id'), validate], deleteDepartment);

// Subjects
router.post(
  '/subjects',
  [
    body('name').trim().notEmpty().withMessage('Subject name is required').isLength({ max: 150 }),
    body('code').trim().notEmpty().withMessage('Subject code is required').isLength({ max: 30 }),
    body('department').isMongoId().withMessage('Valid department ID is required'),
    body('faculty')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('Faculty must be a valid user ID'),
    body('students').optional().isArray().withMessage('students must be an array'),
    body('students.*').optional().isMongoId().withMessage('Each student ID must be valid'),
    body('semester')
      .isInt({ min: 1, max: 12 })
      .withMessage('Semester must be an integer between 1 and 12'),
    body('credits')
      .isInt({ min: 1, max: 10 })
      .withMessage('Credits must be an integer between 1 and 10'),
    validate,
  ],
  createSubject
);

router.get(
  '/subjects',
  [
    query('department').optional().isMongoId().withMessage('Invalid department filter'),
    query('faculty').optional().isMongoId().withMessage('Invalid faculty filter'),
    validate,
  ],
  getSubjects
);

router.get('/subjects/:id', [validateObjectIdParam('id'), validate], getSubjectById);

router.put(
  '/subjects/:id',
  [
    validateObjectIdParam('id'),
    body('name').optional().trim().notEmpty().withMessage('Subject name cannot be empty').isLength({ max: 150 }),
    body('code').optional().trim().notEmpty().withMessage('Subject code cannot be empty').isLength({ max: 30 }),
    body('department').optional().isMongoId().withMessage('Valid department ID is required'),
    body('faculty')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('Faculty must be a valid user ID'),
    body('semester')
      .optional()
      .isInt({ min: 1, max: 12 })
      .withMessage('Semester must be an integer between 1 and 12'),
    body('credits')
      .optional()
      .isInt({ min: 1, max: 10 })
      .withMessage('Credits must be an integer between 1 and 10'),
    validate,
  ],
  updateSubject
);

router.delete('/subjects/:id', [validateObjectIdParam('id'), validate], deleteSubject);

router.patch(
  '/subjects/:id/assign-faculty',
  [
    validateObjectIdParam('id'),
    body('facultyId')
      .optional({ values: 'null' })
      .isMongoId()
      .withMessage('facultyId must be a valid user ID'),
    validate,
  ],
  assignFaculty
);

router.post(
  '/subjects/:id/enroll',
  [
    validateObjectIdParam('id'),
    body('studentId').optional().isMongoId().withMessage('studentId must be a valid user ID'),
    body('studentIds').optional().isArray({ min: 1 }).withMessage('studentIds must be a non-empty array'),
    body('studentIds.*').optional().isMongoId().withMessage('Each studentId must be a valid user ID'),
    validate,
  ],
  enrollStudents
);

router.delete(
  '/subjects/:id/enroll',
  [
    validateObjectIdParam('id'),
    body('studentId').optional().isMongoId().withMessage('studentId must be a valid user ID'),
    body('studentIds').optional().isArray({ min: 1 }).withMessage('studentIds must be a non-empty array'),
    body('studentIds.*').optional().isMongoId().withMessage('Each studentId must be a valid user ID'),
    query('studentId').optional().isMongoId().withMessage('studentId query must be a valid user ID'),
    validate,
  ],
  unenrollStudents
);

// Attendance overview (Admin)
router.get(
  '/attendance',
  [
    query('subjectId').optional().isMongoId().withMessage('Invalid subjectId'),
    query('studentId').optional().isMongoId().withMessage('Invalid studentId'),
    query('status')
      .optional()
      .isIn(ATTENDANCE_STATUS_VALUES)
      .withMessage(`status must be one of: ${ATTENDANCE_STATUS_VALUES.join(', ')}`),
    validate,
  ],
  getAllAttendance
);

module.exports = router;
