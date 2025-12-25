const express = require('express');
const router = express.Router();
const {
  createRestaurant,
  getRestaurants,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant
} = require('../controllers/restaurant.controller');
const { validateRequest } = require('../middleware/validateRequest');
const { authenticate, authorize } = require('../middleware/auth');

// Public routes
router.get('/', getRestaurants);
router.get('/:id', getRestaurantById);

// Protected routes (require authentication)
router.use(authenticate);

// Restaurant owner routes
router.post('/', 
  authorize('restaurant_owner'),
  validateRequest({
    name: 'string|required',
    description: 'string',
    cuisine: 'array|required',
    'address.street': 'string|required',
    'address.city': 'string|required',
    'address.state': 'string|required',
    'address.country': 'string|required',
    'address.postalCode': 'string|required',
    'address.longitude': 'number|required',
    'address.latitude': 'number|required',
    'contact.phone': 'string|required',
    'contact.email': 'email',
    'operatingHours': 'array|required',
    'operatingHours.*.day': 'string|required|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
    'operatingHours.*.openingTime': 'string|required',
    'operatingHours.*.closingTime': 'string|required'
  }),
  createRestaurant
);

router.route('/:id')
  .put(
    authorize('restaurant_owner'),
    validateRequest({
      name: 'string',
      description: 'string',
      cuisine: 'array',
      isActive: 'boolean',
      'address.street': 'string',
      'address.city': 'string',
      'address.state': 'string',
      'address.country': 'string',
      'address.postalCode': 'string',
      'address.longitude': 'number',
      'address.latitude': 'number',
      'contact.phone': 'string',
      'contact.email': 'email',
      'operatingHours': 'array',
      'operatingHours.*.day': 'string|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
      'operatingHours.*.openingTime': 'string',
      'operatingHours.*.closingTime': 'string'
    }),
    updateRestaurant
  )
  .delete(authorize('restaurant_owner', 'admin'), deleteRestaurant);

// Nested routes for menu items
const menuItemRouter = require('./menu.routes');
router.use('/:restaurantId/menu', menuItemRouter);

module.exports = router;
