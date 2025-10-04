const mongoose = require('mongoose');

const behaviorAnalysisSchema = new mongoose.Schema({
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
  lease: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lease',
    required: true
  },
  analysisPeriod: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  },
  behaviorMetrics: {
    paymentTimeliness: {
      score: { type: Number, min: 0, max: 100 },
      onTimePayments: Number,
      latePayments: Number,
      missedPayments: Number,
      averageDelayDays: Number
    },
    communication: {
      score: { type: Number, min: 0, max: 100 },
      responseTime: Number, // Average response time in hours
      responseQuality: { type: Number, min: 1, max: 5 },
      proactiveCommunication: Number,
      complaintCount: Number
    },
    propertyMaintenance: {
      score: { type: Number, min: 0, max: 100 },
      maintenanceRequests: Number,
      emergencyRequests: Number,
      damageReports: Number,
      propertyCareScore: { type: Number, min: 1, max: 5 }
    },
    compliance: {
      score: { type: Number, min: 0, max: 100 },
      leaseViolations: Number,
      noiseComplaints: Number,
      parkingViolations: Number,
      petPolicyViolations: Number
    },
    communityInteraction: {
      score: { type: Number, min: 0, max: 100 },
      neighborComplaints: Number,
      communityEventParticipation: Number,
      helpfulnessRating: { type: Number, min: 1, max: 5 }
    }
  },
  aiInsights: {
    overallBehaviorScore: { type: Number, min: 0, max: 100 },
    riskLevel: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    behaviorTrends: [{
      metric: String,
      trend: { type: String, enum: ['improving', 'stable', 'declining'] },
      confidence: Number
    }],
    predictiveAlerts: [{
      type: String,
      message: String,
      severity: { type: String, enum: ['low', 'medium', 'high'] },
      predictedDate: Date
    }],
    recommendations: [String]
  },
  reports: [{
    reportType: { type: String, enum: ['monthly', 'quarterly', 'yearly', 'custom'] },
    generatedAt: { type: Date, default: Date.now },
    dataPoints: [{
      date: Date,
      metrics: {
        paymentTimeliness: Number,
        communication: Number,
        propertyMaintenance: Number,
        compliance: Number,
        communityInteraction: Number
      }
    }]
  }],
  status: {
    type: String,
    enum: ['active', 'completed', 'suspended'],
    default: 'active'
  },
  lastUpdated: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Indexes for better performance
behaviorAnalysisSchema.index({ landlord: 1, status: 1 });
behaviorAnalysisSchema.index({ tenant: 1 });
behaviorAnalysisSchema.index({ property: 1 });
behaviorAnalysisSchema.index({ lease: 1 });
behaviorAnalysisSchema.index({ 'analysisPeriod.startDate': 1, 'analysisPeriod.endDate': 1 });

module.exports = mongoose.model('BehaviorAnalysis', behaviorAnalysisSchema);

