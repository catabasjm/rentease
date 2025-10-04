const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Property title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Property description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  propertyType: {
    type: String,
    required: [true, 'Property type is required'],
    enum: ['apartment', 'house', 'condo', 'townhouse', 'studio', 'duplex', 'other']
  },
  listingType: {
    type: String,
    required: [true, 'Listing type is required'],
    enum: ['rent'],
    default: 'rent'
  },
  rentAmount: {
    type: Number,
    required: [true, 'Monthly rent amount is required'],
    min: [0, 'Rent amount cannot be negative']
  },
  currency: {
    type: String,
    default: 'PHP',
    enum: ['PHP', 'USD', 'EUR', 'GBP', 'CAD']
  },
  rentPeriod: {
    type: String,
    enum: ['monthly', 'weekly', 'daily'],
    default: 'monthly'
  },
  address: {
    street: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    barangay: {
      type: String,
      required: [true, 'Barangay is required'],
      trim: true
    },
    zipCode: {
      type: String,
      required: [true, 'ZIP code is required'],
      trim: true
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      default: 'Philippines',
      trim: true
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  propertyDetails: {
    bedrooms: {
      type: Number,
      required: [true, 'Number of bedrooms is required'],
      min: [0, 'Bedrooms cannot be negative']
    },
    bathrooms: {
      type: Number,
      required: [true, 'Number of bathrooms is required'],
      min: [0, 'Bathrooms cannot be negative']
    },
    squareFeet: {
      type: Number,
      min: [0, 'Square feet cannot be negative']
    },
    lotSize: {
      type: Number,
      min: [0, 'Lot size cannot be negative']
    },
    yearBuilt: {
      type: Number,
      min: [1800, 'Year built must be realistic']
    },
    parking: {
      type: String,
      enum: ['none', 'street', 'garage', 'covered', 'uncovered']
    },
    petFriendly: {
      type: Boolean,
      default: false
    },
    furnished: {
      type: Boolean,
      default: false
    },
    utilities: {
      type: [String],
      enum: ['electricity', 'water', 'gas', 'internet', 'cable', 'trash', 'sewer']
    },
    amenities: {
      type: [String],
      enum: [
        'pool', 'gym', 'laundry', 'dishwasher', 'air_conditioning', 'heating',
        'balcony', 'garden', 'fireplace', 'hardwood_floors', 'carpet',
        'elevator', 'doorman', 'security', 'parking', 'storage'
      ]
    }
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    caption: String,
    isPrimary: {
      type: Boolean,
      default: false
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  landlord: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Landlord is required']
  },
  status: {
    type: String,
    enum: ['draft', 'pending_approval', 'approved', 'rejected', 'unlisted', 'rented', 'sold'],
    default: 'draft'
  },
  availability: {
    type: String,
    enum: ['available', 'unavailable', 'pending'],
    default: 'available'
  },
  listingDate: {
    type: Date,
    default: Date.now
  },
  approvedAt: Date,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectionReason: String,
  views: {
    type: Number,
    default: 0
  },
  favorites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  featured: {
    type: Boolean,
    default: false
  },
  tags: [String],
  contactInfo: {
    showPhone: {
      type: Boolean,
      default: true
    },
    showEmail: {
      type: Boolean,
      default: true
    },
    customMessage: String
  }
}, {
  timestamps: true
});

// Indexes for better query performance
propertySchema.index({ landlord: 1 });
propertySchema.index({ status: 1 });
propertySchema.index({ propertyType: 1 });
propertySchema.index({ listingType: 1 });
propertySchema.index({ 'address.city': 1, 'address.barangay': 1 });
propertySchema.index({ 'price.amount': 1 });
propertySchema.index({ createdAt: -1 });
propertySchema.index({ featured: 1, status: 1 });

// Virtual for full address
propertySchema.virtual('fullAddress').get(function() {
  if (!this.address) {
    return 'Address not available';
  }
  const { street, barangay, city, zipCode, country } = this.address;
  return `${street || ''}, ${barangay || ''}, ${city || ''} ${zipCode || ''}, ${country || ''}`.replace(/,\s*,/g, ',').replace(/,\s*$/, '');
});

// Virtual for price display
propertySchema.virtual('priceDisplay').get(function() {
  if (!this.price || !this.price.amount) {
    return '₱0';
  }
  const { amount, period } = this.price;
  const currencySymbol = '₱'; // Always use PHP peso symbol for consistency
  const periodText = period === 'monthly' ? '/month' : period === 'weekly' ? '/week' : period === 'daily' ? '/day' : '';
  return `${currencySymbol}${amount.toLocaleString()}${periodText}`;
});

// Ensure virtual fields are serialized
propertySchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

// Pre-save middleware to ensure only one primary image
propertySchema.pre('save', function(next) {
  if (this.images && this.images.length > 0) {
    const primaryImages = this.images.filter(img => img.isPrimary);
    if (primaryImages.length > 1) {
      // Keep only the first primary image
      this.images.forEach((img, index) => {
        if (index > 0 && img.isPrimary) {
          img.isPrimary = false;
        }
      });
    } else if (primaryImages.length === 0) {
      // Set the first image as primary if none is set
      this.images[0].isPrimary = true;
    }
  }
  next();
});

// Static method to get properties by status
propertySchema.statics.getByStatus = function(status) {
  return this.find({ status, isActive: true }).populate('landlord', 'firstName lastName email phone');
};

// Static method to get featured properties
propertySchema.statics.getFeatured = function() {
  return this.find({ 
    featured: true, 
    status: 'approved', 
    isActive: true 
  }).populate('landlord', 'firstName lastName email phone');
};

// Instance method to increment views
propertySchema.methods.incrementViews = function() {
  this.views += 1;
  return this.save();
};

// Instance method to toggle favorite
propertySchema.methods.toggleFavorite = function(userId) {
  const index = this.favorites.indexOf(userId);
  if (index > -1) {
    this.favorites.splice(index, 1);
  } else {
    this.favorites.push(userId);
  }
  return this.save();
};

module.exports = mongoose.model('Property', propertySchema);
