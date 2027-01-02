const Pizza = require('../models/Pizza');
const { AppError } = require('../middleware/errorHandler');

function computePizzaStock(pizza) {
  const recipeItems = [
    pizza.recipe?.base,
    pizza.recipe?.sauce,
    pizza.recipe?.cheese,
    ...(pizza.recipe?.veggies || []),
  ].filter(Boolean);

  if (recipeItems.length === 0) return { inStock: true, maxQty: 20 };

  const unavailable = recipeItems.some((item) => !item.isAvailable || item.stock <= 0);
  if (unavailable) {
    return { inStock: false, maxQty: 0 };
  }

  const maxQty = Math.min(...recipeItems.map((i) => i.stock));
  return { inStock: maxQty > 0, maxQty };
}

async function listPizzas(req, res, next) {
  try {
    const filter = {};
    if (req.query.availableOnly === 'true') filter.isAvailable = true;
    if (req.query.isVeg === 'true') filter.isVeg = true;
    if (req.query.isVeg === 'false') filter.isVeg = false;
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const pizzas = await Pizza.find(filter)
      .populate('recipe.base', 'name stock isAvailable')
      .populate('recipe.sauce', 'name stock isAvailable')
      .populate('recipe.cheese', 'name stock isAvailable')
      .populate('recipe.veggies', 'name stock isAvailable')
      .sort({ isFeatured: -1, name: 1 });

    const enriched = pizzas.map((p) => {
      const stockInfo = computePizzaStock(p);
      return {
        ...p.toObject(),
        inStock: p.isAvailable && stockInfo.inStock,
        maxQty: stockInfo.maxQty,
      };
    });

    res.json({ pizzas: enriched });
  } catch (err) {
    next(err);
  }
}

async function getPizzaById(req, res, next) {
  try {
    const pizza = await Pizza.findById(req.params.id)
      .populate('recipe.base', 'name stock isAvailable price')
      .populate('recipe.sauce', 'name stock isAvailable price')
      .populate('recipe.cheese', 'name stock isAvailable price')
      .populate('recipe.veggies', 'name stock isAvailable price');

    if (!pizza) {
      throw new AppError('Pizza not found.', 404);
    }

    const stockInfo = computePizzaStock(pizza);
    res.json({
      pizza: {
        ...pizza.toObject(),
        inStock: pizza.isAvailable && stockInfo.inStock,
        maxQty: stockInfo.maxQty,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listPizzas, getPizzaById, computePizzaStock };
