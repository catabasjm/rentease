const express = require('express');
const { body, validationResult } = require('express-validator');
const Lease = require('../models/Lease');
const Property = require('../models/Property');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Configure multer for lease file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/leases/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'lease-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: function (req, file, cb) {
    // Only allow PDF files
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed for lease documents'));
    }
  }
});

// @desc    Get all leases for a user
// @route   GET /api/leases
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
      // Admin can see all leases
    } else {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    // Add status filter if provided
    if (req.query.status) {
      filter.status = req.query.status;
    }

    // Add property filter if provided
    if (req.query.property) {
      filter.property = req.query.property;
    }

    const leases = await Lease.find(filter)
      .populate('property', 'title address city barangay')
      .populate('landlord', 'firstName lastName email phone')
      .populate('tenant', 'firstName lastName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Lease.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      data: {
        leases,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get leases error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get single lease
// @route   GET /api/leases/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const lease = await Lease.findById(req.params.id)
      .populate('property')
      .populate('landlord', 'firstName lastName email phone profileImage')
      .populate('tenant', 'firstName lastName email phone profileImage')
      .populate('createdBy', 'firstName lastName');

    if (!lease) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    // Check if user has access to this lease
    const hasAccess = req.user.role === 'admin' || 
                     lease.landlord._id.toString() === req.user.id || 
                     lease.tenant._id.toString() === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    res.status(200).json({
      status: 'success',
      data: { lease }
    });

  } catch (error) {
    console.error('Get lease error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Create new lease
// @route   POST /api/leases
// @access  Private (Landlord)
router.post('/', [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('property').isMongoId().withMessage('Valid property ID is required'),
  body('tenant').isMongoId().withMessage('Valid tenant ID is required'),
  body('leaseType').isIn(['fixed_term', 'month_to_month', 'week_to_week', 'custom']).withMessage('Invalid lease type'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('endDate').isISO8601().withMessage('Valid end date is required'),
  body('rentAmount').isNumeric().withMessage('Rent amount must be a number'),
  body('rentPeriod').isIn(['monthly', 'weekly', 'daily', 'yearly']).withMessage('Invalid rent period')
], protect, authorize('landlord'), async (req, res) => {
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

    const { property, tenant } = req.body;

    // Verify property belongs to landlord
    const propertyDoc = await Property.findById(property);
    if (!propertyDoc) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    if (propertyDoc.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only create leases for your own properties'
      });
    }

    // Verify tenant exists
    const tenantDoc = await User.findById(tenant);
    if (!tenantDoc) {
      return res.status(404).json({
        status: 'error',
        message: 'Tenant not found'
      });
    }

    if (tenantDoc.role !== 'tenant') {
      return res.status(400).json({
        status: 'error',
        message: 'Selected user is not a tenant'
      });
    }

    // Check for existing active lease for this property
    const existingLease = await Lease.findOne({
      property,
      status: { $in: ['active', 'pending_tenant_approval', 'pending_landlord_approval'] }
    });

    if (existingLease) {
      return res.status(400).json({
        status: 'error',
        message: 'An active lease already exists for this property'
      });
    }

    const leaseData = {
      ...req.body,
      landlord: req.user.id,
      createdBy: req.user.id
    };

    const lease = await Lease.create(leaseData);

    // Populate the created lease
    await lease.populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'tenant', select: 'firstName lastName email phone' }
    ]);

    res.status(201).json({
      status: 'success',
      message: 'Lease created successfully',
      data: { lease }
    });

  } catch (error) {
    console.error('Create lease error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during lease creation'
    });
  }
});

// @desc    Update lease
// @route   PUT /api/leases/:id
// @access  Private (Landlord - own lease, Admin)
router.put('/:id', [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('leaseType').optional().isIn(['fixed_term', 'month_to_month', 'week_to_week', 'custom']).withMessage('Invalid lease type'),
  body('startDate').optional().isISO8601().withMessage('Valid start date is required'),
  body('endDate').optional().isISO8601().withMessage('Valid end date is required'),
  body('rentAmount').optional().isNumeric().withMessage('Rent amount must be a number')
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

    const lease = await Lease.findById(req.params.id);

    if (!lease) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    // Check if user can edit this lease
    if (req.user.role !== 'admin' && lease.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to edit this lease'
      });
    }

    // Don't allow editing of signed leases unless admin
    if (lease.status === 'active' && req.user.role !== 'admin') {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot edit active lease'
      });
    }

    const updatedLease = await Lease.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'tenant', select: 'firstName lastName email phone' }
    ]);

    res.status(200).json({
      status: 'success',
      message: 'Lease updated successfully',
      data: { lease: updatedLease }
    });

  } catch (error) {
    console.error('Update lease error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during lease update'
    });
  }
});

