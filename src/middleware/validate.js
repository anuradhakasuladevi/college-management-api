const { validationResult, param } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Collects express-validator errors and forwards a 400 AppError if any exist.
 */
function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formatted = result.array().map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));

  return next(new AppError('Validation failed', 400, formatted));
}

/**
 * Reusable validator for MongoDB ObjectId route parameters.
 * @param {string} [paramName]
 */
function validateObjectIdParam(paramName = 'id') {
  return param(paramName).isMongoId().withMessage(`Invalid ${paramName} parameter`);
}

module.exports = {
  validate,
  validateObjectIdParam,
};
