const User = require('../models/User');
const InventoryItem = require('../models/InventoryItem');
const Pizza = require('../models/Pizza');
const env = require('../config/env');

const INVENTORY_SEED = [
  // 5 Pizza Bases
  {
    name: 'Classic Hand-Tossed',
    slug: 'base-classic-hand-tossed',
    category: 'base',
    description: '48-hour cold-fermented dough with an airy, chewy crumb and golden edge.',
    price: 120,
    stock: 48,
    unit: 'units',
    lowStockThreshold: 20,
    colorHex: '#E6B980',
    tag: 'Most Popular',
  },
  {
    name: 'Thin & Crispy',
    slug: 'base-thin-and-crispy',
    category: 'base',
    description: 'Delicate stone-rolled crust baked crisp for bold topping flavor.',
    price: 130,
    stock: 36,
    unit: 'units',
    lowStockThreshold: 20,
    colorHex: '#DFB06E',
    tag: 'Light',
  },
  {
    name: 'Neapolitan Sourdough',
    slug: 'base-neapolitan-sourdough',
    category: 'base',
    description: 'Blistered wild-yeast crust with subtle tang and tender center.',
    price: 155,
    stock: 16, // Intentionally below threshold (< 20) to demonstrate low-stock alerts immediately
    unit: 'units',
    lowStockThreshold: 20,
    colorHex: '#D9A066',
    tag: "Chef's Pick",
  },
  {
    name: 'Whole Wheat Artisan',
    slug: 'base-whole-wheat-artisan',
    category: 'base',
    description: 'Hearty stone-ground whole wheat dough brushed with olive oil.',
    price: 140,
    stock: 32,
    unit: 'units',
    lowStockThreshold: 20,
    colorHex: '#B68555',
    tag: 'Fiber Rich',
  },
  {
    name: 'Gluten-Free Cauliflower',
    slug: 'base-gluten-free-cauliflower',
    category: 'base',
    description: 'Crisp roasted cauliflower & rice flour crust, 100% gluten-free.',
    price: 175,
    stock: 24,
    unit: 'units',
    lowStockThreshold: 15,
    colorHex: '#EBD3A7',
    tag: 'Gluten-Free',
  },

  // 5 Sauces
  {
    name: 'San Marzano Tomato',
    slug: 'sauce-san-marzano-tomato',
    category: 'sauce',
    description: 'Crushed Italian plum tomatoes simmered with sweet basil and sea salt.',
    price: 45,
    stock: 60,
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#C83E2B',
    tag: 'Classic',
  },
  {
    name: 'Roasted Garlic Alfredo',
    slug: 'sauce-roasted-garlic-alfredo',
    category: 'sauce',
    description: 'Velvety parmesan cream infused with slow-roasted garlic cloves.',
    price: 60,
    stock: 34,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#F3EAD8',
    tag: 'Creamy',
  },
  {
    name: 'Genovese Basil Pesto',
    slug: 'sauce-genovese-basil-pesto',
    category: 'sauce',
    description: 'Fresh sweet basil, toasted pine nuts, parmesan, and extra-virgin olive oil.',
    price: 65,
    stock: 12, // Intentionally below threshold (< 15) to demonstrate low-stock alert
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#3B7A3E',
    tag: 'Herbaceous',
  },
  {
    name: 'Smoky Chipotle BBQ',
    slug: 'sauce-smoky-chipotle-bbq',
    category: 'sauce',
    description: 'House-smoked sweet & tangy tomato glaze with warm chipotle heat.',
    price: 55,
    stock: 42,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#7B341E',
    tag: 'Smoky',
  },
  {
    name: 'Spicy Arrabbiata',
    slug: 'sauce-spicy-arrabbiata',
    category: 'sauce',
    description: 'Fiery Calabrian chili tomato sauce finished with cracked black pepper.',
    price: 55,
    stock: 38,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#9B2226',
    tag: 'Spicy',
  },

  // 5 Cheeses
  {
    name: 'Fresh Mozzarella',
    slug: 'cheese-fresh-mozzarella',
    category: 'cheese',
    description: 'Creamy pulled fior di latte that melts into golden, stretchy perfection.',
    price: 75,
    stock: 55,
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#FFF5D6',
    tag: 'Classic',
  },
  {
    name: 'Buffalo Burrata',
    slug: 'cheese-buffalo-burrata',
    category: 'cheese',
    description: 'Rich artisan burrata torn fresh over the hot blistered crust.',
    price: 110,
    stock: 22,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#FFFBEF',
    tag: 'Artisan',
  },
  {
    name: 'Aged Cheddar Blend',
    slug: 'cheese-aged-cheddar-blend',
    category: 'cheese',
    description: 'Sharp 12-month aged cheddar balanced with mild young mozzarella.',
    price: 85,
    stock: 40,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#F7C948',
    tag: 'Bold',
  },
  {
    name: 'Four-Cheese Quattro',
    slug: 'cheese-four-cheese-quattro',
    category: 'cheese',
    description: 'Mozzarella, ricotta, aged parmesan, and tangy gorgonzola.',
    price: 105,
    stock: 28,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#FBE8A6',
    tag: 'Indulgent',
  },
  {
    name: 'Vegan Cashew Mozzarella',
    slug: 'cheese-vegan-cashew-mozzarella',
    category: 'cheese',
    description: 'Dairy-free cultured cashew melt with silky texture and mild tang.',
    price: 95,
    stock: 25,
    unit: 'portions',
    lowStockThreshold: 10,
    colorHex: '#F5EFE0',
    tag: 'Vegan',
  },

  // 10 Vegetables
  {
    name: 'Bell Peppers',
    slug: 'veggie-bell-peppers',
    category: 'veggie',
    description: 'Sweet roasted red and yellow bell pepper ribbons.',
    price: 25,
    stock: 60,
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#E03E2D',
    tag: 'Sweet',
  },
  {
    name: 'Red Onions',
    slug: 'veggie-red-onions',
    category: 'veggie',
    description: 'Thinly shaved red onions that caramelize beautifully in the oven.',
    price: 20,
    stock: 65,
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#8E4162',
    tag: 'Savory',
  },
  {
    name: 'Black Olives',
    slug: 'veggie-black-olives',
    category: 'veggie',
    description: 'Briny sliced Kalamata and black olives for Mediterranean depth.',
    price: 30,
    stock: 48,
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#2B262D',
    tag: 'Briny',
  },
  {
    name: 'Sweet Corn',
    slug: 'veggie-sweet-corn',
    category: 'veggie',
    description: 'Fire-charred golden sweet corn kernels.',
    price: 25,
    stock: 52,
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#F4C430',
    tag: 'Crunchy',
  },
  {
    name: 'Button Mushrooms',
    slug: 'veggie-button-mushrooms',
    category: 'veggie',
    description: 'Earthy sliced cremini & button mushrooms roasted with thyme.',
    price: 35,
    stock: 44,
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#9C8978',
    tag: 'Umami',
  },
  {
    name: 'Jalapeños',
    slug: 'veggie-jalapenos',
    category: 'veggie',
    description: 'Pickled green jalapeño rings for a crisp spicy kick.',
    price: 25,
    stock: 38,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#4E7A3E',
    tag: 'Spicy',
  },
  {
    name: 'Cherry Tomatoes',
    slug: 'veggie-cherry-tomatoes',
    category: 'veggie',
    description: 'Blistered halved vine-ripened cherry tomatoes.',
    price: 30,
    stock: 45,
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#D9381E',
    tag: 'Juicy',
  },
  {
    name: 'Baby Spinach',
    slug: 'veggie-baby-spinach',
    category: 'veggie',
    description: 'Tender organic baby spinach leaves wilted lightly over cheese.',
    price: 25,
    stock: 35,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#2E6F40',
    tag: 'Fresh',
  },
  {
    name: 'Roasted Garlic',
    slug: 'veggie-roasted-garlic',
    category: 'veggie',
    description: 'Sweet golden confit garlic cloves mashed gently onto the pie.',
    price: 30,
    stock: 18, // Intentionally slightly low (< 20)
    unit: 'portions',
    lowStockThreshold: 20,
    colorHex: '#D7B98E',
    tag: 'Aromatic',
  },
  {
    name: 'Fresh Basil',
    slug: 'veggie-fresh-basil',
    category: 'veggie',
    description: 'Fragrant whole sweet basil leaves added straight out of the oven.',
    price: 20,
    stock: 50,
    unit: 'portions',
    lowStockThreshold: 15,
    colorHex: '#3A8247',
    tag: 'Finish',
  },
];

