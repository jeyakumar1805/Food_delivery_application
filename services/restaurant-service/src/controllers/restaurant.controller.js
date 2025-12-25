const Restaurant = require('../models/restaurant.model');
const { StatusCodes } = require('http-status-codes');
const { NotFoundError, BadRequestError } = require('../utils/errors');

/**
 * @desc    Create a new restaurant
 * @route   POST /api/restaurants
 * @access  Private/Restaurant Owner
 */
const createRestaurant = async (req, res) => {
  const { name, description, cuisine, address, contact, operatingHours } = req.body;
  
  const restaurant = new Restaurant({
    name,
    description,
    cuisine,
    address: {
      ...address,
      coordinates: [address.longitude, address.latitude] // GeoJSON uses [longitude, latitude]
    },
    contact,
    operatingHours,
    owner: req.user.userId // Assuming user ID is attached to request by auth middleware
  });

  await restaurant.save();
  
  res.status(StatusCodes.CREATED).json({
    success: true,
    data: restaurant
  });
};

/**
 * @desc    Get all restaurants with filtering, sorting, and pagination
 * @route   GET /api/restaurants
 * @access  Public
 */
const getRestaurants = async (req, res) => {
  const {
    search,
    cuisine,
    minRating = 0,
    isOpen,
    sort = 'name',
    page = 1,
    limit = 10,
    longitude,
    latitude,
    maxDistance = 10000 // 10km default
  } = req.query;

  const query = {};
  
  // Text search
  if (search) {
    query.$text = { $search: search };
  }
  
  // Filter by cuisine
  if (cuisine) {
    query.cuisine = { $in: cuisine.split(',') };
  }
  
  // Filter by minimum rating
  if (minRating) {
    query['rating.average'] = { $gte: Number(minRating) };
  }
  
  // Filter by open status (simplified for example)
  if (isOpen === 'true') {
    // In a real app, you'd implement more sophisticated open/close logic
    query.isActive = true;
  }
  
  // Geo-spatial query
  if (longitude && latitude) {
    query['address.coordinates'] = {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [Number(longitude), Number(latitude)]
        },
        $maxDistance: Number(maxDistance) // in meters
      }
    };
  }

  // Execute query with pagination
  const skip = (Number(page) - 1) * Number(limit);
  
  const restaurants = await Restaurant.find(query)
    .sort(sort)
    .skip(skip)
    .limit(Number(limit))
    .lean();

  const total = await Restaurant.countDocuments(query);

  res.status(StatusCodes.OK).json({
    success: true,
    count: restaurants.length,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    data: restaurants
  });
};

/**
 * @desc    Get single restaurant by ID
 * @route   GET /api/restaurants/:id
 * @access  Public
 */
const getRestaurantById = async (req, res) => {
  const { id } = req.params;
  
  const restaurant = await Restaurant.findById(id)
    .populate('menuItems', 'name description price category')
    .lean();
  
  if (!restaurant) {
    throw new NotFoundError(`Restaurant not found with id ${id}`);
  }
  
  res.status(StatusCodes.OK).json({
    success: true,
    data: restaurant
  });
};

/**
 * @desc    Update restaurant
 * @route   PUT /api/restaurants/:id
 * @access  Private/Restaurant Owner
 */
const updateRestaurant = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  // Handle coordinates if address is being updated
  if (updates.address) {
    const { longitude, latitude, ...restAddress } = updates.address;
    updates.address = {
      ...restAddress,
      coordinates: [longitude, latitude]
    };
  }
  
  const restaurant = await Restaurant.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  );
  
  if (!restaurant) {
    throw new NotFoundError(`Restaurant not found with id ${id}`);
  }
  
  res.status(StatusCodes.OK).json({
    success: true,
    data: restaurant
  });
};

/**
 * @desc    Delete restaurant
 * @route   DELETE /api/restaurants/:id
 * @access  Private/Restaurant Owner or Admin
 */
const deleteRestaurant = async (req, res) => {
  const { id } = req.params;
  
  // In a real app, you might want to soft delete instead
  const restaurant = await Restaurant.findByIdAndDelete(id);
  
  if (!restaurant) {
    throw new NotFoundError(`Restaurant not found with id ${id}`);
  }
  
  // In a real app, you might want to also delete associated menu items
  await MenuItem.deleteMany({ restaurant: id });
  
  res.status(StatusCodes.OK).json({
    success: true,
    data: {}
  });
};

module.exports = {
  createRestaurant,
  getRestaurants,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant
};