// @desc    Delete lease
// @route   DELETE /api/leases/:id
// @access  Private (Landlord - own lease, Admin)
router.delete('/:id', protect, async (req, res) => {
  try {
    const lease = await Lease.findById(req.params.id);

    if (!lease) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    // Check if user can delete this lease
    if (req.user.role !== 'admin' && lease.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete this lease'
      });
    }

    // Don't allow deletion of active leases unless admin
    if (lease.status === 'active' && req.user.role !== 'admin') {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete active lease'
      });
    }

    await Lease.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'success',
      message: 'Lease deleted successfully'
    });

  } catch (error) {
    console.error('Delete lease error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during lease deletion'
    });
  }
});

// @desc    Upload lease file
// @route   POST /api/leases/:id/upload
// @access  Private (Landlord - own lease, Admin)
router.post('/:id/upload', protect, upload.single('leaseFile'), async (req, res) => {
  try {
    const lease = await Lease.findById(req.params.id);

    if (!lease) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    // Check if user can upload files for this lease
    if (req.user.role !== 'admin' && lease.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to upload files for this lease'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        status: 'error',
        message: 'No file provided'
      });
    }

    // Update lease with file information
    lease.leaseFile = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: req.file.path,
      size: req.file.size,
      uploadedAt: new Date()
    };

    await lease.save();

    res.status(200).json({
      status: 'success',
      message: 'Lease file uploaded successfully',
      data: {
        leaseFile: lease.leaseFile
      }
    });

  } catch (error) {
    console.error('Upload lease file error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during file upload'
    });
  }
});

// @desc    Download lease file
// @route   GET /api/leases/:id/download
// @access  Private (Landlord, Tenant, Admin)
router.get('/:id/download', protect, async (req, res) => {
  try {
    const lease = await Lease.findById(req.params.id);

    if (!lease) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    // Check if user has access to this lease
    const hasAccess = req.user.role === 'admin' || 
                     lease.landlord.toString() === req.user.id || 
                     lease.tenant.toString() === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    if (!lease.leaseFile || !lease.leaseFile.path) {
      return res.status(404).json({
        status: 'error',
        message: 'No lease file found'
      });
    }

    // Set headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${lease.leaseFile.originalName}"`);

    // Send file
    res.sendFile(path.resolve(lease.leaseFile.path));

  } catch (error) {
    console.error('Download lease file error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during file download'
    });
  }
});

// @desc    Sign lease
// @route   POST /api/leases/:id/sign
// @access  Private (Landlord, Tenant)
router.post('/:id/sign', [
  body('signature').notEmpty().withMessage('Signature is required')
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

    const { signature } = req.body;
    const lease = await Lease.findById(req.params.id);

    if (!lease) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    // Check if user can sign this lease
    const isLandlord = lease.landlord.toString() === req.user.id;
    const isTenant = lease.tenant.toString() === req.user.id;

    if (!isLandlord && !isTenant) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to sign this lease'
      });
    }

    // Update signature
    if (isLandlord) {
      lease.signedBy.landlord = {
        signed: true,
        signedAt: new Date(),
        signature
      };
    } else if (isTenant) {
      lease.signedBy.tenant = {
        signed: true,
        signedAt: new Date(),
        signature
      };
    }

    // Check if both parties have signed
    if (lease.signedBy.landlord.signed && lease.signedBy.tenant.signed) {
      lease.status = 'active';
    } else if (lease.signedBy.landlord.signed) {
      lease.status = 'pending_tenant_approval';
    } else if (lease.signedBy.tenant.signed) {
      lease.status = 'pending_landlord_approval';
    }

    await lease.save();

    res.status(200).json({
      status: 'success',
      message: 'Lease signed successfully',
      data: { lease }
    });

  } catch (error) {
    console.error('Sign lease error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during lease signing'
    });
  }
});

// @desc    Get lease statistics
// @route   GET /api/leases/stats/overview
// @access  Private
router.get('/stats/overview', protect, async (req, res) => {
  try {
    let filter = {};
    
    if (req.user.role === 'landlord') {
      filter.landlord = req.user.id;
    } else if (req.user.role === 'tenant') {
      filter.tenant = req.user.id;
    }

    const totalLeases = await Lease.countDocuments(filter);
    const activeLeases = await Lease.countDocuments({ ...filter, status: 'active' });
    const expiringLeases = await Lease.countDocuments({
      ...filter,
      status: 'active',
      endDate: { 
        $gte: new Date(),
        $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
      }
    });
    const pendingLeases = await Lease.countDocuments({
      ...filter,
      status: { $in: ['pending_tenant_approval', 'pending_landlord_approval'] }
    });

    res.status(200).json({
      status: 'success',
      data: {
        totalLeases,
        activeLeases,
        expiringLeases,
        pendingLeases
      }
    });

  } catch (error) {
    console.error('Get lease stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;
