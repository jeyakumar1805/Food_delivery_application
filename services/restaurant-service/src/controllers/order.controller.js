const { StatusCodes } = require('http-status-codes');
const Order = require('../models/order.model');
const Restaurant = require('../models/restaurant.model');
const { NotFoundError, BadRequestError } = require('../utils/errors');

/**
 * Create a new order
 */
const createOrder = async (req, res, next) => {
  try {
    const { restaurantId, items, orderType, deliveryAddress, specialInstructions } = req.body;
    const customerId = req.user.userId;

    // Verify restaurant exists
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    // Calculate order total
    let subtotal = 0;
    const orderItems = [];
    
    // In a real app, you would validate each menu item exists and get prices
    for (const item of items) {
      // This is a simplified version - in a real app, you would fetch each menu item
      // from the database to get the current price
      const itemTotal = item.price * item.quantity;
      subtotal += itemTotal;
      
      orderItems.push({
        menuItemId: item.menuItemId,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        specialInstructions: item.specialInstructions
      });
    }

    // Calculate tax (simplified - use actual tax calculation in production)
    const tax = subtotal * 0.1; // 10% tax
    const deliveryFee = orderType === 'delivery' ? 5.99 : 0; // Example delivery fee
    const total = subtotal + tax + deliveryFee;

    // Create order
    const order = new Order({
      customerId,
      restaurantId,
      items: orderItems,
      status: 'pending',
      orderType,
      deliveryAddress: orderType === 'delivery' ? deliveryAddress : undefined,
      subtotal,
      tax,
      deliveryFee,
      total,
      paymentMethod: req.body.paymentMethod || 'cash_on_delivery',
      specialInstructions,
      estimatedDeliveryTime: new Date(Date.now() + 45 * 60 * 1000) // 45 minutes from now
    });

    await order.save();

    res.status(StatusCodes.CREATED).json({
      success: true,
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get order by ID
 */
const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const userRole = req.user.role;

    const order = await Order.findById(id)
      .populate('restaurantId', 'name imageUrl')
      .populate('customerId', 'name email');

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    // Check if user has permission to view this order
    if (order.customerId._id.toString() !== userId && userRole !== 'admin' && 
        (userRole === 'restaurant_owner' && order.restaurantId._id.toString() !== userId)) {
      throw new BadRequestError('Not authorized to view this order');
    }

    res.status(StatusCodes.OK).json({
      success: true,
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get orders for the current user
 */
const getUserOrders = async (req, res, next) => {
  try {
    const { status, limit = 10, page = 1 } = req.query;
    const userId = req.user.userId;
    const userRole = req.user.role;

    const query = {};
    
    if (userRole === 'customer') {
      query.customerId = userId;
    } else if (userRole === 'restaurant_owner') {
      // For restaurant owners, only show orders for their restaurants
      const restaurants = await Restaurant.find({ owner: userId });
      const restaurantIds = restaurants.map(r => r._id);
      query.restaurantId = { $in: restaurantIds };
    }
    
    if (status) {
      query.status = status;
    }

    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort: { createdAt: -1 },
      populate: [
        { path: 'restaurantId', select: 'name imageUrl' },
        { path: 'customerId', select: 'name email' }
      ]
    };

    const orders = await Order.paginate(query, options);

    res.status(StatusCodes.OK).json({
      success: true,
      data: orders
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update order status (for restaurant owners)
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.userId;

    const order = await Order.findById(id).populate('restaurantId', 'owner');

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    // Check if user is the restaurant owner
    if (order.restaurantId.owner.toString() !== userId && req.user.role !== 'admin') {
      throw new BadRequestError('Not authorized to update this order');
    }

    // Validate status transition
    const validTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['preparing', 'cancelled'],
      preparing: ['ready_for_pickup', 'cancelled'],
      ready_for_pickup: ['out_for_delivery', 'picked_up'],
      out_for_delivery: ['delivered'],
      delivered: [],
      cancelled: []
    };

    if (!validTransitions[order.status].includes(status)) {
      throw new BadRequestError(`Invalid status transition from ${order.status} to ${status}`);
    }

    order.status = status;
    
    // Update timestamps for certain status changes
    if (status === 'out_for_delivery') {
      order.outForDeliveryAt = new Date();
    } else if (status === 'delivered') {
      order.deliveredAt = new Date();
    } else if (status === 'cancelled') {
      order.cancelledAt = new Date();
      order.cancelledBy = userId;
      order.cancellationReason = req.body.cancellationReason;
    }

    await order.save();

    // In a real app, you would emit an event here to notify the customer
    // and update any real-time dashboards

    res.status(StatusCodes.OK).json({
      success: true,
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel an order (for customers)
 */
const cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { reason } = req.body;

    const order = await Order.findOne({
      _id: id,
      customerId: userId,
      status: { $in: ['pending', 'confirmed'] } // Can only cancel in these states
    });

    if (!order) {
      throw new BadRequestError('Order cannot be cancelled at this time');
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancelledBy = userId;
    order.cancellationReason = reason;

    await order.save();

    // In a real app, you would process refunds if payment was made
    // and notify the restaurant

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Order cancelled successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrderById,
  getUserOrders,
  updateOrderStatus,
  cancelOrder
};
