const AppError = require('../utils/AppError');

/**
 * Restricts route access to users whose role is included in `roles`.
 * @param {...string} roles
 * @returns {Function}
 */
function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Role '${req.user.role}' is not authorized for this resource.`,
          403
        )
      );
    }

    return next();
  };
}

module.exports = { authorize };
