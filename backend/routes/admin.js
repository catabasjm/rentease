const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(protect);
router.use(authorize('admin'));

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isVerified !== undefined) filter.isVerified = req.query.isVerified === 'true';
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
    if (req.query.search) {
      filter.$or = [
        { firstName: { $regex: req.query.search, $options: 'i' } },
        { lastName: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { phone: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Date range filters
    if (req.query.createdFrom) {
      filter.createdAt = { ...filter.createdAt, $gte: new Date(req.query.createdFrom) };
    }
    if (req.query.createdTo) {
      filter.createdAt = { ...filter.createdAt, $lte: new Date(req.query.createdTo) };
    }

    // Last login filter
    if (req.query.lastLoginFrom) {
      filter.lastLogin = { ...filter.lastLogin, $gte: new Date(req.query.lastLoginFrom) };
    }
    if (req.query.lastLoginTo) {
      filter.lastLogin = { ...filter.lastLogin, $lte: new Date(req.query.lastLoginTo) };
    }

    const users = await User.find(filter)
      .select('-password -verificationToken -resetPasswordToken')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      data: {
        users,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get user statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalLandlords = await User.countDocuments({ role: 'landlord' });
    const totalTenants = await User.countDocuments({ role: 'tenant' });
    const verifiedUsers = await User.countDocuments({ isVerified: true });
    const activeUsers = await User.countDocuments({ isActive: true });

    // Get users registered in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentUsers = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    res.status(200).json({
      status: 'success',
      data: {
        totalUsers,
        totalLandlords,
        totalTenants,
        verifiedUsers,
        activeUsers,
        recentUsers,
        verificationRate: totalUsers > 0 ? ((verifiedUsers / totalUsers) * 100).toFixed(2) : 0
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Update user status
// @route   PUT /api/admin/users/:id/status
// @access  Private/Admin
router.put('/users/:id/status', [
  body('isActive').isBoolean().withMessage('isActive must be a boolean'),
  body('isVerified').optional().isBoolean().withMessage('isVerified must be a boolean')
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
    const { isActive, isVerified } = req.body;

    const updateData = { isActive };
    if (isVerified !== undefined) {
      updateData.isVerified = isVerified;
    }

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password -verificationToken -resetPasswordToken');

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'User status updated successfully',
      data: { user }
    });

  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Prevent admin from deleting themselves
    if (req.user.id === id) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete your own account'
      });
    }

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get user details
// @route   GET /api/admin/users/:id
// @access  Private/Admin
router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select('-password -verificationToken -resetPasswordToken');

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: { user }
    });

  } catch (error) {
    console.error('Get user details error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Create admin user
// @route   POST /api/admin/create-admin
// @access  Private/Admin
router.post('/create-admin', [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').matches(/^\+?[\d\s-()]+$/).withMessage('Please provide a valid phone number')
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

    const { firstName, lastName, email, password, phone } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'User already exists with this email'
      });
    }

    // Create admin user
    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      phone,
      role: 'admin',
      isVerified: true // Admin accounts are auto-verified
    });

    res.status(201).json({
      status: 'success',
      message: 'Admin user created successfully',
      data: {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified
        }
      }
    });

  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during admin creation'
    });
  }
});

// @desc    Bulk update users
// @route   PUT /api/admin/users/bulk
// @access  Private/Admin
router.put('/users/bulk', [
  body('userIds').isArray().withMessage('User IDs must be an array'),
  body('action').isIn(['activate', 'deactivate', 'verify', 'unverify', 'delete']).withMessage('Invalid action')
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

    const { userIds, action } = req.body;

    // Prevent admin from bulk updating themselves
    if (userIds.includes(req.user.id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot perform bulk actions on your own account'
      });
    }

    let updateData = {};
    let result;

    switch (action) {
      case 'activate':
        updateData = { isActive: true };
        result = await User.updateMany({ _id: { $in: userIds } }, updateData);
        break;

      case 'deactivate':
        updateData = { isActive: false };
        result = await User.updateMany({ _id: { $in: userIds } }, updateData);
        break;

      case 'verify':
        updateData = { isVerified: true };
        result = await User.updateMany({ _id: { $in: userIds } }, updateData);
        break;

      case 'unverify':
        updateData = { isVerified: false };
        result = await User.updateMany({ _id: { $in: userIds } }, updateData);
        break;

      case 'delete':
        result = await User.deleteMany({ _id: { $in: userIds } });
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
    console.error('Bulk update users error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get user activity logs
// @route   GET /api/admin/users/:id/activity
// @access  Private/Admin
router.get('/users/:id/activity', async (req, res) => {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // This would typically come from an activity log collection
    // For now, we'll return basic user information
    const user = await User.findById(id).select('-password -verificationToken -resetPasswordToken');
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Mock activity data - in a real app, this would come from activity logs
    const activities = [
      {
        id: '1',
        action: 'login',
        description: 'User logged in',
        timestamp: user.lastLogin || user.createdAt,
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0...'
      },
      {
        id: '2',
        action: 'profile_update',
        description: 'Profile updated',
        timestamp: user.updatedAt,
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0...'
      }
    ];

    res.status(200).json({
      status: 'success',
      data: {
        user,
        activities,
        pagination: {
          current: page,
          pages: 1,
          total: activities.length
        }
      }
    });

  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Export users data
// @route   GET /api/admin/users/export
// @access  Private/Admin
router.get('/users/export', async (req, res) => {
  try {
    const { format = 'json' } = req.query;
    
    const users = await User.find({})
      .select('-password -verificationToken -resetPasswordToken')
      .sort({ createdAt: -1 });

    if (format === 'csv') {
      // Convert to CSV format
      const csvHeader = 'ID,First Name,Last Name,Email,Phone,Role,Verified,Active,Created At,Last Login\n';
      const csvData = users.map(user => 
        `${user._id},${user.firstName},${user.lastName},${user.email},${user.phone || ''},${user.role},${user.isVerified},${user.isActive},${user.createdAt},${user.lastLogin || ''}`
      ).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=users.csv');
      res.send(csvHeader + csvData);
    } else {
      res.status(200).json({
        status: 'success',
        data: { users }
      });
    }

  } catch (error) {
    console.error('Export users error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

module.exports = router;
