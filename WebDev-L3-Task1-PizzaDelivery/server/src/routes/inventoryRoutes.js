const express = require('express');
const { getBuilderOptions } = require('../controllers/inventoryController');

const router = express.Router();

router.get('/options', getBuilderOptions);

module.exports = router;
