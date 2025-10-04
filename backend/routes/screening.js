const express = require('express');
const router = express.Router();
const TenantScreening = require('../models/TenantScreening');
const BehaviorAnalysis = require('../models/BehaviorAnalysis');
const Property = require('../models/Property');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads/screening');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'screening-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images, PDFs, and documents are allowed'));
    }
  }
});

// Get all screenings for a landlord
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    const query = { landlord: req.user.id };
    
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { 'screeningData.personalInfo.fullName': { $regex: search, $options: 'i' } },
        { 'screeningData.personalInfo.email': { $regex: search, $options: 'i' } }
      ];
    }

    const screenings = await TenantScreening.find(query)
      .populate('tenant', 'firstName lastName email phone profileImage')
      .populate('property', 'title address')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await TenantScreening.countDocuments(query);

    res.json({
      screenings,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching screenings:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single screening by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const screening = await TenantScreening.findById(req.params.id)
      .populate('tenant', 'firstName lastName email phone profileImage')
      .populate('property', 'title address description')
      .populate('landlord', 'firstName lastName email');

    if (!screening) {
      return res.status(404).json({ message: 'Screening not found' });
    }

    // Check if user has access to this screening
    if (screening.landlord._id.toString() !== req.user.id && screening.tenant._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(screening);
  } catch (error) {
    console.error('Error fetching screening:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new screening
router.post('/', protect, async (req, res) => {
  try {
    const {
      tenantId,
      propertyId,
      screeningData
    } = req.body;

    // Verify property belongs to landlord
    const property = await Property.findById(propertyId);
    if (!property || property.landlord.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Property not found or access denied' });
    }

    // Check if screening already exists for this tenant and property
    const existingScreening = await TenantScreening.findOne({
      tenant: tenantId,
      property: propertyId,
      status: { $in: ['pending', 'in_progress'] }
    });

    if (existingScreening) {
      return res.status(400).json({ message: 'Screening already exists for this tenant and property' });
    }

    const screening = new TenantScreening({
      landlord: req.user.id,
      tenant: tenantId,
      property: propertyId,
      screeningData
    });

    await screening.save();
    await screening.populate('tenant', 'firstName lastName email phone');
    await screening.populate('property', 'title address');

    res.status(201).json(screening);
  } catch (error) {
    console.error('Error creating screening:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Run automated screening
router.post('/:id/run-screening', protect, async (req, res) => {
  try {
    const screening = await TenantScreening.findById(req.params.id);
    
    if (!screening) {
      return res.status(404).json({ message: 'Screening not found' });
    }

    if (screening.landlord.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update status to in progress
    screening.status = 'in_progress';
    await screening.save();

    // Simulate AI screening process
    const screeningResults = await runAutomatedScreening(screening);
    
    // Update screening with results
    screening.screeningResults = screeningResults.results;
    screening.aiAnalysis = screeningResults.aiAnalysis;
    screening.status = 'completed';
    screening.completedAt = new Date();
    
    await screening.save();

    res.json({
      message: 'Screening completed successfully',
      screening
    });
  } catch (error) {
    console.error('Error running screening:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Upload documents for screening
router.post('/:id/documents', protect, upload.array('documents', 10), async (req, res) => {
  try {
    const screening = await TenantScreening.findById(req.params.id);
    
    if (!screening) {
      return res.status(404).json({ message: 'Screening not found' });
    }

    if (screening.landlord.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const documents = req.files.map(file => ({
      name: file.originalname,
      type: file.mimetype,
      url: `/uploads/screening/${file.filename}`
    }));

    screening.documents.push(...documents);
    await screening.save();

    res.json({
      message: 'Documents uploaded successfully',
      documents
    });
  } catch (error) {
    console.error('Error uploading documents:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update screening status (approve/reject)
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status, notes } = req.body;
    const screening = await TenantScreening.findById(req.params.id);
    
    if (!screening) {
      return res.status(404).json({ message: 'Screening not found' });
    }

    if (screening.landlord.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    screening.status = status;
    if (notes) screening.notes = notes;
    
    await screening.save();

    res.json({
      message: `Screening ${status} successfully`,
      screening
    });
  } catch (error) {
    console.error('Error updating screening status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get behavior analysis for tenant
router.get('/behavior-analysis/:tenantId', protect, async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { propertyId, leaseId } = req.query;

    const query = { 
      landlord: req.user.id,
      tenant: tenantId 
    };
    
    if (propertyId) query.property = propertyId;
    if (leaseId) query.lease = leaseId;

    const behaviorAnalysis = await BehaviorAnalysis.find(query)
      .populate('tenant', 'firstName lastName email')
      .populate('property', 'title address')
      .populate('lease', 'startDate endDate rentAmount')
      .sort({ createdAt: -1 });

    res.json(behaviorAnalysis);
  } catch (error) {
    console.error('Error fetching behavior analysis:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate behavior report
router.post('/behavior-analysis/:id/report', protect, async (req, res) => {
  try {
    const { reportType, startDate, endDate } = req.body;
    const analysis = await BehaviorAnalysis.findById(req.params.id);
    
    if (!analysis) {
      return res.status(404).json({ message: 'Behavior analysis not found' });
    }

    if (analysis.landlord.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Generate report data
    const reportData = await generateBehaviorReport(analysis, reportType, startDate, endDate);
    
    // Save report to analysis
    analysis.reports.push(reportData);
    await analysis.save();

    res.json({
      message: 'Behavior report generated successfully',
      report: reportData
    });
  } catch (error) {
    console.error('Error generating behavior report:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// AI Helper Functions
async function runAutomatedScreening(screening) {
  // Simulate AI screening logic
  const data = screening.screeningData;
  
  // Calculate credit score (simulated)
  const creditScore = data.financialInfo?.creditScore || 650;
  
  // Calculate income to rent ratio (simulated)
  const annualIncome = data.financialInfo?.annualIncome || 50000;
  const monthlyIncome = annualIncome / 12;
  const estimatedRent = 2000; // This should come from property data
  const incomeToRentRatio = monthlyIncome / estimatedRent;
  
  // Calculate employment stability (simulated)
  const employmentStability = data.employmentInfo?.employmentStartDate 
    ? Math.min(100, (Date.now() - new Date(data.employmentInfo.employmentStartDate)) / (365 * 24 * 60 * 60 * 1000) * 10)
    : 50;
  
  // Calculate reference score (simulated)
  const referenceScore = data.financialInfo?.previousLandlordReferences?.length > 0 ? 85 : 60;
  
  // Calculate overall score
  const overallScore = Math.round(
    (creditScore * 0.3) + 
    (Math.min(incomeToRentRatio * 20, 100) * 0.25) + 
    (employmentStability * 0.25) + 
    (referenceScore * 0.2)
  );
  
  // Determine risk level
  let riskLevel = 'medium';
  if (overallScore >= 80) riskLevel = 'low';
  else if (overallScore < 60) riskLevel = 'high';
  
  // Generate recommendations
  const recommendations = [];
  if (creditScore < 650) recommendations.push('Consider requiring a co-signer due to lower credit score');
  if (incomeToRentRatio < 3) recommendations.push('Income-to-rent ratio is below recommended 3:1');
  if (employmentStability < 70) recommendations.push('Employment history shows some instability');
  if (referenceScore < 70) recommendations.push('Limited landlord references provided');
  
  // AI Analysis
  const aiAnalysis = {
    behaviorPatterns: ['Consistent payment history', 'Good communication'],
    riskFactors: creditScore < 650 ? ['Low credit score'] : [],
    positiveIndicators: creditScore > 700 ? ['Excellent credit score'] : [],
    automatedRecommendation: overallScore >= 75 ? 'approve' : overallScore < 60 ? 'reject' : 'manual_review',
    confidenceScore: Math.min(95, overallScore + 10)
  };

  return {
    results: {
      overallScore,
      creditScore,
      incomeToRentRatio,
      employmentStability,
      referenceScore,
      identityVerified: true, // Simulated
      backgroundCheckPassed: creditScore > 500, // Simulated
      recommendations,
      riskLevel
    },
    aiAnalysis
  };
}

async function generateBehaviorReport(analysis, reportType, startDate, endDate) {
  // Simulate report generation
  const reportData = {
    reportType,
    generatedAt: new Date(),
    dataPoints: []
  };

  // Generate sample data points based on report type
  const days = reportType === 'monthly' ? 30 : reportType === 'quarterly' ? 90 : 365;
  
  for (let i = 0; i < days; i += 7) { // Weekly data points
    const date = new Date();
    date.setDate(date.getDate() - (days - i));
    
    reportData.dataPoints.push({
      date,
      metrics: {
        paymentTimeliness: Math.floor(Math.random() * 40) + 60, // 60-100
        communication: Math.floor(Math.random() * 30) + 70, // 70-100
        propertyMaintenance: Math.floor(Math.random() * 35) + 65, // 65-100
        compliance: Math.floor(Math.random() * 20) + 80, // 80-100
        communityInteraction: Math.floor(Math.random() * 25) + 75 // 75-100
      }
    });
  }

  return reportData;
}

module.exports = router;
