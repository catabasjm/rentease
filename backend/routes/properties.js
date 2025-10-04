const express = require('express');
const { body, validationResult } = require('express-validator');
const Property = require('../models/Property');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Configure multer for property image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const fs = require('fs');
    const uploadDir = 'uploads/properties/';
    
    // Ensure the directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'property-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit per file
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Error handling middleware for multer
const handleMulterError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        status: 'error',
        message: 'File too large. Maximum size is 10MB per file.'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        status: 'error',
        message: 'Too many files. Maximum 10 images allowed.'
      });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        status: 'error',
        message: 'Unexpected field name. Use "images" for file uploads.'
      });
    }
  }
  
  if (error.message === 'Only image files are allowed') {
    return res.status(400).json({
      status: 'error',
      message: 'Only image files (JPEG, PNG, GIF, WebP) are allowed.'
    });
  }
  
  next(error);
};

// @desc    Get all properties (public)
// @route   GET /api/properties
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { status: 'approved', isActive: true };
    
    if (req.query.propertyType) filter.propertyType = req.query.propertyType;
    if (req.query.listingType) filter.listingType = req.query.listingType;
    if (req.query.city) filter['address.city'] = new RegExp(req.query.city, 'i');
    if (req.query.barangay) filter['address.barangay'] = new RegExp(req.query.barangay, 'i');
    if (req.query.minPrice) filter['price.amount'] = { $gte: parseInt(req.query.minPrice) };
    if (req.query.maxPrice) {
      filter['price.amount'] = { 
        ...filter['price.amount'], 
        $lte: parseInt(req.query.maxPrice) 
      };
    }
    if (req.query.bedrooms) filter['propertyDetails.bedrooms'] = parseInt(req.query.bedrooms);
    if (req.query.bathrooms) filter['propertyDetails.bathrooms'] = parseInt(req.query.bathrooms);
    if (req.query.petFriendly) filter['propertyDetails.petFriendly'] = req.query.petFriendly === 'true';
    if (req.query.furnished) filter['propertyDetails.furnished'] = req.query.furnished === 'true';

    // Sort options
    let sort = { createdAt: -1 };
    if (req.query.sort === 'price_low') sort = { 'price.amount': 1 };
    if (req.query.sort === 'price_high') sort = { 'price.amount': -1 };
    if (req.query.sort === 'newest') sort = { createdAt: -1 };
    if (req.query.sort === 'oldest') sort = { createdAt: 1 };

    const properties = await Property.find(filter)
      .populate('landlord', 'firstName lastName email phone')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Property.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      data: {
        properties,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get properties error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get featured properties
// @route   GET /api/properties/featured
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const properties = await Property.getFeatured().limit(6);

    res.status(200).json({
      status: 'success',
      data: { properties }
    });

  } catch (error) {
    console.error('Get featured properties error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get user's own properties
// @route   GET /api/properties/my
// @access  Private (Landlord)
router.get('/my', protect, authorize('landlord'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Build filter object - show all properties for the landlord including drafts
    const filter = { landlord: req.user.id };
    
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const properties = await Property.find(filter)
      .populate('landlord', 'firstName lastName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Property.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      data: {
        properties,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get my properties error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get single property
// @route   GET /api/properties/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate('landlord', 'firstName lastName email phone profileImage')
      .populate('approvedBy', 'firstName lastName');

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Increment views
    await property.incrementViews();

    res.status(200).json({
      status: 'success',
      data: { property }
    });

  } catch (error) {
    console.error('Get property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Create new property
// @route   POST /api/properties
// @access  Private (Landlord)
router.post('/', [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty if provided'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty if provided'),
  body('propertyType').optional().isIn(['apartment', 'house', 'condo', 'townhouse', 'studio', 'duplex', 'other']).withMessage('Invalid property type'),
  body('listingType').optional().isIn(['rent', 'sale', 'both']).withMessage('Invalid listing type'),
  body('rentAmount').optional().isNumeric().withMessage('Rent amount must be a number'),
  body('address.street').optional().trim().notEmpty().withMessage('Street address cannot be empty if provided'),
  body('address.city').optional().trim().notEmpty().withMessage('City cannot be empty if provided'),
  body('address.barangay').optional().trim().notEmpty().withMessage('Barangay cannot be empty if provided'),
  body('address.zipCode').optional().trim().notEmpty().withMessage('ZIP code cannot be empty if provided'),
  body('address.country').optional().trim().notEmpty().withMessage('Country cannot be empty if provided'),
  body('propertyDetails.bedrooms').optional().isInt({ min: 0 }).withMessage('Bedrooms must be a non-negative integer'),
  body('propertyDetails.bathrooms').optional().isNumeric().withMessage('Bathrooms must be a number')
], protect, authorize('landlord'), async (req, res) => {
  try {
    console.log('Property creation request body:', JSON.stringify(req.body, null, 2));
    console.log('User ID:', req.user.id);
    
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      
      // If it's a draft, be more lenient with validation
      if (req.body.status === 'draft') {
        console.log('Draft mode - skipping strict validation');
      } else {
        return res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors: errors.array()
        });
      }
    }

    // For non-draft properties, ensure required fields are provided
    if (req.body.status !== 'draft') {
      const requiredFields = [
        'title', 'description', 'propertyType', 'listingType', 
        'rentAmount', 'address.street', 'address.city', 
        'address.barangay', 'address.zipCode', 'address.country',
        'propertyDetails.bedrooms', 'propertyDetails.bathrooms'
      ];
      
      const missingFields = [];
      requiredFields.forEach(field => {
        const value = field.split('.').reduce((obj, key) => obj?.[key], req.body);
        if (!value || (typeof value === 'string' && !value.trim())) {
          missingFields.push(field);
        }
      });
      
      if (missingFields.length > 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Required fields are missing',
          errors: missingFields.map(field => ({ path: field, msg: `${field} is required` }))
        });
      }
    }

    const propertyData = {
      ...req.body,
      landlord: req.user.id
    };

    // For drafts, provide default values for required fields if they're missing or empty
    if (req.body.status === 'draft') {
      propertyData.title = (propertyData.title && propertyData.title.trim()) || 'Untitled Property';
      propertyData.description = (propertyData.description && propertyData.description.trim()) || 'Property description will be added later';
      propertyData.propertyType = propertyData.propertyType || 'other';
      propertyData.listingType = propertyData.listingType || 'rent';
      
      // Handle price object
      if (!propertyData.price || !propertyData.price.amount) {
        propertyData.price = { amount: 0, currency: 'PHP', period: 'monthly' };
      }
      
      // Handle address object
      if (!propertyData.address || !propertyData.address.street || !propertyData.address.street.trim()) {
        propertyData.address = {
          street: 'Address to be added',
          city: 'City to be added',
          barangay: 'Barangay to be added',
          zipCode: '00000',
          country: 'Philippines'
        };
      }
      
      // Handle propertyDetails object
      if (!propertyData.propertyDetails) {
        propertyData.propertyDetails = {
          bedrooms: 0,
          bathrooms: 0
        };
      } else {
        propertyData.propertyDetails.bedrooms = propertyData.propertyDetails.bedrooms || 0;
        propertyData.propertyDetails.bathrooms = propertyData.propertyDetails.bathrooms || 0;
      }
    }

    console.log('Property data to create:', JSON.stringify(propertyData, null, 2));
    
    try {
      const property = await Property.create(propertyData);
      console.log('Property created successfully:', property._id);

      res.status(201).json({
        status: 'success',
        message: 'Property created successfully',
        data: { property }
      });
    } catch (createError) {
      console.error('Property creation error:', createError);
      console.error('Property data that failed:', JSON.stringify(propertyData, null, 2));
      
      res.status(400).json({
        status: 'error',
        message: 'Failed to create property',
        error: createError.message,
        details: createError.errors || createError
      });
    }

  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during property creation'
    });
  }
});

