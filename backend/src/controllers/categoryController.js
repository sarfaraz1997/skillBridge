const Category = require('../models/Category');
const { sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

const listCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.all === 'true' && req.user && req.user.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ name: 1 });
  return sendSuccess(res, 200, 'Categories loaded.', { categories });
});

module.exports = { listCategories };
