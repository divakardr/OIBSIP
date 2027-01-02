const express = require('express');
const { listPizzas, getPizzaById } = require('../controllers/pizzaController');

const router = express.Router();

router.get('/', listPizzas);
router.get('/:id', getPizzaById);

module.exports = router;