// @desc    Update property
// @route   PUT /api/properties/:id
// @access  Private (Landlord - own property, Admin)
router.put('/:id', [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('propertyType').optional().isIn(['apartment', 'house', 'condo', 'townhouse', 'studio', 'duplex', 'other']).withMessage('Invalid property type'),
  body('listingType').optional().isIn(['rent']).withMessage('Invalid listing type'),
  body('rentAmount').optional().isNumeric().withMessage('Rent amount must be a number'),
  body('currency').optional().isIn(['PHP', 'USD', 'EUR', 'GBP', 'CAD']).withMessage('Invalid currency'),
  body('rentPeriod').optional().isIn(['monthly', 'weekly', 'daily']).withMessage('Invalid rent period')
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

    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Check if user can edit this property
    if (req.user.role !== 'admin' && property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to edit this property'
      });
    }

    // If property is approved and being edited, set status back to pending_approval
    if (property.status === 'approved' && req.user.role === 'landlord') {
      req.body.status = 'pending_approval';
    }

    const updatedProperty = await Property.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('landlord', 'firstName lastName email phone');

    res.status(200).json({
      status: 'success',
      message: 'Property updated successfully',
      data: { property: updatedProperty }
    });

  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during property update'
    });
  }
});

// @desc    Delete property
// @route   DELETE /api/properties/:id
// @access  Private (Landlord - own property, Admin)
router.delete('/:id', protect, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Check if user can delete this property
    if (req.user.role !== 'admin' && property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete this property'
      });
    }

    await Property.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'success',
      message: 'Property deleted successfully'
    });

  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during property deletion'
    });
  }
});

