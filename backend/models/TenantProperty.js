const mongoose = require('mongoose');

const tenantPropertySchema = new mongoose.Schema({
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: [true, 'Property is required']
  },
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Tenant is required']
  },
  landlord: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Landlord is required']
  },
  prospectTenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProspectTenant',
    required: [true, 'Prospect tenant reference is required']
  },
  leaseStartDate: {
    type: Date,
    required: [true, 'Lease start date is required']
  },
  leaseEndDate: {
    type: Date,
    required: [true, 'Lease end date is required']
  },
  monthlyRent: {
    type: Number,
    required: [true, 'Monthly rent is required'],
    min: [0, 'Monthly rent cannot be negative']
  },
  securityDeposit: {
    type: Number,
    required: [true, 'Security deposit is required'],
    min: [0, 'Security deposit cannot be negative']
  },
  status: {
    type: String,
    enum: ['active', 'terminated', 'expired'],
    default: 'active'
  },
  terminationDate: {
    type: Date
  },
  terminationReason: {
    type: String
  },
  screeningScore: {
    type: Number,
    min: 0,
    max: 100
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
tenantPropertySchema.index({ property: 1, tenant: 1 });
tenantPropertySchema.index({ landlord: 1, status: 1 });
tenantPropertySchema.index({ property: 1, status: 1 });

// Virtual for lease duration in months
tenantPropertySchema.virtual('leaseDuration').get(function() {
  if (this.leaseStartDate && this.leaseEndDate) {
    const diffTime = Math.abs(this.leaseEndDate - this.leaseStartDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30)); // Approximate months
  }
  return null;
});

// Virtual for is active
tenantPropertySchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

module.exports = mongoose.model('TenantProperty', tenantPropertySchema);
