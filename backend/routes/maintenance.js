const express = require('express');
const { body, validationResult } = require('express-validator');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const Property = require('../models/Property');
const Lease = require('../models/Lease');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Configure multer for maintenance file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/maintenance/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'maintenance-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit per file
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|webp|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image and document files are allowed'));
    }
  }
});

// @desc    Get all maintenance requests for a user
// @route   GET /api/maintenance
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
    } else if (req.user.role === 'tenant') {
      filter.tenant = req.user.id;
    } else if (req.user.role === 'admin') {
      // Admin can see all requests
    } else {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    // Add filters
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.property) filter.property = req.query.property;
    if (req.query.urgent) filter.isUrgent = req.query.urgent === 'true';

    const requests = await MaintenanceRequest.find(filter)
      .populate('property', 'title address city barangay')
      .populate('lease', 'title startDate endDate')
      .populate('tenant', 'firstName lastName email phone')
      .populate('landlord', 'firstName lastName email phone')
      .populate('assignedTo', 'firstName lastName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await MaintenanceRequest.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      data: {
        requests,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get maintenance requests error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get single maintenance request
// @route   GET /api/maintenance/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id)
      .populate('property')
      .populate('lease')
      .populate('tenant', 'firstName lastName email phone profileImage')
      .populate('landlord', 'firstName lastName email phone profileImage')
      .populate('assignedTo', 'firstName lastName email phone')
      .populate('createdBy', 'firstName lastName');

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    // Check if user has access to this request
    const hasAccess = req.user.role === 'admin' || 
                     request.landlord._id.toString() === req.user.id || 
                     request.tenant._id.toString() === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    res.status(200).json({
      status: 'success',
      data: { request }
    });

  } catch (error) {
    console.error('Get maintenance request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Create new maintenance request
// @route   POST /api/maintenance
// @access  Private (Tenant)
router.post('/', [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('property').isMongoId().withMessage('Valid property ID is required'),
  body('lease').isMongoId().withMessage('Valid lease ID is required'),
  body('category').isIn(['plumbing', 'electrical', 'hvac', 'appliance', 'structural', 'pest_control', 'cleaning', 'security', 'other']).withMessage('Invalid category'),
  body('priority').isIn(['low', 'medium', 'high', 'emergency']).withMessage('Invalid priority'),
  body('location').trim().notEmpty().withMessage('Location is required')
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

    const { property, lease } = req.body;

    // Verify property exists
    const propertyDoc = await Property.findById(property);
    if (!propertyDoc) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Verify lease exists and belongs to tenant
    const leaseDoc = await Lease.findById(lease);
    if (!leaseDoc) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    if (leaseDoc.tenant.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only create maintenance requests for your own lease'
      });
    }

    if (leaseDoc.property.toString() !== property) {
      return res.status(400).json({
        status: 'error',
        message: 'Property and lease do not match'
      });
    }

    const requestData = {
      ...req.body,
      tenant: req.user.id,
      landlord: propertyDoc.landlord,
      createdBy: req.user.id
    };

    const request = await MaintenanceRequest.create(requestData);

    // Populate the created request
    await request.populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'lease', select: 'title startDate endDate' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' }
    ]);

    res.status(201).json({
      status: 'success',
      message: 'Maintenance request created successfully',
      data: { request }
    });

  } catch (error) {
    console.error('Create maintenance request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during maintenance request creation'
    });
  }
});

// @desc    Update maintenance request
// @route   PUT /api/maintenance/:id
// @access  Private (Landlord - own property, Tenant - own request, Admin)
router.put('/:id', [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'emergency']).withMessage('Invalid priority'),
  body('status').optional().isIn(['pending', 'in_progress', 'completed', 'cancelled', 'rejected']).withMessage('Invalid status')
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

    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    // Check if user can edit this request
    const canEdit = req.user.role === 'admin' || 
                   request.landlord.toString() === req.user.id || 
                   (request.tenant.toString() === req.user.id && req.user.role === 'tenant');

    if (!canEdit) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to edit this maintenance request'
      });
    }

    // Restrict what tenants can update
    if (req.user.role === 'tenant' && request.tenant.toString() === req.user.id) {
      const allowedFields = ['title', 'description', 'location', 'tenantNotes', 'images'];
      const updateData = {};
      Object.keys(req.body).forEach(key => {
        if (allowedFields.includes(key)) {
          updateData[key] = req.body[key];
        }
      });
      req.body = updateData;
    }

    const updatedRequest = await MaintenanceRequest.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'lease', select: 'title startDate endDate' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'assignedTo', select: 'firstName lastName email phone' }
    ]);

    res.status(200).json({
      status: 'success',
      message: 'Maintenance request updated successfully',
      data: { request: updatedRequest }
    });

  } catch (error) {
    console.error('Update maintenance request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during maintenance request update'
    });
  }
});

