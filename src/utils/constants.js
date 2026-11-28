const ROLES = Object.freeze({
  ADMIN: 'admin',
  FACULTY: 'faculty',
  STUDENT: 'student',
});

const ROLE_VALUES = Object.freeze(Object.values(ROLES));

const ATTENDANCE_STATUS = Object.freeze({
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
});

const ATTENDANCE_STATUS_VALUES = Object.freeze(Object.values(ATTENDANCE_STATUS));

const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.ADMIN]: [
    'users:create',
    'users:read',
    'users:update',
    'users:delete',
    'users:change_role',
    'departments:manage',
    'subjects:manage',
    'subjects:assign_faculty',
    'subjects:enroll',
    'subjects:read_all',
    'attendance:read_all',
  ],
  [ROLES.FACULTY]: [
    'subjects:read_assigned',
    'subjects:read_students',
    'attendance:mark',
    'attendance:update_own',
    'attendance:read_own_subjects',
  ],
  [ROLES.STUDENT]: [
    'profile:read_own',
    'subjects:read_enrolled',
    'attendance:read_own',
  ],
});

module.exports = {
  ROLES,
  ROLE_VALUES,
  ATTENDANCE_STATUS,
  ATTENDANCE_STATUS_VALUES,
  ROLE_PERMISSIONS,
};
