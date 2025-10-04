const express = require('express');
const { body, validationResult } = require('express-validator');
const Inquiry = require('../models/Inquiry');
const Property = require('../models/Property');
const ProspectTenant = require('../models/ProspectTenant');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Helper function to calculate screening score
const calculateScreeningScore = (screeningData, rentAmount) => {
  let score = 0;
  let factors = 0;

  // Credit score (40% weight)
  if (screeningData.creditScore) {
    const creditScore = parseInt(screeningData.creditScore);
    if (creditScore >= 750) score += 40;
    else if (creditScore >= 700) score += 35;
    else if (creditScore >= 650) score += 30;
    else if (creditScore >= 600) score += 20;
    else if (creditScore >= 550) score += 10;
    factors++;
  }

  // Income (30% weight)
  if (screeningData.annualIncome && rentAmount) {
    const income = parseFloat(screeningData.annualIncome);
    const incomeRatio = income / (rentAmount * 12);
    if (incomeRatio >= 3) score += 30;
    else if (incomeRatio >= 2.5) score += 25;
    else if (incomeRatio >= 2) score += 20;
    else if (incomeRatio >= 1.5) score += 15;
    else score += 10;
    factors++;
  }

  // Employment status (20% weight)
  if (screeningData.employmentStatus) {
    switch (screeningData.employmentStatus) {
      case 'employed':
        score += 20;
        break;
      case 'self_employed':
        score += 15;
        break;
      case 'student':
        score += 10;
        break;
      case 'retired':
        score += 15;
        break;
      case 'unemployed':
        score += 5;
        break;
      default:
        score += 5;
        break;
    }
    factors++;
  }

  // Background check (10% weight)
  if (!screeningData.backgroundCheck?.hasCriminalRecord && 
      !screeningData.backgroundCheck?.hasEvictionHistory) {
    score += 10;
    factors++;
  }

  return factors > 0 ? Math.round(score) : 0;
};

// Configure multer for inquiry file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/inquiries/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'inquiry-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit per file
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|webp|pdf|doc|docx|txt/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image and document files are allowed'));
    }
  }
});

// @desc    Get all inquiries for a user
// @route   GET /api/inquiries
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter based on user role
    let filter = {};
    if (req.user.role === 'landlord') {
      filter.landlord = req.user.id;
      // Exclude rejected inquiries for landlords (they don't need to see them after rejection)
      filter.status = { $ne: 'rejected' };
    } else if (req.user.role === 'tenant') {
      filter.tenant = req.user.id;
    } else if (req.user.role === 'admin') {
      // Admin can see all inquiries
    } else {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    // Add filters
    if (req.query.status) filter.status = req.query.status;
    if (req.query.inquiryType) filter.inquiryType = req.query.inquiryType;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.property) filter.property = req.query.property;
    if (req.query.urgent) filter.isUrgent = req.query.urgent === 'true';

    const inquiries = await Inquiry.find(filter)
      .populate('property', 'title address city barangay images')
      .populate('tenant', 'firstName lastName email phone')
      .populate('landlord', 'firstName lastName email phone')
      .populate('responses.responder', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Inquiry.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      data: {
        inquiries,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get inquiries error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get single inquiry
// @route   GET /api/inquiries/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id)
      .populate('property')
      .populate('tenant', 'firstName lastName email phone profileImage')
      .populate('landlord', 'firstName lastName email phone profileImage')
      .populate('responses.responder', 'firstName lastName email profileImage');

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    // Check if user has access to this inquiry
    const hasAccess = req.user.role === 'admin' || 
                     inquiry.landlord._id.toString() === req.user.id || 
                     inquiry.tenant._id.toString() === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    // Check if landlord is trying to access a rejected inquiry
    if (req.user.role === 'landlord' && inquiry.landlord._id.toString() === req.user.id && inquiry.status === 'rejected') {
      return res.status(404).json({
        status: 'error',
        message: 'This inquiry has been rejected and is no longer available for viewing'
      });
    }

    // Mark as read for the current user
    await inquiry.markAsRead(req.user.id, req.user.role);

    res.status(200).json({
      status: 'success',
      data: { inquiry }
    });

  } catch (error) {
    console.error('Get inquiry error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Create new inquiry
// @route   POST /api/inquiries
// @access  Private (Tenant)
router.post('/', upload.array('attachments', 5), [
  body('property').isMongoId().withMessage('Valid property ID is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('inquiryType').isIn(['rental_application', 'viewing_request', 'availability_check', 'rental_terms', 'property_details', 'other']).withMessage('Invalid inquiry type'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  // Screening data validation
  body('screeningData.creditScore').optional().isInt({ min: 300, max: 850 }).withMessage('Credit score must be between 300 and 850'),
  body('screeningData.annualIncome').optional().isFloat({ min: 0 }).withMessage('Annual income must be a positive number'),
  body('screeningData.employmentStatus').optional().isIn(['employed', 'self_employed', 'unemployed', 'student', 'retired']).withMessage('Invalid employment status'),
  body('screeningData.employmentDetails').optional().trim().isLength({ max: 500 }).withMessage('Employment details cannot exceed 500 characters'),
  body('screeningData.additionalInfo').optional().trim().isLength({ max: 1000 }).withMessage('Additional information cannot exceed 1000 characters'),
  body('screeningData.backgroundCheck.hasCriminalRecord').optional().isBoolean().withMessage('Criminal record field must be boolean'),
  body('screeningData.backgroundCheck.hasEvictionHistory').optional().isBoolean().withMessage('Eviction history field must be boolean')
], protect, authorize('tenant'), async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { property } = req.body;

    // Verify property exists
    const propertyDoc = await Property.findById(property);
    if (!propertyDoc) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Check if tenant already has an inquiry for this property
    const existingInquiry = await Inquiry.findOne({
      property: property,
      tenant: req.user.id
    });

    if (existingInquiry) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already submitted an inquiry for this property'
      });
    }

    // Handle attachments if any
    const attachments = req.files ? req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      uploadedAt: new Date()
    })) : [];

    const inquiryData = {
      ...req.body,
      tenant: req.user.id,
      landlord: propertyDoc.landlord,
      createdBy: req.user.id,
      attachments: attachments
    };

    // Calculate overall score if screening data is provided
    if (inquiryData.screeningData && Object.keys(inquiryData.screeningData).length > 0) {
      const score = calculateScreeningScore(inquiryData.screeningData, propertyDoc.rentAmount);
      inquiryData.screeningData.overallScore = score;
    }

    const inquiry = await Inquiry.create(inquiryData);

    // Populate the created inquiry
    await inquiry.populate([
      { path: 'property', select: 'title address city barangay images rentAmount' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' }
    ]);

    res.status(201).json({
      status: 'success',
      message: 'Inquiry submitted successfully',
      data: { inquiry }
    });

  } catch (error) {
    console.error('Create inquiry error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during inquiry creation'
    });
  }
});

