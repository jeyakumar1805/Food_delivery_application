const { MenuItem, MenuCategory } = require('../models/menu.model');
const { StatusCodes } = require('http-status-codes');
const { NotFoundError, BadRequestError } = require('../utils/errors');

/**
 * @desc    Create a new menu item
 * @route   POST /api/menus/items
 * @access  Private/Restaurant Owner
 */
const createMenuItem = async (req, res) => {
  const { restaurantId } = req.params;
  const menuItemData = req.body;
  
  // Verify restaurant exists
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) {
    throw new NotFoundError(`Restaurant not found with id ${restaurantId}`);
  }
  
  // Check if user owns the restaurant
  if (restaurant.owner.toString() !== req.user.userId) {
    throw new UnauthorizedError('Not authorized to add items to this restaurant');
  }
  
  const menuItem = new MenuItem({
    ...menuItemData,
    restaurant: restaurantId
  });
  
  await menuItem.save();
  
  res.status(StatusCodes.CREATED).json({
    success: true,
    data: menuItem
  });
};

/**
 * @desc    Get all menu items for a restaurant
 * @route   GET /api/restaurants/:restaurantId/menu
 * @access  Public
 */
const getRestaurantMenu = async (req, res) => {
  const { restaurantId } = req.params;
  const { category, isVegetarian, isVegan, isGlutenFree, sort = 'name', page = 1, limit = 20 } = req.query;
  
  const query = { restaurant: restaurantId };
  
  // Apply filters
  if (category) {
    query.category = category;
  }
  
  if (isVegetarian === 'true') {
    query.isVegetarian = true;
  }
  
  if (isVegan === 'true') {
    query.isVegan = true;
  }
  
  if (isGlutenFree === 'true') {
    query.isGlutenFree = true;
  }
  
  // Get categories for the restaurant
  const categories = await MenuItem.distinct('category', { restaurant: restaurantId });
  
  // Execute query with pagination
  const skip = (Number(page) - 1) * Number(limit);
  
  const menuItems = await MenuItem.find(query)
    .sort(sort)
    .skip(skip)
    .limit(Number(limit))
    .lean();
  
  const total = await MenuItem.countDocuments(query);
  
  // Group items by category for better UI presentation
  const menuByCategory = {};
  menuItems.forEach(item => {
    if (!menuByCategory[item.category]) {
      menuByCategory[item.category] = [];
    }
    menuByCategory[item.category].push(item);
  });
  
  res.status(StatusCodes.OK).json({
    success: true,
    count: menuItems.length,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    categories,
    data: menuByCategory
  });
};

/**
 * @desc    Get single menu item
 * @route   GET /api/menus/items/:id
 * @access  Public
 */
const getMenuItemById = async (req, res) => {
  const { id } = req.params;
  
  const menuItem = await MenuItem.findById(id).lean();
  
  if (!menuItem) {
    throw new NotFoundError(`Menu item not found with id ${id}`);
  }
  
  // Get restaurant details
  const restaurant = await Restaurant.findById(menuItem.restaurant)
    .select('name imageUrl rating.average estimatedDeliveryTime deliveryFee');
  
  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      ...menuItem,
      restaurant
    }
  });
};

/**
 * @desc    Update menu item
 * @route   PUT /api/menus/items/:id
 * @access  Private/Restaurant Owner
 */
const updateMenuItem = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  // Find the menu item to check ownership
  const menuItem = await MenuItem.findById(id);
  if (!menuItem) {
    throw new NotFoundError(`Menu item not found with id ${id}`);
  }
  
  // Verify user owns the restaurant
  const restaurant = await Restaurant.findById(menuItem.restaurant);
  if (restaurant.owner.toString() !== req.user.userId) {
    throw new UnauthorizedError('Not authorized to update this menu item');
  }
  
  // Update the menu item
  Object.assign(menuItem, updates);
  await menuItem.save();
  
  res.status(StatusCodes.OK).json({
    success: true,
    data: menuItem
  });
};

/**
 * @desc    Delete menu item
 * @route   DELETE /api/menus/items/:id
 * @access  Private/Restaurant Owner
 */
const deleteMenuItem = async (req, res) => {
  const { id } = req.params;
  
  // Find the menu item to check ownership
  const menuItem = await MenuItem.findById(id);
  if (!menuItem) {
    throw new NotFoundError(`Menu item not found with id ${id}`);
  }
  
  // Verify user owns the restaurant
  const restaurant = await Restaurant.findById(menuItem.restaurant);
  if (restaurant.owner.toString() !== req.user.userId) {
    throw new UnauthorizedError('Not authorized to delete this menu item');
  }
  
  // Soft delete (set isActive to false) or hard delete
  // await menuItem.remove(); // For hard delete
  menuItem.isAvailable = false;
  await menuItem.save();
  
  res.status(StatusCodes.OK).json({
    success: true,
    data: {}
  });
};

/**
 * @desc    Search menu items
 * @route   GET /api/menus/search
 * @access  Public
 */
const searchMenuItems = async (req, res) => {
  const { q, restaurantId, category, minPrice, maxPrice, sort = 'relevance', page = 1, limit = 10 } = req.query;
  
  const query = {};
  
  // Text search
  if (q) {
    query.$text = { $search: q };
  }
  
  // Filter by restaurant
  if (restaurantId) {
    query.restaurant = restaurantId;
  }
  
  // Filter by category
  if (category) {
    query.category = category;
  }
  
  // Price range filter
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }
  
  // Sort options
  let sortOption = {};
  switch (sort) {
    case 'price_asc':
      sortOption = { price: 1 };
      break;
    case 'price_desc':
      sortOption = { price: -1 };
      break;
    case 'name':
      sortOption = { name: 1 };
      break;
    case 'relevance':
    default:
      if (q) {
        sortOption = { score: { $meta: 'textScore' } };
      } else {
        sortOption = { name: 1 };
      }
  }
  
  // Execute query with pagination
  const skip = (Number(page) - 1) * Number(limit);
  
  let queryBuilder = MenuItem.find(query)
    .sort(sortOption)
    .skip(skip)
    .limit(Number(limit))
    .populate('restaurant', 'name imageUrl rating.average estimatedDeliveryTime');
  
  // Add text score for relevance sorting
  if (q) {
    queryBuilder = queryBuilder.select({ score: { $meta: 'textScore' } });
  }
  
  const menuItems = await queryBuilder.lean();
  const total = await MenuItem.countDocuments(query);
  
  res.status(StatusCodes.OK).json({
    success: true,
    count: menuItems.length,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    data: menuItems
  });
};

module.exports = {
  createMenuItem,
  getRestaurantMenu,
  getMenuItemById,
  updateMenuItem,
  deleteMenuItem,
  searchMenuItems
};
