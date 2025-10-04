const mongoose = require('mongoose');

const leaseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Lease title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: [true, 'Property is required']
  },
  landlord: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Landlord is required']
  },
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Tenant is required']
  },
  leaseType: {
    type: String,
    required: [true, 'Lease type is required'],
    enum: ['fixed_term', 'month_to_month', 'week_to_week', 'custom']
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  rentAmount: {
    type: Number,
    required: [true, 'Rent amount is required'],
    min: [0, 'Rent amount cannot be negative']
  },
  rentCurrency: {
    type: String,
    default: 'PHP',
    enum: ['PHP', 'USD', 'EUR', 'GBP', 'CAD']
  },
  rentPeriod: {
    type: String,
    required: [true, 'Rent period is required'],
    enum: ['monthly', 'weekly', 'daily', 'yearly']
  },
  securityDeposit: {
    amount: {
      type: Number,
      default: 0,
      min: [0, 'Security deposit cannot be negative']
    },
    currency: {
      type: String,
      default: 'PHP',
      enum: ['PHP', 'USD', 'EUR', 'GBP', 'CAD']
    }
  },
  utilities: {
    included: [{
      type: String,
      enum: ['electricity', 'water', 'gas', 'internet', 'cable', 'trash', 'sewer', 'heating', 'cooling']
    }],
    tenantResponsible: [{
      type: String,
      enum: ['electricity', 'water', 'gas', 'internet', 'cable', 'trash', 'sewer', 'heating', 'cooling']
    }]
  },
  leaseTerms: {
    lateFee: {
      amount: {
        type: Number,
        default: 0,
        min: [0, 'Late fee cannot be negative']
      },
      gracePeriod: {
        type: Number,
        default: 5,
        min: [0, 'Grace period cannot be negative']
      }
    },
    petPolicy: {
      allowed: {
        type: Boolean,
        default: false
      },
      petDeposit: {
        type: Number,
        default: 0,
        min: [0, 'Pet deposit cannot be negative']
      },
      petRent: {
        type: Number,
        default: 0,
        min: [0, 'Pet rent cannot be negative']
      },
      restrictions: {
        type: String,
        trim: true
      }
    },
    smokingPolicy: {
      allowed: {
        type: Boolean,
        default: false
      },
      restrictions: {
        type: String,
        trim: true
      }
    },
    maintenance: {
      tenantResponsible: [{
        type: String,
        enum: ['minor_repairs', 'yard_maintenance', 'snow_removal', 'cleaning', 'pest_control']
      }],
      landlordResponsible: [{
        type: String,
        enum: ['major_repairs', 'appliance_repair', 'structural_issues', 'plumbing', 'electrical', 'hvac']
      }]
    },
    termination: {
      noticePeriod: {
        type: Number,
        default: 30,
        min: [0, 'Notice period cannot be negative']
      },
      earlyTerminationFee: {
        type: Number,
        default: 0,
        min: [0, 'Early termination fee cannot be negative']
      }
    }
  },
  leaseFile: {
    filename: String,
    originalName: String,
    path: String,
    size: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  },
  status: {
    type: String,
    enum: ['draft', 'pending_tenant_approval', 'pending_landlord_approval', 'active', 'expired', 'terminated', 'cancelled'],
    default: 'draft'
  },
  signedBy: {
    landlord: {
      signed: {
        type: Boolean,
        default: false
      },
      signedAt: Date,
      signature: String
    },
    tenant: {
      signed: {
        type: Boolean,
        default: false
      },
      signedAt: Date,
      signature: String
    }
  },
  renewalOptions: {
    autoRenew: {
      type: Boolean,
      default: false
    },
    renewalPeriod: {
      type: String,
      enum: ['monthly', 'quarterly', 'yearly']
    },
    rentIncrease: {
      type: Number,
      default: 0,
      min: [0, 'Rent increase cannot be negative']
    }
  },
  specialConditions: [{
    type: String,
    trim: true
  }],
  notes: {
    type: String,
    trim: true,
    maxlength: [2000, 'Notes cannot exceed 2000 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
leaseSchema.index({ property: 1 });
leaseSchema.index({ landlord: 1 });
leaseSchema.index({ tenant: 1 });
leaseSchema.index({ status: 1 });
leaseSchema.index({ startDate: 1, endDate: 1 });
leaseSchema.index({ createdAt: -1 });

// Virtual for lease duration in days
leaseSchema.virtual('duration').get(function() {
  if (this.startDate && this.endDate) {
    const diffTime = Math.abs(this.endDate - this.startDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
});

// Virtual for lease duration in months
leaseSchema.virtual('durationMonths').get(function() {
  if (this.startDate && this.endDate) {
    const start = new Date(this.startDate);
    const end = new Date(this.endDate);
    return (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  }
  return 0;
});

// Virtual for days remaining
leaseSchema.virtual('daysRemaining').get(function() {
  if (this.endDate) {
    const now = new Date();
    const diffTime = this.endDate - now;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
});

// Virtual for total rent amount
leaseSchema.virtual('totalRentAmount').get(function() {
  if (this.rentAmount && this.durationMonths) {
    return this.rentAmount * this.durationMonths;
  }
  return this.rentAmount || 0;
});

// Ensure virtual fields are serialized
leaseSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

// Pre-save middleware to validate dates
leaseSchema.pre('save', function(next) {
  if (this.startDate && this.endDate && this.startDate >= this.endDate) {
    return next(new Error('End date must be after start date'));
  }
  next();
});

// Static method to get active leases
leaseSchema.statics.getActiveLeases = function() {
  return this.find({ 
    status: 'active', 
    isActive: true,
    endDate: { $gte: new Date() }
  }).populate('property landlord tenant');
};

// Static method to get expiring leases
leaseSchema.statics.getExpiringLeases = function(days = 30) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    status: 'active',
    isActive: true,
    endDate: { 
      $gte: new Date(),
      $lte: futureDate
    }
  }).populate('property landlord tenant');
};

// Instance method to check if lease is currently active
leaseSchema.methods.isCurrentlyActive = function() {
  const now = new Date();
  return this.status === 'active' && 
         this.isActive && 
         this.startDate <= now && 
         this.endDate >= now;
};

// Instance method to check if lease is expiring soon
leaseSchema.methods.isExpiringSoon = function(days = 30) {
  if (!this.isCurrentlyActive()) return false;
  
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.endDate <= futureDate;
};

// Instance method to calculate total amount due
leaseSchema.methods.calculateTotalDue = function(includeDeposits = true) {
  let total = this.rentAmount || 0;
  
  if (includeDeposits) {
    total += this.securityDeposit?.amount || 0;
    total += this.leaseTerms?.petPolicy?.petDeposit || 0;
  }
  
  return total;
};

module.exports = mongoose.model('Lease', leaseSchema);