// @desc    Update inquiry
// @route   PUT /api/inquiries/:id
// @access  Private (Tenant - own inquiry, Landlord - own property, Admin)
router.put('/:id', [
  body('subject').optional().trim().notEmpty().withMessage('Subject cannot be empty'),
  body('message').optional().trim().notEmpty().withMessage('Message cannot be empty'),
  body('status').optional().isIn(['pending', 'in_progress', 'responded', 'closed', 'cancelled']).withMessage('Invalid status')
], protect, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const inquiry = await Inquiry.findById(req.params.id);

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    // Check if user can edit this inquiry
    const canEdit = req.user.role === 'admin' || 
                   inquiry.landlord.toString() === req.user.id || 
                   (inquiry.tenant.toString() === req.user.id && req.user.role === 'tenant');

    if (!canEdit) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to edit this inquiry'
      });
    }

    // Restrict what tenants can update
    if (req.user.role === 'tenant' && inquiry.tenant.toString() === req.user.id) {
      const allowedFields = ['subject', 'message', 'tenantNotes', 'preferredContactMethod', 'preferredContactTime', 'requestedViewingDate', 'requestedViewingTime'];
      const updateData = {};
      Object.keys(req.body).forEach(key => {
        if (allowedFields.includes(key)) {
          updateData[key] = req.body[key];
        }
      });
      req.body = updateData;
    }

    const updatedInquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay images' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'responses.responder', select: 'firstName lastName email' }
    ]);

    res.status(200).json({
      status: 'success',
      message: 'Inquiry updated successfully',
      data: { inquiry: updatedInquiry }
    });

  } catch (error) {
    console.error('Update inquiry error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during inquiry update'
    });
  }
});

