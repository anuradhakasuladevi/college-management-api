const User = require('../models/User');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { paginateQuery } = require('../utils/pagination');
const { ROLES } = require('../utils/constants');

async function validateDepartmentIfPresent(departmentId) {
  if (!departmentId) return;
  const department = await Department.findById(departmentId);
  if (!department) {
    throw new AppError('Referenced department does not exist.', 404);
  }
}

/**
 * Creates a new user (Admin only).
 * POST /api/admin/users
 */
const createUser = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    department,
    isActive,
    rollNumber,
    year,
    semester,
    employeeId,
  } = req.body;

  await validateDepartmentIfPresent(department);

  const payload = {
    name,
    email,
    password,
    role,
    department: department || null,
    isActive: isActive !== undefined ? isActive : true,
  };

  if (role === ROLES.STUDENT) {
    if (rollNumber !== undefined) payload.rollNumber = rollNumber;
    if (year !== undefined) payload.year = year;
    if (semester !== undefined) payload.semester = semester;
  } else if (role === ROLES.FACULTY) {
    if (employeeId !== undefined) payload.employeeId = employeeId;
  }

  const created = await User.create(payload);
  const user = await User.findById(created._id).populate('department', 'name code');

  return sendSuccess(res, 201, 'User created successfully', { user });
});

/**
 * Lists users with pagination and optional filters.
 * GET /api/admin/users
 */
const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === 'true';
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const { items, meta } = await paginateQuery(User, filter, {
    query: req.query,
    populate: { path: 'department', select: 'name code' },
  });

  return sendSuccess(res, 200, 'Users fetched successfully', { users: items }, meta);
});

/**
 * Gets a single user by ID.
 * GET /api/admin/users/:id
 */
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).populate('department', 'name code');
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  return sendSuccess(res, 200, 'User fetched successfully', { user });
});

/**
 * Updates a user's details (password re-hashed via save hook if modified).
 * PUT /api/admin/users/:id
 */
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const {
    name,
    email,
    password,
    department,
    isActive,
    rollNumber,
    year,
    semester,
    employeeId,
  } = req.body;

  if (department !== undefined) {
    await validateDepartmentIfPresent(department);
    user.department = department || null;
  }
  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (password !== undefined) user.password = password;
  if (isActive !== undefined) user.isActive = isActive;
  if (rollNumber !== undefined) user.rollNumber = rollNumber;
  if (year !== undefined) user.year = year;
  if (semester !== undefined) user.semester = semester;
  if (employeeId !== undefined) user.employeeId = employeeId;

  await user.save();
  await user.populate('department', 'name code');

  return sendSuccess(res, 200, 'User updated successfully', { user });
});

/**
 * Updates a user's role.
 * PATCH /api/admin/users/:id/role
 */
const updateUserRole = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (user._id.equals(req.user._id) && req.body.role !== ROLES.ADMIN) {
    throw new AppError('You cannot downgrade your own admin role.', 400);
  }

  user.role = req.body.role;
  await user.save();
  await user.populate('department', 'name code');

  return sendSuccess(res, 200, 'User role updated successfully', { user });
});

/**
 * Deletes a user by ID and cleans up subject assignments/enrollments.
 * DELETE /api/admin/users/:id
 */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (user._id.equals(req.user._id)) {
    throw new AppError('You cannot delete your own account.', 400);
  }

  await Promise.all([
    Subject.updateMany({ faculty: user._id }, { $set: { faculty: null } }),
    Subject.updateMany({ students: user._id }, { $pull: { students: user._id } }),
    user.deleteOne(),
  ]);

  return sendSuccess(res, 200, 'User deleted successfully');
});

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  updateUserRole,
  deleteUser,
};
