const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  createMenuItem,
  getRestaurantMenu,
  getMenuItemById,
  updateMenuItem,
  deleteMenuItem,
  searchMenuItems
} = require('../controllers/menu.controller');
const { validateRequest } = require('../middleware/validateRequest');
const { authenticate, authorize } = require('../middleware/auth');

// Public routes
router.get('/', getRestaurantMenu);
router.get('/search', searchMenuItems);
router.get('/items/:id', getMenuItemById);

// Protected routes (require authentication)
router.use(authenticate);

// Restaurant owner routes
router.post('/items',
  authorize('restaurant_owner'),
  validateRequest({
    name: 'string|required',
    description: 'string',
    price: 'number|required|min:0',
    category: 'string|required',
    isVegetarian: 'boolean',
    isVegan: 'boolean',
    isGlutenFree: 'boolean',
    isAvailable: 'boolean',
    imageUrl: 'string',
    preparationTime: 'number|min:0',
    addOns: 'array',
    'addOns.*.name': 'string|required',
    'addOns.*.price': 'number|required|min:0',
    'addOns.*.isAvailable': 'boolean',
    dietaryInfo: 'object',
    'dietaryInfo.calories': 'number|min:0',
    'dietaryInfo.protein': 'number|min:0',
    'dietaryInfo.carbs': 'number|min:0',
    'dietaryInfo.fat': 'number|min:0',
    customizations: 'array',
    'customizations.*.name': 'string|required',
    'customizations.*.options': 'array|required',
    'customizations.*.options.*.name': 'string|required',
    'customizations.*.options.*.price': 'number|min:0',
    'customizations.*.isRequired': 'boolean',
    'customizations.*.minSelections': 'number|min:0',
    'customizations.*.maxSelections': 'number|min:0'
  }),
  createMenuItem
);

router.route('/items/:id')
  .put(
    authorize('restaurant_owner'),
    validateRequest({
      name: 'string',
      description: 'string',
      price: 'number|min:0',
      category: 'string',
      isVegetarian: 'boolean',
      isVegan: 'boolean',
      isGlutenFree: 'boolean',
      isAvailable: 'boolean',
      imageUrl: 'string',
      preparationTime: 'number|min:0',
      addOns: 'array',
      'addOns.*.name': 'string',
      'addOns.*.price': 'number|min:0',
      'addOns.*.isAvailable': 'boolean',
      dietaryInfo: 'object',
      'dietaryInfo.calories': 'number|min:0',
      'dietaryInfo.protein': 'number|min:0',
      'dietaryInfo.carbs': 'number|min:0',
      'dietaryInfo.fat': 'number|min:0',
      customizations: 'array',
      'customizations.*.name': 'string',
      'customizations.*.options': 'array',
      'customizations.*.options.*.name': 'string',
      'customizations.*.options.*.price': 'number|min:0',
      'customizations.*.isRequired': 'boolean',
      'customizations.*.minSelections': 'number|min:0',
      'customizations.*.maxSelections': 'number|min:0'
    }),
    updateMenuItem
  )
  .delete(authorize('restaurant_owner'), deleteMenuItem);

module.exports = router;
