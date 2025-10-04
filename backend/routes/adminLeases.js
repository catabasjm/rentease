const express = require('express');
const { body, validationResult } = require('express-validator');
const Lease = require('../models/Lease');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin lease routes require admin role
router.use(protect);
router.use(authorize('admin'));

// @desc    Get all leases for admin
// @route   GET /api/admin/leases
// @access  Private/Admin
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.leaseType) filter.leaseType = req.query.leaseType;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const leases = await Lease.find(filter)
      .populate('property', 'title address city barangay')
      .populate('landlord', 'firstName lastName email phone')
      .populate('tenant', 'firstName lastName email phone')
      .populate('createdBy', 'firstName lastName')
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
    console.error('Get admin leases error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get lease statistics
// @route   GET /api/admin/leases/stats
// @access  Private/Admin
router.get('/stats', async (req, res) => {
  try {
    const totalLeases = await Lease.countDocuments();
    const activeLeases = await Lease.countDocuments({ status: 'active' });
    const expiringLeases = await Lease.countDocuments({
      status: 'active',
      endDate: { 
        $gte: new Date(),
        $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
      }
    });
    const pendingLeases = await Lease.countDocuments({
      status: { $in: ['pending_tenant_approval', 'pending_landlord_approval'] }
    });
    const draftLeases = await Lease.countDocuments({ status: 'draft' });
    const terminatedLeases = await Lease.countDocuments({ status: 'terminated' });

    // Get leases by type
    const leasesByType = await Lease.aggregate([
      { $group: { _id: '$leaseType', count: { $sum: 1 } } }
    ]);

    // Get leases created in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentLeases = await Lease.countDocuments({ 
      createdAt: { $gte: thirtyDaysAgo } 
    });

    // Get total rent amount from active leases
    const totalRentAmount = await Lease.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, total: { $sum: '$rentAmount' } } }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        totalLeases,
        activeLeases,
        expiringLeases,
        pendingLeases,
        draftLeases,
        terminatedLeases,
        recentLeases,
        totalRentAmount: totalRentAmount[0]?.total || 0,
        leasesByType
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

// @desc    Get single lease for admin
// @route   GET /api/admin/leases/:id
// @access  Private/Admin
router.get('/:id', async (req, res) => {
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

    res.status(200).json({
      status: 'success',
      data: { lease }
    });

  } catch (error) {
    console.error('Get admin lease error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Update lease status
// @route   PUT /api/admin/leases/:id/status
// @access  Private/Admin
router.put('/:id/status', [
  body('status').isIn(['draft', 'pending_tenant_approval', 'pending_landlord_approval', 'active', 'expired', 'terminated', 'cancelled']).withMessage('Invalid status')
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
    const { status } = req.body;

    const lease = await Lease.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'tenant', select: 'firstName lastName email phone' }
    ]);

    if (!lease) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Lease status updated successfully',
      data: { lease }
    });

  } catch (error) {
    console.error('Update lease status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Delete lease
// @route   DELETE /api/admin/leases/:id
// @access  Private/Admin
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const lease = await Lease.findByIdAndDelete(id);

    if (!lease) {
      return res.status(404).json({
        status: 'error',
        message: 'Lease not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Lease deleted successfully'
    });

  } catch (error) {
    console.error('Delete lease error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Bulk update leases
// @route   PUT /api/admin/leases/bulk
// @access  Private/Admin
router.put('/bulk', [
  body('leaseIds').isArray().withMessage('Lease IDs must be an array'),
  body('action').isIn(['activate', 'terminate', 'cancel', 'delete']).withMessage('Invalid action')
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

    const { leaseIds, action } = req.body;

    let updateData = {};
    let result;

    switch (action) {
      case 'activate':
        updateData = { status: 'active' };
        result = await Lease.updateMany(
          { _id: { $in: leaseIds } },
          updateData
        );
        break;

      case 'terminate':
        updateData = { status: 'terminated' };
        result = await Lease.updateMany(
          { _id: { $in: leaseIds } },
          updateData
        );
        break;

      case 'cancel':
        updateData = { status: 'cancelled' };
        result = await Lease.updateMany(
          { _id: { $in: leaseIds } },
          updateData
        );
        break;

      case 'delete':
        result = await Lease.deleteMany({ _id: { $in: leaseIds } });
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
    console.error('Bulk update leases error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get expiring leases
// @route   GET /api/admin/leases/expiring
// @access  Private/Admin
router.get('/expiring', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const expiringLeases = await Lease.getExpiringLeases(days);

    res.status(200).json({
      status: 'success',
      data: { leases: expiringLeases }
    });

  } catch (error) {
    console.error('Get expiring leases error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;
