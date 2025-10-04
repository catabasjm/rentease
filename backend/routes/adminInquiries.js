const express = require('express');
const { body, validationResult } = require('express-validator');
const Inquiry = require('../models/Inquiry');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin inquiry routes require admin role
router.use(protect);
router.use(authorize('admin'));

// @desc    Get all inquiries for admin
// @route   GET /api/admin/inquiries
// @access  Private/Admin
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.inquiryType) filter.inquiryType = req.query.inquiryType;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.urgent) filter.isUrgent = req.query.urgent === 'true';
    if (req.query.search) {
      filter.$or = [
        { subject: { $regex: req.query.search, $options: 'i' } },
        { message: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const inquiries = await Inquiry.find(filter)
      .populate('property', 'title address city barangay')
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
    console.error('Get admin inquiries error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get inquiry statistics
// @route   GET /api/admin/inquiries/stats
// @access  Private/Admin
router.get('/stats', async (req, res) => {
  try {
    const totalInquiries = await Inquiry.countDocuments();
    const pendingInquiries = await Inquiry.countDocuments({ status: 'pending' });
    const inProgressInquiries = await Inquiry.countDocuments({ status: 'in_progress' });
    const respondedInquiries = await Inquiry.countDocuments({ status: 'responded' });
    const closedInquiries = await Inquiry.countDocuments({ status: 'closed' });
    const cancelledInquiries = await Inquiry.countDocuments({ status: 'cancelled' });
    const urgentInquiries = await Inquiry.countDocuments({ 
      isUrgent: true, 
      status: { $in: ['pending', 'in_progress'] } 
    });

    // Get inquiries by type
    const inquiriesByType = await Inquiry.aggregate([
      { $group: { _id: '$inquiryType', count: { $sum: 1 } } }
    ]);

    // Get inquiries by priority
    const inquiriesByPriority = await Inquiry.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Get inquiries created in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentInquiries = await Inquiry.countDocuments({ 
      createdAt: { $gte: thirtyDaysAgo } 
    });

    // Get average response time
    const avgResponseTime = await Inquiry.aggregate([
      { $match: { lastResponseAt: { $exists: true } } },
      { $project: { 
        responseTime: { 
          $divide: [
            { $subtract: ['$lastResponseAt', '$createdAt'] }, 
            1000 * 60 * 60 * 24 // Convert to days
          ] 
        } 
      }},
      { $group: { _id: null, avgTime: { $avg: '$responseTime' } } }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        totalInquiries,
        pendingInquiries,
        inProgressInquiries,
        respondedInquiries,
        closedInquiries,
        cancelledInquiries,
        urgentInquiries,
        recentInquiries,
        avgResponseTime: avgResponseTime[0]?.avgTime || 0,
        inquiriesByType,
        inquiriesByPriority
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

// @desc    Get single inquiry for admin
// @route   GET /api/admin/inquiries/:id
// @access  Private/Admin
router.get('/:id', async (req, res) => {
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

    res.status(200).json({
      status: 'success',
      data: { inquiry }
    });

  } catch (error) {
    console.error('Get admin inquiry error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Update inquiry status
// @route   PUT /api/admin/inquiries/:id/status
// @access  Private/Admin
router.put('/:id/status', [
  body('status').isIn(['pending', 'in_progress', 'responded', 'closed', 'cancelled']).withMessage('Invalid status')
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

    const inquiry = await Inquiry.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'responses.responder', select: 'firstName lastName email' }
    ]);

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Inquiry status updated successfully',
      data: { inquiry }
    });

  } catch (error) {
    console.error('Update inquiry status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Update inquiry priority
// @route   PUT /api/admin/inquiries/:id/priority
// @access  Private/Admin
router.put('/:id/priority', [
  body('priority').isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority')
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
    const { priority } = req.body;

    const inquiry = await Inquiry.findByIdAndUpdate(
      id,
      { priority },
      { new: true, runValidators: true }
    ).populate([
      { path: 'property', select: 'title address city barangay' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email phone' },
      { path: 'responses.responder', select: 'firstName lastName email' }
    ]);

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Inquiry priority updated successfully',
      data: { inquiry }
    });

  } catch (error) {
    console.error('Update inquiry priority error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Delete inquiry
// @route   DELETE /api/admin/inquiries/:id
// @access  Private/Admin
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const inquiry = await Inquiry.findByIdAndDelete(id);

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Inquiry deleted successfully'
    });

  } catch (error) {
    console.error('Delete inquiry error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Bulk update inquiries
// @route   PUT /api/admin/inquiries/bulk
// @access  Private/Admin
router.put('/bulk', [
  body('inquiryIds').isArray().withMessage('Inquiry IDs must be an array'),
  body('action').isIn(['status', 'priority', 'delete']).withMessage('Invalid action')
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

    const { inquiryIds, action, ...actionData } = req.body;

    let updateData = {};
    let result;

    switch (action) {
      case 'status':
        updateData = { status: actionData.status };
        result = await Inquiry.updateMany(
          { _id: { $in: inquiryIds } },
          updateData
        );
        break;

      case 'priority':
        updateData = { priority: actionData.priority };
        result = await Inquiry.updateMany(
          { _id: { $in: inquiryIds } },
          updateData
        );
        break;

      case 'delete':
        result = await Inquiry.deleteMany({ _id: { $in: inquiryIds } });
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
    console.error('Bulk update inquiries error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get urgent inquiries
// @route   GET /api/admin/inquiries/urgent
// @access  Private/Admin
router.get('/urgent', async (req, res) => {
  try {
    const urgentInquiries = await Inquiry.getUrgentInquiries();

    res.status(200).json({
      status: 'success',
      data: { inquiries: urgentInquiries }
    });

  } catch (error) {
    console.error('Get urgent inquiries error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get overdue inquiries
// @route   GET /api/admin/inquiries/overdue
// @access  Private/Admin
router.get('/overdue', async (req, res) => {
  try {
    const overdueInquiries = await Inquiry.getOverdueInquiries();

    res.status(200).json({
      status: 'success',
      data: { inquiries: overdueInquiries }
    });

  } catch (error) {
    console.error('Get overdue inquiries error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Export inquiries data
// @route   GET /api/admin/inquiries/export
// @access  Private/Admin
router.get('/export', async (req, res) => {
  try {
    const { format = 'json' } = req.query;
    
    const inquiries = await Inquiry.find({})
      .populate('property', 'title address city barangay')
      .populate('tenant', 'firstName lastName email')
      .populate('landlord', 'firstName lastName email')
      .sort({ createdAt: -1 });

    if (format === 'csv') {
      // Convert to CSV format
      const csvHeader = 'ID,Subject,Type,Priority,Status,Property,Tenant,Landlord,Created At,Last Response\n';
      const csvData = inquiries.map(inquiry => 
        `${inquiry._id},"${inquiry.subject}",${inquiry.inquiryType},${inquiry.priority},${inquiry.status},"${inquiry.property?.title}","${inquiry.tenant?.firstName} ${inquiry.tenant?.lastName}","${inquiry.landlord?.firstName} ${inquiry.landlord?.lastName}",${inquiry.createdAt},${inquiry.lastResponseAt || ''}`
      ).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=inquiries.csv');
      res.send(csvHeader + csvData);
    } else {
      res.status(200).json({
        status: 'success',
        data: { inquiries }
      });
    }

  } catch (error) {
    console.error('Export inquiries error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;
