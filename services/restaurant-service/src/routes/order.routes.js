const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrderById,
  getUserOrders,
  updateOrderStatus,
  cancelOrder
} = require('../controllers/order.controller');
const { validateRequest } = require('../middleware/validateRequest');
const { authenticate, authorize } = require('../middleware/auth');

// Apply authentication middleware to all order routes
router.use(authenticate);

// Customer routes
router.post('/',
  authorize(['customer']),
  validateRequest({
    restaurantId: 'string|required',
    items: 'array|required|min:1',
    'items.*.menuItemId': 'string|required',
    'items.*.name': 'string|required',
    'items.*.quantity': 'number|required|min:1',
    'items.*.price': 'number|required|min:0',
    'items.*.specialInstructions': 'string',
    orderType: 'string|required|in:delivery,pickup',
    'deliveryAddress.street': 'requiredIf:orderType,delivery|string',
    'deliveryAddress.city': 'requiredIf:orderType,delivery|string',
    'deliveryAddress.state': 'requiredIf:orderType,delivery|string',
    'deliveryAddress.postalCode': 'requiredIf:orderType,delivery|string',
    'deliveryAddress.country': 'requiredIf:orderType,delivery|string',
    'deliveryAddress.coordinates': 'requiredIf:orderType,delivery|array',
    'deliveryAddress.coordinates.0': 'requiredIf:orderType,delivery|numeric', // longitude
    'deliveryAddress.coordinates.1': 'requiredIf:orderType,delivery|numeric', // latitude
    paymentMethod: 'string|required|in:credit_card,debit_card,paypal,cash_on_delivery,other',
    specialInstructions: 'string',
  }),
  createOrder
);

// Get order by ID (accessible by customer, restaurant owner, or admin)
router.get('/:id', getOrderById);

// Get user's orders (for customers and restaurant owners)
router.get('/', 
  validateRequest({
    status: 'string|in:pending,confirmed,preparing,ready_for_pickup,out_for_delivery,delivered,cancelled',
    limit: 'numeric|min:1|max:50',
    page: 'numeric|min:1'
  }),
  getUserOrders
);

// Update order status (for restaurant owners and admins)
router.put(
  '/:id/status',
  authorize(['restaurant_owner', 'admin']),
  validateRequest({
    status: 'string|required|in:confirmed,preparing,ready_for_pickup,out_for_delivery,delivered',
    cancellationReason: 'requiredIf:status,cancelled|string'
  }),
  updateOrderStatus
);

// Cancel order (for customers)
router.post(
  '/:id/cancel',
  authorize(['customer']),
  validateRequest({
    reason: 'string|required|min:10'
  }),
  cancelOrder
);

module.exports = router;
