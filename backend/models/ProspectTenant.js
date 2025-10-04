const mongoose = require('mongoose');

const prospectTenantSchema = new mongoose.Schema({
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
  inquiry: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inquiry',
    required: [true, 'Inquiry is required']
  },
  status: {
    type: String,
    enum: ['prospect', 'screened', 'approved', 'rejected'],
    default: 'prospect'
  },
  screeningResults: {
    creditScore: {
      type: Number,
      min: 300,
      max: 850
    },
    income: {
      type: Number,
      min: 0
    },
    employmentStatus: {
      type: String,
      enum: ['employed', 'self_employed', 'unemployed', 'student', 'retired']
    },
    references: [{
      name: String,
      relationship: String,
      contact: String,
      rating: {
        type: Number,
        min: 1,
        max: 5
      }
    }],
    backgroundCheck: {
      passed: Boolean,
      details: String
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  screeningDate: {
    type: Date
  },
  approvedDate: {
    type: Date
  },
  rejectionReason: {
    type: String
  },
  isWalkIn: {
    type: Boolean,
    default: false
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  invitedAt: {
    type: Date
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
prospectTenantSchema.index({ property: 1, tenant: 1 });
prospectTenantSchema.index({ landlord: 1, status: 1 });
prospectTenantSchema.index({ property: 1, status: 1 });

// Virtual for screening completion
prospectTenantSchema.virtual('isScreened').get(function() {
  return this.status === 'screened' || this.status === 'approved' || this.status === 'rejected';
});

// Virtual for is approved
prospectTenantSchema.virtual('isApproved').get(function() {
  return this.status === 'approved';
});

module.exports = mongoose.model('ProspectTenant', prospectTenantSchema);
