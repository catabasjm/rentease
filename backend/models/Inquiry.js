const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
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
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: [200, 'Subject cannot exceed 200 characters']
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true,
    maxlength: [2000, 'Message cannot exceed 2000 characters']
  },
  inquiryType: {
    type: String,
    required: [true, 'Inquiry type is required'],
    enum: [
      'rental_application', 'viewing_request', 'rental_inquiry',
      'availability_check', 'rental_terms', 'property_details', 'other'
    ],
    default: 'rental_application'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'responded', 'rejected', 'closed', 'cancelled'],
    default: 'pending'
  },
  preferredContactMethod: {
    type: String,
    enum: ['email', 'phone', 'in_person', 'any'],
    default: 'email'
  },
  preferredContactTime: {
    type: String,
    enum: ['morning', 'afternoon', 'evening', 'any'],
    default: 'any'
  },
  requestedViewingDate: {
    type: Date
  },
  requestedViewingTime: {
    type: String
  },
  isUrgent: {
    type: Boolean,
    default: false
  },
  attachments: [{
    filename: String,
    originalName: String,
    path: String,
    size: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  responses: [{
    responder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: [2000, 'Response message cannot exceed 2000 characters']
    },
    attachments: [{
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      uploadedAt: {
        type: Date,
        default: Date.now
      }
    }],
    isInternal: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  lastResponseAt: {
    type: Date
  },
  tenantNotes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Tenant notes cannot exceed 1000 characters']
  },
  landlordNotes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Landlord notes cannot exceed 1000 characters']
  },
  // Tenant screening data collected during inquiry creation
  screeningData: {
    creditScore: { 
      type: Number, 
      min: [300, 'Credit score must be at least 300'], 
      max: [850, 'Credit score cannot exceed 850'] 
    },
    annualIncome: { 
      type: Number, 
      min: [0, 'Annual income cannot be negative'] 
    },
    employmentStatus: { 
      type: String, 
      enum: ['employed', 'self_employed', 'unemployed', 'student', 'retired'] 
    },
    employmentDetails: { 
      type: String, 
      trim: true,
      maxlength: [500, 'Employment details cannot exceed 500 characters']
    },
    references: [{
      name: { type: String, required: true, trim: true },
      contact: { type: String, required: true, trim: true },
      relationship: { type: String, required: true, trim: true }
    }],
    backgroundCheck: {
      hasCriminalRecord: { type: Boolean, default: false },
      hasEvictionHistory: { type: Boolean, default: false },
      details: { type: String, trim: true }
    },
    additionalInfo: { 
      type: String, 
      trim: true,
      maxlength: [1000, 'Additional information cannot exceed 1000 characters']
    },
    overallScore: { 
      type: Number, 
      min: [0, 'Overall score cannot be negative'], 
      max: [100, 'Overall score cannot exceed 100'] 
    }
  },
  isReadByTenant: {
    type: Boolean,
    default: true
  },
  isReadByLandlord: {
    type: Boolean,
    default: false
  },
  readAt: {
    tenant: Date,
    landlord: Date
  },
  followUpRequired: {
    type: Boolean,
    default: false
  },
  followUpDate: Date,
  followUpNotes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Follow-up notes cannot exceed 1000 characters']
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot exceed 50 characters']
  }],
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
inquirySchema.index({ property: 1 });
inquirySchema.index({ tenant: 1 });
inquirySchema.index({ landlord: 1 });
inquirySchema.index({ status: 1 });
inquirySchema.index({ inquiryType: 1 });
inquirySchema.index({ priority: 1 });
inquirySchema.index({ createdAt: -1 });
inquirySchema.index({ lastResponseAt: -1 });

// Virtual for days since inquiry
inquirySchema.virtual('daysSinceInquiry').get(function() {
  const now = new Date();
  const diffTime = Math.abs(now - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for days since last response
inquirySchema.virtual('daysSinceLastResponse').get(function() {
  if (!this.lastResponseAt) return null;
  const now = new Date();
  const diffTime = Math.abs(now - this.lastResponseAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for priority color
inquirySchema.virtual('priorityColor').get(function() {
  const colors = {
    low: 'green',
    medium: 'yellow',
    high: 'orange',
    urgent: 'red'
  };
  return colors[this.priority] || 'gray';
});

// Virtual for status color
inquirySchema.virtual('statusColor').get(function() {
  const colors = {
    pending: 'yellow',
    in_progress: 'blue',
    responded: 'green',
    closed: 'gray',
    cancelled: 'red'
  };
  return colors[this.status] || 'gray';
});

// Virtual for unread count
inquirySchema.virtual('unreadCount').get(function() {
  let count = 0;
  if (!this.isReadByTenant) count++;
  if (!this.isReadByLandlord) count++;
  return count;
});

// Ensure virtual fields are serialized
inquirySchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

// Pre-save middleware to update lastResponseAt
inquirySchema.pre('save', function(next) {
  if (this.responses && this.responses.length > 0) {
    const lastResponse = this.responses[this.responses.length - 1];
    this.lastResponseAt = lastResponse.createdAt;
  }
  next();
});

// Static method to get inquiries by status
inquirySchema.statics.getByStatus = function(status) {
  return this.find({ status, isActive: true }).populate('property tenant landlord');
};

// Static method to get urgent inquiries
inquirySchema.statics.getUrgentInquiries = function() {
  return this.find({ 
    isUrgent: true, 
    status: { $in: ['pending', 'in_progress'] },
    isActive: true 
  }).populate('property tenant landlord');
};

// Static method to get overdue inquiries
inquirySchema.statics.getOverdueInquiries = function() {
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  
  return this.find({
    createdAt: { $lt: threeDaysAgo },
    status: { $in: ['pending', 'in_progress'] },
    isActive: true
  }).populate('property tenant landlord');
};

// Instance method to check if inquiry is overdue
inquirySchema.methods.isOverdue = function() {
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  return this.createdAt < threeDaysAgo && ['pending', 'in_progress'].includes(this.status);
};

// Instance method to check if inquiry is urgent
inquirySchema.methods.isCurrentlyUrgent = function() {
  return this.priority === 'urgent' || this.isUrgent;
};

// Instance method to get latest response
inquirySchema.methods.getLatestResponse = function() {
  return this.responses && this.responses.length > 0 
    ? this.responses[this.responses.length - 1] 
    : null;
};

// Instance method to mark as read
inquirySchema.methods.markAsRead = function(userId, userRole) {
  if (userRole === 'tenant') {
    this.isReadByTenant = true;
    this.readAt.tenant = new Date();
  } else if (userRole === 'landlord') {
    this.isReadByLandlord = true;
    this.readAt.landlord = new Date();
  }
  return this.save();
};

// Instance method to add response
inquirySchema.methods.addResponse = function(responseData) {
  this.responses.push(responseData);
  this.lastResponseAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Inquiry', inquirySchema);