async function seedDatabase({ quiet = false } = {}) {
  const log = (...args) => {
    if (!quiet) console.log('[SEED]', ...args);
  };

  // 1. Seed Admin account (idempotent)
  let admin = await User.findOne({ email: env.adminEmail });
  if (!admin) {
    admin = await User.create({
      name: env.adminName,
      email: env.adminEmail,
      password: env.adminPassword,
      role: 'admin',
      isVerified: true,
      phone: '+91 98765 00001',
    });
    log(`Created admin account: ${env.adminEmail}`);
  } else if (admin.role !== 'admin') {
    admin.role = 'admin';
    admin.isVerified = true;
    await admin.save();
    log(`Promoted existing admin account: ${env.adminEmail}`);
  }

  // 2. Seed Inventory items (idempotent by slug)
  const slugToItem = {};
  for (const data of INVENTORY_SEED) {
    let item = await InventoryItem.findOne({ slug: data.slug });
    if (!item) {
      item = await InventoryItem.create(data);
    }
    slugToItem[data.slug] = item;
  }
  log(`Ensured ${Object.keys(slugToItem).length} inventory items (5 bases, 5 sauces, 5 cheeses, 10 veggies).`);

  // 3. Seed Signature Pizzas (each linked to real InventoryItem recipe so stock auto-decrements!)
  const PIZZA_SEED = [
    {
      name: 'Margherita Classica',
      slug: 'margherita-classica',
      description:
        'Our signature Neapolitan pie with crushed San Marzano tomatoes, torn buffalo burrata, cherry tomatoes, and garden-fresh sweet basil on blistered sourdough.',
      image: '/images/margherita.jpg',
      basePrice: 349,
      category: 'Classic',
      isVeg: true,
      isFeatured: true,
      prepTimeMins: 18,
      calories: 690,
      recipe: {
        base: slugToItem['base-neapolitan-sourdough']._id,
        sauce: slugToItem['sauce-san-marzano-tomato']._id,
        cheese: slugToItem['cheese-buffalo-burrata']._id,
        veggies: [
          slugToItem['veggie-cherry-tomatoes']._id,
          slugToItem['veggie-fresh-basil']._id,
        ],
      },
    },
    {
      name: 'Smoky Chipotle BBQ',
      slug: 'smoky-chipotle-bbq',
      description:
        'House-smoked chipotle BBQ glaze topped with sharp aged cheddar blend, caramelized red onions, and fire-charred sweet corn on a classic hand-tossed crust.',
      image: '/images/bbq-chicken.jpg',
      basePrice: 449,
      category: 'Specialty',
      isVeg: false,
      isFeatured: true,
      prepTimeMins: 22,
      calories: 860,
      recipe: {
        base: slugToItem['base-classic-hand-tossed']._id,
        sauce: slugToItem['sauce-smoky-chipotle-bbq']._id,
        cheese: slugToItem['cheese-aged-cheddar-blend']._id,
        veggies: [
          slugToItem['veggie-red-onions']._id,
          slugToItem['veggie-sweet-corn']._id,
        ],
      },
    },
    {
      name: 'Quattro Formaggi Bianca',
      slug: 'quattro-formaggi-bianca',
      description:
        'Decadent white pizza layered with velvety roasted garlic alfredo, our four-cheese blend, and sweet golden confit garlic on a stone-rolled thin crust.',
      image: '/images/four-cheese.jpg',
      basePrice: 429,
      category: 'Classic',
      isVeg: true,
      isFeatured: true,
      prepTimeMins: 20,
      calories: 820,
      recipe: {
        base: slugToItem['base-thin-and-crispy']._id,
        sauce: slugToItem['sauce-roasted-garlic-alfredo']._id,
        cheese: slugToItem['cheese-four-cheese-quattro']._id,
        veggies: [slugToItem['veggie-roasted-garlic']._id],
      },
    },
    {
      name: 'Spicy Diavola Inferno',
      slug: 'spicy-diavola-inferno',
      description:
        'Fiery Calabrian arrabbiata tomato base loaded with pickled jalapeños, roasted garlic, crispy salami, and bubbling fresh mozzarella for serious heat lovers.',
      image: '/images/spicy-diavola.jpg',
      basePrice: 469,
      category: 'Spicy',
      isVeg: false,
      isFeatured: true,
      prepTimeMins: 20,
      calories: 840,
      recipe: {
        base: slugToItem['base-classic-hand-tossed']._id,
        sauce: slugToItem['sauce-spicy-arrabbiata']._id,
        cheese: slugToItem['cheese-fresh-mozzarella']._id,
        veggies: [
          slugToItem['veggie-jalapenos']._id,
          slugToItem['veggie-roasted-garlic']._id,
          slugToItem['veggie-red-onions']._id,
        ],
      },
    },
    {
      name: 'Mediterranean Supreme',
      slug: 'mediterranean-supreme',
      description:
        'Sun-kissed harvest pie featuring sweet bell peppers, Kalamata black olives, cherry tomatoes, red onions, and tender baby spinach over tangy tomato sauce.',
      image: '/images/mediterranean.jpg',
      basePrice: 399,
      category: 'Vegetarian',
      isVeg: true,
      isFeatured: false,
      prepTimeMins: 19,
      calories: 710,
      recipe: {
        base: slugToItem['base-whole-wheat-artisan']._id,
        sauce: slugToItem['sauce-san-marzano-tomato']._id,
        cheese: slugToItem['cheese-fresh-mozzarella']._id,
        veggies: [
          slugToItem['veggie-bell-peppers']._id,
          slugToItem['veggie-black-olives']._id,
          slugToItem['veggie-cherry-tomatoes']._id,
          slugToItem['veggie-red-onions']._id,
          slugToItem['veggie-baby-spinach']._id,
        ],
      },
    },
    {
      name: 'Garden Pesto Verde',
      slug: 'garden-pesto-verde',
      description:
        'Fragrant Genovese basil pesto layered with roasted button mushrooms, baby spinach, black olives, bell peppers, and vegan cashew mozzarella on a gluten-free crust.',
      image: '/images/mediterranean.jpg',
      basePrice: 439,
      category: 'Vegetarian',
      isVeg: true,
      isFeatured: false,
      prepTimeMins: 21,
      calories: 650,
      recipe: {
        base: slugToItem['base-gluten-free-cauliflower']._id,
        sauce: slugToItem['sauce-genovese-basil-pesto']._id,
        cheese: slugToItem['cheese-vegan-cashew-mozzarella']._id,
        veggies: [
          slugToItem['veggie-button-mushrooms']._id,
          slugToItem['veggie-baby-spinach']._id,
          slugToItem['veggie-black-olives']._id,
          slugToItem['veggie-bell-peppers']._id,
        ],
      },
    },
  ];

  for (const data of PIZZA_SEED) {
    const existing = await Pizza.findOne({ slug: data.slug });
    if (!existing) {
      await Pizza.create(data);
    }
  }
  log(`Ensured ${PIZZA_SEED.length} signature pizzas.`);
}

module.exports = { seedDatabase, INVENTORY_SEED };
