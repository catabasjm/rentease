const mongoose = require('mongoose');

const tenantScreeningSchema = new mongoose.Schema({
  landlord: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  screeningData: {
    personalInfo: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      dateOfBirth: { type: Date, required: true },
      ssn: { type: String, required: true },
      address: {
        street: String,
        city: String,
        state: String,
        zipCode: String
      }
    },
    employmentInfo: {
      employer: String,
      position: String,
      salary: Number,
      employmentStartDate: Date,
      employerContact: String
    },
    financialInfo: {
      annualIncome: Number,
      creditScore: Number,
      bankReferences: [String],
      previousLandlordReferences: [{
        name: String,
        phone: String,
        email: String,
        property: String,
        rentAmount: Number,
        leaseStartDate: Date,
        leaseEndDate: Date
      }]
    },
    identityVerification: {
      driversLicense: String, // File path
      passport: String, // File path
      utilityBill: String // File path
    }
  },
  screeningResults: {
    overallScore: { type: Number, min: 0, max: 100 },
    creditScore: Number,
    incomeToRentRatio: Number,
    employmentStability: Number,
    referenceScore: Number,
    identityVerified: { type: Boolean, default: false },
    backgroundCheckPassed: { type: Boolean, default: false },
    recommendations: [String],
    riskLevel: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
  },
  aiAnalysis: {
    behaviorPatterns: [String],
    riskFactors: [String],
    positiveIndicators: [String],
    automatedRecommendation: { type: String, enum: ['approve', 'reject', 'manual_review'], default: 'manual_review' },
    confidenceScore: { type: Number, min: 0, max: 100 }
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'approved', 'rejected'],
    default: 'pending'
  },
  documents: [{
    name: String,
    type: String,
    url: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  screeningDate: { type: Date, default: Date.now },
  completedAt: Date,
  notes: String
}, {
  timestamps: true
});

// Indexes for better performance
tenantScreeningSchema.index({ landlord: 1, status: 1 });
tenantScreeningSchema.index({ tenant: 1 });
tenantScreeningSchema.index({ property: 1 });
tenantScreeningSchema.index({ 'screeningResults.overallScore': -1 });

module.exports = mongoose.model('TenantScreening', tenantScreeningSchema);

