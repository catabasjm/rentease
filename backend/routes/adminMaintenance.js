const express = require('express');
const { body, validationResult } = require('express-validator');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin maintenance routes require admin role
router.use(protect);
router.use(authorize('admin'));

// @desc    Get all maintenance requests for admin
// @route   GET /api/admin/maintenance
// @access  Private/Admin
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.urgent) filter.isUrgent = req.query.urgent === 'true';
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { location: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const requests = await MaintenanceRequest.find(filter)
      .populate('property', 'title address city barangay')
      .populate('lease', 'title startDate endDate')
      .populate('tenant', 'firstName lastName email phone')
      .populate('landlord', 'firstName lastName email phone')
      .populate('assignedTo', 'firstName lastName email phone')
      .populate('createdBy', 'firstName lastName')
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
    console.error('Get admin maintenance requests error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get maintenance statistics
// @route   GET /api/admin/maintenance/stats
// @access  Private/Admin
router.get('/stats', async (req, res) => {
  try {
    const totalRequests = await MaintenanceRequest.countDocuments();
    const pendingRequests = await MaintenanceRequest.countDocuments({ status: 'pending' });
    const inProgressRequests = await MaintenanceRequest.countDocuments({ status: 'in_progress' });
    const completedRequests = await MaintenanceRequest.countDocuments({ status: 'completed' });
    const cancelledRequests = await MaintenanceRequest.countDocuments({ status: 'cancelled' });
    const rejectedRequests = await MaintenanceRequest.countDocuments({ status: 'rejected' });
    const urgentRequests = await MaintenanceRequest.countDocuments({ 
      isUrgent: true, 
      status: { $in: ['pending', 'in_progress'] } 
    });

    // Get requests by category
    const requestsByCategory = await MaintenanceRequest.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    // Get requests by priority
    const requestsByPriority = await MaintenanceRequest.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Get requests created in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentRequests = await MaintenanceRequest.countDocuments({ 
      createdAt: { $gte: thirtyDaysAgo } 
    });

    // Get total cost
    const totalCost = await MaintenanceRequest.aggregate([
      { $group: { _id: null, total: { $sum: '$actualCost.amount' } } }
    ]);

    // Get average completion time
    const avgCompletionTime = await MaintenanceRequest.aggregate([
      { $match: { status: 'completed', completedDate: { $exists: true } } },
      { $project: { 
        completionTime: { 
          $divide: [
            { $subtract: ['$completedDate', '$createdAt'] }, 
            1000 * 60 * 60 * 24 // Convert to days
          ] 
        } 
      }},
      { $group: { _id: null, avgTime: { $avg: '$completionTime' } } }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        totalRequests,
        pendingRequests,
        inProgressRequests,
        completedRequests,
        cancelledRequests,
        rejectedRequests,
        urgentRequests,
        recentRequests,
        totalCost: totalCost[0]?.total || 0,
        avgCompletionTime: avgCompletionTime[0]?.avgTime || 0,
        requestsByCategory,
        requestsByPriority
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

// @desc    Get single maintenance request for admin
// @route   GET /api/admin/maintenance/:id
// @access  Private/Admin
router.get('/:id', async (req, res) => {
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

    res.status(200).json({
      status: 'success',
      data: { request }
    });

  } catch (error) {
    console.error('Get admin maintenance request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Update maintenance request status
// @route   PUT /api/admin/maintenance/:id/status
// @access  Private/Admin
router.put('/:id/status', [
  body('status').isIn(['pending', 'in_progress', 'completed', 'cancelled', 'rejected']).withMessage('Invalid status')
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

    const updateData = { status };

    // Set completion date if status is completed
    if (status === 'completed') {
      updateData.completedDate = new Date();
    }

    const request = await MaintenanceRequest.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'lease', select: 'title startDate endDate' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'assignedTo', select: 'firstName lastName email phone' }
    ]);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Maintenance request status updated successfully',
      data: { request }
    });

  } catch (error) {
    console.error('Update maintenance request status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Assign maintenance request
// @route   PUT /api/admin/maintenance/:id/assign
// @access  Private/Admin
router.put('/:id/assign', [
  body('assignedTo').optional().isMongoId().withMessage('Valid assigned user ID is required'),
  body('contractor.name').optional().trim(),
  body('contractor.contact').optional().trim(),
  body('contractor.license').optional().trim(),
  body('contractor.notes').optional().trim(),
  body('scheduledDate').optional().isISO8601().withMessage('Valid scheduled date is required')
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
    const { assignedTo, contractor, scheduledDate } = req.body;

    const updateData = {};

    if (assignedTo) {
      updateData.assignedTo = assignedTo;
    }

    if (contractor) {
      updateData.contractor = contractor;
    }

    if (scheduledDate) {
      updateData.scheduledDate = new Date(scheduledDate);
    }

    const request = await MaintenanceRequest.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'lease', select: 'title startDate endDate' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'assignedTo', select: 'firstName lastName email phone' }
    ]);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Maintenance request assigned successfully',
      data: { request }
    });

  } catch (error) {
    console.error('Assign maintenance request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Update maintenance costs
// @route   PUT /api/admin/maintenance/:id/costs
// @access  Private/Admin
router.put('/:id/costs', [
  body('estimatedCost.amount').optional().isNumeric().withMessage('Estimated cost must be a number'),
  body('actualCost.amount').optional().isNumeric().withMessage('Actual cost must be a number')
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
    const { estimatedCost, actualCost } = req.body;

    const updateData = {};

    if (estimatedCost) {
      updateData.estimatedCost = {
        amount: estimatedCost.amount,
        currency: estimatedCost.currency || 'USD'
      };
    }

    if (actualCost) {
      updateData.actualCost = {
        amount: actualCost.amount,
        currency: actualCost.currency || 'USD'
      };
    }

    const request = await MaintenanceRequest.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'lease', select: 'title startDate endDate' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'assignedTo', select: 'firstName lastName email phone' }
    ]);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Maintenance costs updated successfully',
      data: { request }
    });

  } catch (error) {
    console.error('Update maintenance costs error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Delete maintenance request
// @route   DELETE /api/admin/maintenance/:id
// @access  Private/Admin
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const request = await MaintenanceRequest.findByIdAndDelete(id);

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance request not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Maintenance request deleted successfully'
    });

  } catch (error) {
    console.error('Delete maintenance request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Bulk update maintenance requests
// @route   PUT /api/admin/maintenance/bulk
// @access  Private/Admin
router.put('/bulk', [
  body('requestIds').isArray().withMessage('Request IDs must be an array'),
  body('action').isIn(['assign', 'status', 'priority', 'delete']).withMessage('Invalid action')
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

    const { requestIds, action, ...actionData } = req.body;

    let updateData = {};
    let result;

    switch (action) {
      case 'assign':
        updateData = { assignedTo: actionData.assignedTo };
        result = await MaintenanceRequest.updateMany(
          { _id: { $in: requestIds } },
          updateData
        );
        break;

      case 'status':
        updateData = { status: actionData.status };
        if (actionData.status === 'completed') {
          updateData.completedDate = new Date();
        }
        result = await MaintenanceRequest.updateMany(
          { _id: { $in: requestIds } },
          updateData
        );
        break;

      case 'priority':
        updateData = { priority: actionData.priority };
        result = await MaintenanceRequest.updateMany(
          { _id: { $in: requestIds } },
          updateData
        );
        break;

      case 'delete':
        result = await MaintenanceRequest.deleteMany({ _id: { $in: requestIds } });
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
    console.error('Bulk update maintenance requests error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get urgent maintenance requests
// @route   GET /api/admin/maintenance/urgent
// @access  Private/Admin
router.get('/urgent', async (req, res) => {
  try {
    const urgentRequests = await MaintenanceRequest.getUrgentRequests();

    res.status(200).json({
      status: 'success',
      data: { requests: urgentRequests }
    });

  } catch (error) {
    console.error('Get urgent maintenance requests error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get overdue maintenance requests
// @route   GET /api/admin/maintenance/overdue
// @access  Private/Admin
router.get('/overdue', async (req, res) => {
  try {
    const overdueRequests = await MaintenanceRequest.getOverdueRequests();

    res.status(200).json({
      status: 'success',
      data: { requests: overdueRequests }
    });

  } catch (error) {
    console.error('Get overdue maintenance requests error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;