// @desc    Delete inquiry
// @route   DELETE /api/inquiries/:id
// @access  Private (Tenant - own inquiry, Admin)
router.delete('/:id', protect, async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    // Check if user can delete this inquiry
    const canDelete = req.user.role === 'admin' || 
                     (inquiry.tenant.toString() === req.user.id && req.user.role === 'tenant') ||
                     (inquiry.landlord.toString() === req.user.id && req.user.role === 'landlord');

    if (!canDelete) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete this inquiry'
      });
    }

    // Don't allow deletion of inquiries with responses (except for property owners, tenant owners, and admins)
    if (inquiry.responses && inquiry.responses.length > 0 && 
        !(req.user.role === 'admin' || 
          (req.user.role === 'tenant' && inquiry.tenant.toString() === req.user.id) ||
          (req.user.role === 'landlord' && inquiry.landlord.toString() === req.user.id))) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete inquiries that have responses'
      });
    }

    // Delete the inquiry
    await Inquiry.findByIdAndDelete(req.params.id);

    // Also delete any associated prospect tenant record
    try {
      const deletedProspect = await ProspectTenant.findOneAndDelete({ inquiry: req.params.id });
      if (deletedProspect) {
        console.log('Successfully deleted prospect tenant:', deletedProspect._id, 'for inquiry:', req.params.id);
      } else {
        console.log('No prospect tenant found for deleted inquiry:', req.params.id);
      }
    } catch (prospectError) {
      console.error('Error deleting prospect tenant for inquiry:', req.params.id, prospectError);
    }

    res.status(200).json({
      status: 'success',
      message: 'Inquiry deleted successfully'
    });

  } catch (error) {
    console.error('Delete inquiry error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during inquiry deletion'
    });
  }
});

// @desc    Upload inquiry attachments
// @route   POST /api/inquiries/:id/attachments
// @access  Private (Tenant - own inquiry, Landlord - own property, Admin)
router.post('/:id/attachments', protect, upload.array('attachments', 5), async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    // Check if user can upload attachments for this inquiry
    const canUpload = req.user.role === 'admin' || 
                     inquiry.landlord.toString() === req.user.id || 
                     inquiry.tenant.toString() === req.user.id;

    if (!canUpload) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to upload attachments for this inquiry'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No attachments provided'
      });
    }

    const attachments = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      uploadedAt: new Date()
    }));

    inquiry.attachments.push(...attachments);
    await inquiry.save();

    res.status(200).json({
      status: 'success',
      message: 'Attachments uploaded successfully',
      data: { attachments: inquiry.attachments }
    });

  } catch (error) {
    console.error('Upload attachments error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during attachment upload'
    });
  }
});

// @desc    Add response to inquiry
// @route   POST /api/inquiries/:id/responses
// @access  Private (Landlord - own property, Admin)
router.post('/:id/responses', [
  body('message').trim().notEmpty().withMessage('Response message is required'),
  body('isInternal').optional().isBoolean().withMessage('isInternal must be a boolean')
], protect, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const inquiry = await Inquiry.findById(req.params.id);

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    // Check if user can respond to this inquiry
    const canRespond = req.user.role === 'admin' || inquiry.landlord.toString() === req.user.id;

    if (!canRespond) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to respond to this inquiry'
      });
    }

    const responseData = {
      responder: req.user.id,
      message: req.body.message,
      isInternal: req.body.isInternal || false,
      createdAt: new Date()
    };

    await inquiry.addResponse(responseData);

    // Update inquiry status
    inquiry.status = 'responded';
    inquiry.isReadByTenant = false; // Mark as unread for tenant
    await inquiry.save();

    // Populate the updated inquiry
    await inquiry.populate([
      { path: 'property', select: 'title address city barangay images' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'responses.responder', select: 'firstName lastName email' }
    ]);

    res.status(200).json({
      status: 'success',
      message: 'Response added successfully',
      data: { inquiry }
    });

  } catch (error) {
    console.error('Add response error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during response creation'
    });
  }
});

// @desc    Mark inquiry as read
// @route   PUT /api/inquiries/:id/read
// @access  Private
router.put('/:id/read', protect, async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    // Check if user has access to this inquiry
    const hasAccess = req.user.role === 'admin' || 
                     inquiry.landlord.toString() === req.user.id || 
                     inquiry.tenant.toString() === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    await inquiry.markAsRead(req.user.id, req.user.role);

    res.status(200).json({
      status: 'success',
      message: 'Inquiry marked as read'
    });

  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get inquiry statistics
// @route   GET /api/inquiries/stats/overview
// @access  Private
router.get('/stats/overview', protect, async (req, res) => {
  try {
    let filter = {};
    
    if (req.user.role === 'landlord') {
      filter.landlord = req.user.id;
    } else if (req.user.role === 'tenant') {
      filter.tenant = req.user.id;
    }

    const totalInquiries = await Inquiry.countDocuments(filter);
    const pendingInquiries = await Inquiry.countDocuments({ ...filter, status: 'pending' });
    const inProgressInquiries = await Inquiry.countDocuments({ ...filter, status: 'in_progress' });
    const respondedInquiries = await Inquiry.countDocuments({ ...filter, status: 'responded' });
    const urgentInquiries = await Inquiry.countDocuments({ ...filter, isUrgent: true, status: { $in: ['pending', 'in_progress'] } });

    res.status(200).json({
      status: 'success',
      data: {
        totalInquiries,
        pendingInquiries,
        inProgressInquiries,
        respondedInquiries,
        urgentInquiries
      }
    });

  } catch (error) {
    console.error('Get inquiry stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;