// @desc    Submit property for approval
// @route   POST /api/properties/:id/submit
// @access  Private (Landlord - own property)
router.post('/:id/submit', protect, authorize('landlord'), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Check if user owns this property
    if (property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to submit this property'
      });
    }

    // Check if property can be submitted
    if (property.status !== 'draft') {
      return res.status(400).json({
        status: 'error',
        message: 'Property is not in draft status'
      });
    }

    property.status = 'pending_approval';
    await property.save();

    res.status(200).json({
      status: 'success',
      message: 'Property submitted for approval',
      data: { property }
    });

  } catch (error) {
    console.error('Submit property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during property submission'
    });
  }
});

// @desc    Approve/Reject property
// @route   PUT /api/properties/:id/approve
// @access  Private (Admin)
router.put('/:id/approve', [
  body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected'),
  body('rejectionReason').optional().trim()
], protect, authorize('admin'), async (req, res) => {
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

    const { status, rejectionReason } = req.body;

    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    if (property.status !== 'pending_approval') {
      return res.status(400).json({
        status: 'error',
        message: 'Property is not pending approval'
      });
    }

    property.status = status;
    property.approvedAt = new Date();
    property.approvedBy = req.user.id;

    if (status === 'rejected' && rejectionReason) {
      property.rejectionReason = rejectionReason;
    }

    await property.save();

    res.status(200).json({
      status: 'success',
      message: `Property ${status} successfully`,
      data: { property }
    });

  } catch (error) {
    console.error('Approve/Reject property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during property approval'
    });
  }
});

// @desc    Unlist property
// @route   PUT /api/properties/:id/unlist
// @access  Private (Landlord - own property, Admin)
router.put('/:id/unlist', protect, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Check if user can unlist this property
    if (req.user.role !== 'admin' && property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to unlist this property'
      });
    }

    property.status = 'unlisted';
    await property.save();

    res.status(200).json({
      status: 'success',
      message: 'Property unlisted successfully',
      data: { property }
    });

  } catch (error) {
    console.error('Unlist property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during property unlisting'
    });
  }
});

// @desc    Upload property images
// @route   POST /api/properties/:id/images
// @access  Private (Landlord - own property, Admin)
router.post('/:id/images', protect, upload.array('images', 10), handleMulterError, async (req, res) => {
  try {
    console.log('Image upload request received:', {
      propertyId: req.params.id,
      filesCount: req.files ? req.files.length : 0,
      userId: req.user.id,
      userRole: req.user.role
    });

    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Check if user can upload images for this property
    if (req.user.role !== 'admin' && property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to upload images for this property'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No images provided'
      });
    }

    console.log('Processing', req.files.length, 'image files');

    const images = req.files.map((file, index) => {
      console.log(`Processing image ${index + 1}:`, {
        originalname: file.originalname,
        filename: file.filename,
        path: file.path,
        size: file.size
      });
      
      return {
        url: `${req.protocol}://${req.get('host')}/${file.path.replace(/\\/g, '/')}`, // Create absolute URL
        caption: req.body.captions ? req.body.captions[index] : '',
        isPrimary: index === 0 && property.images.length === 0
      };
    });

    property.images.push(...images);
    await property.save();

    console.log('Images uploaded successfully. Total images:', property.images.length);

    res.status(200).json({
      status: 'success',
      message: 'Images uploaded successfully',
      data: { images: property.images }
    });

  } catch (error) {
    console.error('Upload images error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during image upload',
      error: error.message
    });
  }
});

// @desc    Delete property image
// @route   DELETE /api/properties/:id/images/:imageId
// @access  Private (Landlord - own property, Admin)
router.delete('/:id/images/:imageId', protect, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Check if user can delete images for this property
    if (req.user.role !== 'admin' && property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete images for this property'
      });
    }

    const imageIndex = property.images.findIndex(img => img._id.toString() === req.params.imageId);
    
    if (imageIndex === -1) {
      return res.status(404).json({
        status: 'error',
        message: 'Image not found'
      });
    }

    property.images.splice(imageIndex, 1);
    await property.save();

    res.status(200).json({
      status: 'success',
      message: 'Image deleted successfully',
      data: { images: property.images }
    });

  } catch (error) {
    console.error('Delete image error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during image deletion'
    });
  }
});

// @desc    Toggle property favorite
// @route   POST /api/properties/:id/favorite
// @access  Private
router.post('/:id/favorite', protect, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    await property.toggleFavorite(req.user.id);

    res.status(200).json({
      status: 'success',
      message: 'Favorite status updated',
      data: { 
        isFavorited: property.favorites.includes(req.user.id),
        favoritesCount: property.favorites.length
      }
    });

  } catch (error) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during favorite toggle'
    });
  }
});

module.exports = router;
