const express = require('express');
const { body, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { validate, validateObjectIdParam } = require('../middleware/validate');
const { ROLES, ATTENDANCE_STATUS_VALUES } = require('../utils/constants');
const {
  getAssignedSubjects,
  getSubjectStudents,
  markAttendance,
  updateAttendance,
  getSubjectAttendance,
} = require('../controllers/facultyController');

const router = express.Router();

router.use(authenticate, authorize(ROLES.FACULTY));

router.get('/subjects', getAssignedSubjects);

router.get('/subjects/:id/students', [validateObjectIdParam('id'), validate], getSubjectStudents);

router.post(
  '/attendance',
  [
    body('subjectId').isMongoId().withMessage('Valid subjectId is required'),
    body('date').isISO8601().withMessage('Valid ISO date (YYYY-MM-DD) is required'),
    body('records')
      .isArray({ min: 1 })
      .withMessage('records must be a non-empty array of student attendance entries'),
    body('records.*.studentId').isMongoId().withMessage('Each record must include a valid studentId'),
    body('records.*.status')
      .isIn(ATTENDANCE_STATUS_VALUES)
      .withMessage(`status must be one of: ${ATTENDANCE_STATUS_VALUES.join(', ')}`),
    validate,
  ],
  markAttendance
);

router.put(
  '/attendance/:id',
  [
    validateObjectIdParam('id'),
    body('status')
      .optional()
      .isIn(ATTENDANCE_STATUS_VALUES)
      .withMessage(`status must be one of: ${ATTENDANCE_STATUS_VALUES.join(', ')}`),
    body('date').optional().isISO8601().withMessage('Valid ISO date (YYYY-MM-DD) is required'),
    body().custom((value) => {
      if (value.status === undefined && value.date === undefined) {
        throw new Error('Provide at least status or date to update');
      }
      return true;
    }),
    validate,
  ],
  updateAttendance
);

router.get(
  '/subjects/:id/attendance',
  [
    validateObjectIdParam('id'),
    query('studentId').optional().isMongoId().withMessage('Invalid studentId'),
    query('status')
      .optional()
      .isIn(ATTENDANCE_STATUS_VALUES)
      .withMessage(`status must be one of: ${ATTENDANCE_STATUS_VALUES.join(', ')}`),
    validate,
  ],
  getSubjectAttendance
);

module.exports = router;
