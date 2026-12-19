const { AppError } = require('../utils/apiResponse');
const { isValidObjectId } = require('../utils/sanitize');

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError(400, 'Please check the highlighted form fields.', 'VALIDATION_ERROR', details));
    }
    req.body = result.data;
    next();
  };
}

function validateObjectIdParam(paramName = 'id') {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!isValidObjectId(value)) {
      return next(new AppError(400, `Invalid ${paramName} identifier.`, 'INVALID_ID'));
    }
    next();
  };
}

module.exports = { validateBody, validateObjectIdParam };