// @desc    Delete maintenance request
// @route   DELETE /api/maintenance/:id
// @access  Private (Tenant - own request, Admin)
router.delete('/:id', protect, async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    // Check if user can delete this request
    const canDelete = req.user.role === 'admin' || 
                     (request.tenant.toString() === req.user.id && req.user.role === 'tenant');

    if (!canDelete) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete this maintenance request'
      });
    }

    // Don't allow deletion of completed or in-progress requests
    if (['completed', 'in_progress'].includes(request.status) && req.user.role !== 'admin') {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete completed or in-progress maintenance requests'
      });
    }

    await MaintenanceRequest.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'success',
      message: 'Maintenance request deleted successfully'
    });

  } catch (error) {
    console.error('Delete maintenance request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during maintenance request deletion'
    });
  }
});

// @desc    Upload maintenance images
// @route   POST /api/maintenance/:id/images
// @access  Private (Tenant - own request, Landlord - own property, Admin)
router.post('/:id/images', protect, upload.array('images', 10), async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    // Check if user can upload images for this request
    const canUpload = req.user.role === 'admin' || 
                     request.landlord.toString() === req.user.id || 
                     request.tenant.toString() === req.user.id;

    if (!canUpload) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to upload images for this maintenance request'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No images provided'
      });
    }

    const images = req.files.map((file, index) => ({
      url: `${req.protocol}://${req.get('host')}/${file.path.replace(/\\/g, '/')}`, // Create absolute URL
      caption: req.body.captions ? req.body.captions[index] : '',
      uploadedAt: new Date()
    }));

    request.images.push(...images);
    await request.save();

    res.status(200).json({
      status: 'success',
      message: 'Images uploaded successfully',
      data: { images: request.images }
    });

  } catch (error) {
    console.error('Upload images error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during image upload'
    });
  }
});

// @desc    Upload maintenance documents
// @route   POST /api/maintenance/:id/documents
// @access  Private (Landlord - own property, Admin)
router.post('/:id/documents', protect, upload.array('documents', 5), async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    // Check if user can upload documents for this request
    const canUpload = req.user.role === 'admin' || request.landlord.toString() === req.user.id;

    if (!canUpload) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to upload documents for this maintenance request'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No documents provided'
      });
    }

    const documents = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      uploadedAt: new Date()
    }));

    request.documents.push(...documents);
    await request.save();

    res.status(200).json({
      status: 'success',
      message: 'Documents uploaded successfully',
      data: { documents: request.documents }
    });

  } catch (error) {
    console.error('Upload documents error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during document upload'
    });
  }
});

// @desc    Download maintenance document
// @route   GET /api/maintenance/:id/documents/:docId/download
// @access  Private (Landlord, Tenant, Admin)
router.get('/:id/documents/:docId/download', protect, async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    // Check if user has access to this request
    const hasAccess = req.user.role === 'admin' || 
                     request.landlord.toString() === req.user.id || 
                     request.tenant.toString() === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    const document = request.documents.find(doc => doc._id.toString() === req.params.docId);
    
    if (!document) {
      return res.status(404).json({
        status: 'error',
        message: 'Document not found'
      });
    }

    // Set headers for file download
    res.setHeader('Content-Disposition', `attachment; filename="${document.originalName}"`);

    // Send file
    res.sendFile(path.resolve(document.path));

  } catch (error) {
    console.error('Download document error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during document download'
    });
  }
});

// @desc    Submit tenant satisfaction rating
// @route   POST /api/maintenance/:id/rating
// @access  Private (Tenant - own request)
router.post('/:id/rating', [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('feedback').optional().trim().isLength({ max: 1000 }).withMessage('Feedback cannot exceed 1000 characters')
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

    const { rating, feedback } = req.body;
    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    // Check if user can rate this request
    if (request.tenant.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to rate this maintenance request'
      });
    }

    // Check if request is completed
    if (request.status !== 'completed') {
      return res.status(400).json({
        status: 'error',
        message: 'Can only rate completed maintenance requests'
      });
    }

    request.tenantSatisfaction = {
      rating,
      feedback,
      submittedAt: new Date()
    };

    await request.save();

    res.status(200).json({
      status: 'success',
      message: 'Rating submitted successfully',
      data: { request }
    });

  } catch (error) {
    console.error('Submit rating error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during rating submission'
    });
  }
});

// @desc    Get maintenance statistics
// @route   GET /api/maintenance/stats/overview
// @access  Private
router.get('/stats/overview', protect, async (req, res) => {
  try {
    let filter = {};
    
    if (req.user.role === 'landlord') {
      filter.landlord = req.user.id;
    } else if (req.user.role === 'tenant') {
      filter.tenant = req.user.id;
    }

    const totalRequests = await MaintenanceRequest.countDocuments(filter);
    const pendingRequests = await MaintenanceRequest.countDocuments({ ...filter, status: 'pending' });
    const inProgressRequests = await MaintenanceRequest.countDocuments({ ...filter, status: 'in_progress' });
    const completedRequests = await MaintenanceRequest.countDocuments({ ...filter, status: 'completed' });
    const urgentRequests = await MaintenanceRequest.countDocuments({ ...filter, isUrgent: true, status: { $in: ['pending', 'in_progress'] } });

    res.status(200).json({
      status: 'success',
      data: {
        totalRequests,
        pendingRequests,
        inProgressRequests,
        completedRequests,
        urgentRequests
      }
    });

  } catch (error) {
    console.error('Get maintenance stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;
