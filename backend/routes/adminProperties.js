const express = require('express');
const { body, validationResult } = require('express-validator');
const Property = require('../models/Property');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin property routes require admin role
router.use(protect);
router.use(authorize('admin'));

// @desc    Get all properties for admin
// @route   GET /api/admin/properties
// @access  Private/Admin
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = {};
    
    // Exclude drafts by default unless explicitly requested
    if (req.query.status) {
      filter.status = req.query.status;
    } else {
      // Default filter: exclude drafts
      filter.status = { $ne: 'draft' };
    }
    
    if (req.query.propertyType) filter.propertyType = req.query.propertyType;
    if (req.query.listingType) filter.listingType = req.query.listingType;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { 'address.city': { $regex: req.query.search, $options: 'i' } },
        { 'address.barangay': { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const properties = await Property.find(filter)
      .populate('landlord', 'firstName lastName email phone')
      .populate('approvedBy', 'firstName lastName')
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
    console.error('Get admin properties error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get property statistics
// @route   GET /api/admin/properties/stats
// @access  Private/Admin
router.get('/stats', async (req, res) => {
  try {
    // Count all properties including drafts for total
    const totalProperties = await Property.countDocuments();
    
    // Count published properties (excluding drafts) for main stats
    const publishedProperties = await Property.countDocuments({ status: { $ne: 'draft' } });
    const approvedProperties = await Property.countDocuments({ status: 'approved' });
    const pendingProperties = await Property.countDocuments({ status: 'pending_approval' });
    const rejectedProperties = await Property.countDocuments({ status: 'rejected' });
    const draftProperties = await Property.countDocuments({ status: 'draft' });
    const unlistedProperties = await Property.countDocuments({ status: 'unlisted' });

    // Get properties by type (excluding drafts)
    const propertiesByType = await Property.aggregate([
      { $match: { status: { $ne: 'draft' } } },
      { $group: { _id: '$propertyType', count: { $sum: 1 } } }
    ]);

    // Get properties by listing type (excluding drafts)
    const propertiesByListingType = await Property.aggregate([
      { $match: { status: { $ne: 'draft' } } },
      { $group: { _id: '$listingType', count: { $sum: 1 } } }
    ]);

    // Get properties created in the last 30 days (excluding drafts)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentProperties = await Property.countDocuments({ 
      createdAt: { $gte: thirtyDaysAgo },
      status: { $ne: 'draft' }
    });

    // Get total views (excluding drafts)
    const totalViews = await Property.aggregate([
      { $match: { status: { $ne: 'draft' } } },
      { $group: { _id: null, totalViews: { $sum: '$views' } } }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        totalProperties,
        publishedProperties,
        approvedProperties,
        pendingProperties,
        rejectedProperties,
        draftProperties,
        unlistedProperties,
        recentProperties,
        totalViews: totalViews[0]?.totalViews || 0,
        propertiesByType,
        propertiesByListingType,
        approvalRate: publishedProperties > 0 ? ((approvedProperties / publishedProperties) * 100).toFixed(2) : 0
      }
    });

  } catch (error) {
    console.error('Get property stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get single property for admin
// @route   GET /api/admin/properties/:id
// @access  Private/Admin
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

    res.status(200).json({
      status: 'success',
      data: { property }
    });

  } catch (error) {
    console.error('Get admin property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Update property status
// @route   PUT /api/admin/properties/:id/status
// @access  Private/Admin
router.put('/:id/status', [
  body('status').isIn(['draft', 'pending_approval', 'approved', 'rejected', 'unlisted', 'rented', 'sold']).withMessage('Invalid status'),
  body('rejectionReason').optional().trim()
], async (req, res) => {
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

    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    const property = await Property.findById(id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    const updateData = { status };

    if (status === 'approved') {
      updateData.approvedAt = new Date();
      updateData.approvedBy = req.user.id;
      updateData.rejectionReason = undefined;
    } else if (status === 'rejected' && rejectionReason) {
      updateData.rejectionReason = rejectionReason;
    }

    const updatedProperty = await Property.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('landlord', 'firstName lastName email phone');

    res.status(200).json({
      status: 'success',
      message: 'Property status updated successfully',
      data: { property: updatedProperty }
    });

  } catch (error) {
    console.error('Update property status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Feature/Unfeature property
// @route   PUT /api/admin/properties/:id/feature
// @access  Private/Admin
router.put('/:id/feature', [
  body('featured').isBoolean().withMessage('Featured must be a boolean')
], async (req, res) => {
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

    const { id } = req.params;
    const { featured } = req.body;

    const property = await Property.findByIdAndUpdate(
      id,
      { featured },
      { new: true, runValidators: true }
    ).populate('landlord', 'firstName lastName email phone');

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: `Property ${featured ? 'featured' : 'unfeatured'} successfully`,
      data: { property }
    });

  } catch (error) {
    console.error('Feature property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Delete property
// @route   DELETE /api/admin/properties/:id
// @access  Private/Admin
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const property = await Property.findByIdAndDelete(id);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Property deleted successfully'
    });

  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Bulk update properties
// @route   PUT /api/admin/properties/bulk
// @access  Private/Admin
router.put('/bulk', [
  body('propertyIds').isArray().withMessage('Property IDs must be an array'),
  body('action').isIn(['approve', 'reject', 'unlist', 'delete']).withMessage('Invalid action'),
  body('rejectionReason').optional().trim()
], async (req, res) => {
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

    const { propertyIds, action, rejectionReason } = req.body;

    let updateData = {};
    let result;

    switch (action) {
      case 'approve':
        updateData = {
          status: 'approved',
          approvedAt: new Date(),
          approvedBy: req.user.id,
          rejectionReason: undefined
        };
        result = await Property.updateMany(
          { _id: { $in: propertyIds } },
          updateData
        );
        break;

      case 'reject':
        updateData = {
          status: 'rejected',
          rejectionReason
        };
        result = await Property.updateMany(
          { _id: { $in: propertyIds } },
          updateData
        );
        break;

      case 'unlist':
        updateData = { status: 'unlisted' };
        result = await Property.updateMany(
          { _id: { $in: propertyIds } },
          updateData
        );
        break;

      case 'delete':
        result = await Property.deleteMany({ _id: { $in: propertyIds } });
        break;

      default:
        return res.status(400).json({
          status: 'error',
          message: 'Invalid action'
        });
    }

    res.status(200).json({
      status: 'success',
      message: `Bulk ${action} completed successfully`,
      data: {
        modifiedCount: result.modifiedCount || result.deletedCount,
        matchedCount: result.matchedCount
      }
    });

  } catch (error) {
    console.error('Bulk update properties error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;
