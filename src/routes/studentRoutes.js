const express = require('express');
const { query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { validate } = require('../middleware/validate');
const { ROLES, ATTENDANCE_STATUS_VALUES } = require('../utils/constants');
const {
  getProfile,
  getEnrolledSubjects,
  getOwnAttendance,
} = require('../controllers/studentController');

const router = express.Router();

router.use(authenticate, authorize(ROLES.STUDENT));

router.get('/profile', getProfile);
router.get('/subjects', getEnrolledSubjects);
router.get(
  '/attendance',
  [
    query('subjectId').optional().isMongoId().withMessage('Invalid subjectId'),
    query('status')
      .optional()
      .isIn(ATTENDANCE_STATUS_VALUES)
      .withMessage(`status must be one of: ${ATTENDANCE_STATUS_VALUES.join(', ')}`),
    validate,
  ],
  getOwnAttendance
);

module.exports = router;
