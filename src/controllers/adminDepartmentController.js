const Department = require('../models/Department');
const Subject = require('../models/Subject');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { paginateQuery } = require('../utils/pagination');

/**
 * Creates a new department.
 * POST /api/admin/departments
 */
const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, description } = req.body;
  const department = await Department.create({ name, code, description });

  return sendSuccess(res, 201, 'Department created successfully', { department });
});

/**
 * Lists departments with pagination and optional search.
 * GET /api/admin/departments
 */
const getDepartments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { code: regex }];
  }

  const { items, meta } = await paginateQuery(Department, filter, {
    query: req.query,
    sort: { name: 1 },
  });

  return sendSuccess(
    res,
    200,
    'Departments fetched successfully',
    { departments: items },
    meta
  );
});

/**
 * Gets a single department by ID.
 * GET /api/admin/departments/:id
 */
const getDepartmentById = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) {
    throw new AppError('Department not found.', 404);
  }
  return sendSuccess(res, 200, 'Department fetched successfully', { department });
});

/**
 * Updates a department by ID.
 * PUT /api/admin/departments/:id
 */
const updateDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) {
    throw new AppError('Department not found.', 404);
  }

  const { name, code, description } = req.body;
  if (name !== undefined) department.name = name;
  if (code !== undefined) department.code = code;
  if (description !== undefined) department.description = description;

  await department.save();
  return sendSuccess(res, 200, 'Department updated successfully', { department });
});

/**
 * Deletes a department if no subjects or users still reference it.
 * DELETE /api/admin/departments/:id
 */
const deleteDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) {
    throw new AppError('Department not found.', 404);
  }

  const [subjectCount, userCount] = await Promise.all([
    Subject.countDocuments({ department: department._id }),
    User.countDocuments({ department: department._id }),
  ]);

  if (subjectCount > 0 || userCount > 0) {
    throw new AppError(
      'Cannot delete department while subjects or users are still assigned to it.',
      409
    );
  }

  await department.deleteOne();
  return sendSuccess(res, 200, 'Department deleted successfully');
});

module.exports = {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
};
