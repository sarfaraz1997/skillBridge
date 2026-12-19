const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { optionalAuthenticate } = require('../middleware/auth');

router.get('/', optionalAuthenticate, categoryController.listCategories);

module.exports = router;
