const mongoose = require('mongoose');
const { Schema } = mongoose;

const menuItemSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  isVegetarian: {
    type: Boolean,
    default: false
  },
  isVegan: {
    type: Boolean,
    default: false
  },
  isGlutenFree: {
    type: Boolean,
    default: false
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  imageUrl: {
    type: String,
    default: ''
  },
  preparationTime: {
    type: Number, // in minutes
    default: 15
  },
  restaurant: {
    type: Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
    index: true
  },
  addOns: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  }],
  dietaryInfo: {
    calories: Number,
    protein: Number, // in grams
    carbs: Number,   // in grams
    fat: Number      // in grams
  },
  customizations: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    options: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      price: {
        type: Number,
        default: 0
      }
    }],
    isRequired: {
      type: Boolean,
      default: false
    },
    minSelections: {
      type: Number,
      default: 0
    },
    maxSelections: {
      type: Number
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Text index for search
menuItemSchema.index({
  name: 'text',
  description: 'text',
  category: 'text'
}, {
  weights: {
    name: 10,
    category: 5,
    description: 1
  }
});

// Compound index for restaurant and availability
menuItemSchema.index({ restaurant: 1, isAvailable: 1 });

const MenuItem = mongoose.model('MenuItem', menuItemSchema);

// Menu model (optional, could be used for menu categories)
const menuCategorySchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  restaurant: {
    type: Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
    index: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  displayOrder: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

const MenuCategory = mongoose.model('MenuCategory', menuCategorySchema);

module.exports = { MenuItem, MenuCategory };
