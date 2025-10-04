const mongoose = require('mongoose');

const maintenanceRequestSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Maintenance request title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: [true, 'Property is required']
  },
  lease: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lease',
    required: [true, 'Lease is required']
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
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'plumbing', 'electrical', 'hvac', 'appliance', 'structural', 
      'pest_control', 'cleaning', 'security', 'other'
    ]
  },
  priority: {
    type: String,
    required: [true, 'Priority is required'],
    enum: ['low', 'medium', 'high', 'emergency'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'cancelled', 'rejected'],
    default: 'pending'
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true,
    maxlength: [200, 'Location cannot exceed 200 characters']
  },
  estimatedCost: {
    amount: {
      type: Number,
      min: [0, 'Estimated cost cannot be negative']
    },
    currency: {
      type: String,
      default: 'PHP',
      enum: ['PHP', 'USD', 'EUR', 'GBP', 'CAD']
    }
  },
  actualCost: {
    amount: {
      type: Number,
      min: [0, 'Actual cost cannot be negative']
    },
    currency: {
      type: String,
      default: 'PHP',
      enum: ['PHP', 'USD', 'EUR', 'GBP', 'CAD']
    }
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    caption: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  documents: [{
    filename: String,
    originalName: String,
    path: String,
    size: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  contractor: {
    name: String,
    contact: String,
    license: String,
    notes: String
  },
  scheduledDate: Date,
  completedDate: Date,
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
  contractorNotes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Contractor notes cannot exceed 1000 characters']
  },
  isUrgent: {
    type: Boolean,
    default: false
  },
  requiresEntry: {
    type: Boolean,
    default: false
  },
  entryInstructions: {
    type: String,
    trim: true,
    maxlength: [500, 'Entry instructions cannot exceed 500 characters']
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
  tenantSatisfaction: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: [1000, 'Feedback cannot exceed 1000 characters']
    },
    submittedAt: Date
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
maintenanceRequestSchema.index({ property: 1 });
maintenanceRequestSchema.index({ lease: 1 });
maintenanceRequestSchema.index({ tenant: 1 });
maintenanceRequestSchema.index({ landlord: 1 });
maintenanceRequestSchema.index({ status: 1 });
maintenanceRequestSchema.index({ priority: 1 });
maintenanceRequestSchema.index({ category: 1 });
maintenanceRequestSchema.index({ createdAt: -1 });
maintenanceRequestSchema.index({ scheduledDate: 1 });

// Virtual for days since request
maintenanceRequestSchema.virtual('daysSinceRequest').get(function() {
  const now = new Date();
  const diffTime = Math.abs(now - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for days since scheduled
maintenanceRequestSchema.virtual('daysSinceScheduled').get(function() {
  if (!this.scheduledDate) return null;
  const now = new Date();
  const diffTime = Math.abs(now - this.scheduledDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for priority color
maintenanceRequestSchema.virtual('priorityColor').get(function() {
  const colors = {
    low: 'green',
    medium: 'yellow',
    high: 'orange',
    emergency: 'red'
  };
  return colors[this.priority] || 'gray';
});

// Virtual for status color
maintenanceRequestSchema.virtual('statusColor').get(function() {
  const colors = {
    pending: 'yellow',
    in_progress: 'blue',
    completed: 'green',
    cancelled: 'gray',
    rejected: 'red'
  };
  return colors[this.status] || 'gray';
});

// Ensure virtual fields are serialized
maintenanceRequestSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

// Pre-save middleware to validate dates
maintenanceRequestSchema.pre('save', function(next) {
  if (this.scheduledDate && this.completedDate && this.scheduledDate > this.completedDate) {
    return next(new Error('Completed date cannot be before scheduled date'));
  }
  next();
});

// Static method to get requests by status
maintenanceRequestSchema.statics.getByStatus = function(status) {
  return this.find({ status, isActive: true }).populate('property tenant landlord lease');
};

// Static method to get urgent requests
maintenanceRequestSchema.statics.getUrgentRequests = function() {
  return this.find({ 
    isUrgent: true, 
    status: { $in: ['pending', 'in_progress'] },
    isActive: true 
  }).populate('property tenant landlord lease');
};

// Static method to get overdue requests
maintenanceRequestSchema.statics.getOverdueRequests = function() {
  const now = new Date();
  return this.find({
    scheduledDate: { $lt: now },
    status: { $in: ['pending', 'in_progress'] },
    isActive: true
  }).populate('property tenant landlord lease');
};

// Instance method to check if request is overdue
maintenanceRequestSchema.methods.isOverdue = function() {
  if (!this.scheduledDate) return false;
  return new Date() > this.scheduledDate && ['pending', 'in_progress'].includes(this.status);
};

// Instance method to check if request is currently urgent
maintenanceRequestSchema.methods.isCurrentlyUrgent = function() {
  return this.priority === 'emergency' || this.isUrgent;
};

// Instance method to calculate total cost
maintenanceRequestSchema.methods.getTotalCost = function() {
  return this.actualCost?.amount || this.estimatedCost?.amount || 0;
};

// Instance method to get primary image
maintenanceRequestSchema.methods.getPrimaryImage = function() {
  return this.images && this.images.length > 0 ? this.images[0] : null;
};

module.exports = mongoose.model('MaintenanceRequest', maintenanceRequestSchema);
