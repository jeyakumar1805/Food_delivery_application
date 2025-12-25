const mongoose = require('mongoose');
const { Schema } = mongoose;

const addressSchema = new Schema({
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  country: { type: String, required: true },
  postalCode: { type: String, required: true },
  coordinates: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number],
      required: true
    }
  }
}, { _id: false });

const operatingHoursSchema = new Schema({
  day: { 
    type: String, 
    required: true,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  },
  openingTime: { type: String, required: true }, // Format: "HH:MM"
  closingTime: { type: String, required: true }  // Format: "HH:MM"
}, { _id: false });

const restaurantSchema = new Schema({
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  description: { 
    type: String,
    trim: true
  },
  cuisine: {
    type: [String],
    required: true
  },
  address: {
    type: addressSchema,
    required: true
  },
  contact: {
    phone: { 
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    }
  },
  operatingHours: [operatingHoursSchema],
  isActive: {
    type: Boolean,
    default: true
  },
  rating: {
    average: { 
      type: Number, 
      default: 0,
      min: 0,
      max: 5
    },
    totalReviews: {
      type: Number,
      default: 0
    }
  },
  owner: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  imageUrl: {
    type: String,
    default: ''
  },
  minimumOrder: {
    type: Number,
    default: 0
  },
  deliveryFee: {
    type: Number,
    default: 0
  },
  estimatedDeliveryTime: {
    type: Number, // in minutes
    default: 30
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Create 2dsphere index for geospatial queries
restaurantSchema.index({ 'address.coordinates': '2dsphere' });

// Text index for search
restaurantSchema.index(
  { 
    name: 'text', 
    description: 'text',
    'address.city': 'text',
    'address.state': 'text',
    cuisine: 'text'
  },
  {
    weights: {
      name: 10,
      cuisine: 5,
      description: 1
    }
  }
);

// Virtual for menu items
restaurantSchema.virtual('menuItems', {
  ref: 'MenuItem',
  localField: '_id',
  foreignField: 'restaurant'
});

// Method to check if restaurant is open now
restaurantSchema.methods.isOpenNow = function() {
  const now = new Date();
  const day = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()];
  const currentTime = now.getHours() * 100 + now.getMinutes();
  
  const todayHours = this.operatingHours.find(hour => hour.day === day);
  if (!todayHours) return false;
  
  const [openHour, openMinute] = todayHours.openingTime.split(':').map(Number);
  const [closeHour, closeMinute] = todayHours.closingTime.split(':').map(Number);
  
  const openTime = openHour * 100 + openMinute;
  const closeTime = closeHour * 100 + closeMinute;
  
  return currentTime >= openTime && currentTime <= closeTime;
};

const Restaurant = mongoose.model('Restaurant', restaurantSchema);

module.exports = Restaurant;
