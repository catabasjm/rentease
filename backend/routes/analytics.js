const express = require('express');
const { body, validationResult } = require('express-validator');
const Property = require('../models/Property');
const User = require('../models/User');
const Lease = require('../models/Lease');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const Inquiry = require('../models/Inquiry');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All analytics routes require authentication
router.use(protect);

// Helper function to get date range
const getDateRange = (period) => {
  const now = new Date();
  let startDate;

  switch (period) {
    case 'today':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'quarter':
      const quarter = Math.floor(now.getMonth() / 3);
      startDate = new Date(now.getFullYear(), quarter * 3, 1);
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    case 'custom':
      // Will be handled by custom date parameters
      return null;
    default:
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
  }

  return { startDate, endDate: now };
};

// Helper function to build user filter
const buildUserFilter = (user, userRole) => {
  if (userRole === 'admin') {
    return {}; // Admin can see all data
  } else if (userRole === 'landlord') {
    return { landlord: user.id };
  } else if (userRole === 'tenant') {
    return { tenant: user.id };
  }
  return {};
};

// @desc    Get basic metrics dashboard
// @route   GET /api/analytics/metrics
// @access  Private (Landlord, Admin)
router.get('/metrics', authorize('landlord', 'admin'), async (req, res) => {
  try {
    const { period = 'month', startDate, endDate } = req.query;
    const userRole = req.user.role;
    
    let dateRange;
    if (period === 'custom' && startDate && endDate) {
      dateRange = { startDate: new Date(startDate), endDate: new Date(endDate) };
    } else {
      dateRange = getDateRange(period);
    }

    const userFilter = buildUserFilter(req.user, userRole);

    // Property metrics
    const totalProperties = await Property.countDocuments(userFilter);
    const activeProperties = await Property.countDocuments({ ...userFilter, status: 'active' });
    const pendingProperties = await Property.countDocuments({ ...userFilter, status: 'pending' });
    const featuredProperties = await Property.countDocuments({ ...userFilter, isFeatured: true });

    // User metrics (for admin only)
    let userMetrics = {};
    if (userRole === 'admin') {
      userMetrics = {
        totalUsers: await User.countDocuments(),
        totalLandlords: await User.countDocuments({ role: 'landlord' }),
        totalTenants: await User.countDocuments({ role: 'tenant' }),
        verifiedUsers: await User.countDocuments({ isVerified: true }),
        activeUsers: await User.countDocuments({ isActive: true })
      };
    }

    // Lease metrics
    const leaseFilter = userRole === 'landlord' ? { landlord: req.user.id } : 
                       userRole === 'tenant' ? { tenant: req.user.id } : {};
    
    const totalLeases = await Lease.countDocuments(leaseFilter);
    const activeLeases = await Lease.countDocuments({ ...leaseFilter, status: 'active' });
    const expiredLeases = await Lease.countDocuments({ ...leaseFilter, status: 'expired' });
    const pendingLeases = await Lease.countDocuments({ ...leaseFilter, status: 'pending' });

    // Maintenance metrics
    const maintenanceFilter = userRole === 'landlord' ? { landlord: req.user.id } : 
                             userRole === 'tenant' ? { tenant: req.user.id } : {};
    
    const totalMaintenance = await MaintenanceRequest.countDocuments(maintenanceFilter);
    const pendingMaintenance = await MaintenanceRequest.countDocuments({ ...maintenanceFilter, status: 'pending' });
    const completedMaintenance = await MaintenanceRequest.countDocuments({ ...maintenanceFilter, status: 'completed' });
    const urgentMaintenance = await MaintenanceRequest.countDocuments({ ...maintenanceFilter, isUrgent: true });

    // Inquiry metrics
    const inquiryFilter = userRole === 'landlord' ? { landlord: req.user.id } : 
                         userRole === 'tenant' ? { tenant: req.user.id } : {};
    
    const totalInquiries = await Inquiry.countDocuments(inquiryFilter);
    const pendingInquiries = await Inquiry.countDocuments({ ...inquiryFilter, status: 'pending' });
    const respondedInquiries = await Inquiry.countDocuments({ ...inquiryFilter, status: 'responded' });

    // Revenue metrics (for landlords and admin)
    let revenueMetrics = {};
    if (userRole === 'landlord' || userRole === 'admin') {
      const revenueFilter = userRole === 'landlord' ? { landlord: req.user.id } : {};
      
      const activeLeasesForRevenue = await Lease.find({ 
        ...revenueFilter, 
        status: 'active' 
      }).select('monthlyRent startDate endDate');

      const totalMonthlyRevenue = activeLeasesForRevenue.reduce((sum, lease) => sum + lease.monthlyRent, 0);
      
      // Calculate total revenue for the period
      let totalPeriodRevenue = 0;
      activeLeasesForRevenue.forEach(lease => {
        const leaseStart = new Date(lease.startDate);
        const leaseEnd = new Date(lease.endDate);
        const periodStart = dateRange.startDate;
        const periodEnd = dateRange.endDate;
        
        // Calculate overlapping months
        const overlapStart = new Date(Math.max(leaseStart, periodStart));
        const overlapEnd = new Date(Math.min(leaseEnd, periodEnd));
        
        if (overlapStart <= overlapEnd) {
          const months = Math.ceil((overlapEnd - overlapStart) / (1000 * 60 * 60 * 24 * 30));
          totalPeriodRevenue += lease.monthlyRent * months;
        }
      });

      revenueMetrics = {
        totalMonthlyRevenue,
        totalPeriodRevenue,
        averageRent: totalMonthlyRevenue / Math.max(activeLeasesForRevenue.length, 1)
      };
    }

    // Recent activity (last 7 days)
    const recentActivityFilter = userRole === 'landlord' ? { landlord: req.user.id } : 
                                userRole === 'tenant' ? { tenant: req.user.id } : {};
    
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    
    const recentProperties = await Property.countDocuments({ 
      ...recentActivityFilter, 
      createdAt: { $gte: sevenDaysAgo } 
    });
    const recentLeases = await Lease.countDocuments({ 
      ...recentActivityFilter, 
      createdAt: { $gte: sevenDaysAgo } 
    });
    const recentMaintenance = await MaintenanceRequest.countDocuments({ 
      ...recentActivityFilter, 
      createdAt: { $gte: sevenDaysAgo } 
    });
    const recentInquiries = await Inquiry.countDocuments({ 
      ...recentActivityFilter, 
      createdAt: { $gte: sevenDaysAgo } 
    });

    res.status(200).json({
      status: 'success',
      data: {
        period,
        dateRange,
        properties: {
          total: totalProperties,
          active: activeProperties,
          pending: pendingProperties,
          featured: featuredProperties
        },
        users: userMetrics,
        leases: {
          total: totalLeases,
          active: activeLeases,
          expired: expiredLeases,
          pending: pendingLeases
        },
        maintenance: {
          total: totalMaintenance,
          pending: pendingMaintenance,
          completed: completedMaintenance,
          urgent: urgentMaintenance
        },
        inquiries: {
          total: totalInquiries,
          pending: pendingInquiries,
          responded: respondedInquiries
        },
        revenue: revenueMetrics,
        recentActivity: {
          properties: recentProperties,
          leases: recentLeases,
          maintenance: recentMaintenance,
          inquiries: recentInquiries
        }
      }
    });

  } catch (error) {
    console.error('Get metrics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get property analytics
// @route   GET /api/analytics/properties
// @access  Private (Landlord, Admin)
router.get('/properties', authorize('landlord', 'admin'), async (req, res) => {
  try {
    const { period = 'month', startDate, endDate } = req.query;
    const userRole = req.user.role;
    
    let dateRange;
    if (period === 'custom' && startDate && endDate) {
      dateRange = { startDate: new Date(startDate), endDate: new Date(endDate) };
    } else {
      dateRange = getDateRange(period);
    }

    const userFilter = buildUserFilter(req.user, userRole);

    // Properties by status
    const propertiesByStatus = await Property.aggregate([
      { $match: userFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Properties by type
    const propertiesByType = await Property.aggregate([
      { $match: userFilter },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    // Properties by location
    const propertiesByLocation = await Property.aggregate([
      { $match: userFilter },
      { $group: { _id: '$address.city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Properties created over time
    const propertiesOverTime = await Property.aggregate([
      { 
        $match: { 
          ...userFilter, 
          createdAt: { $gte: dateRange.startDate, $lte: dateRange.endDate } 
        } 
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Average rent by property type
    const averageRentByType = await Property.aggregate([
      { $match: userFilter },
      { $group: { _id: '$type', averageRent: { $avg: '$rent' } } }
    ]);

    // Top performing properties (by inquiries)
    const topPropertiesByInquiries = await Property.aggregate([
      { $match: userFilter },
      {
        $lookup: {
          from: 'inquiries',
          localField: '_id',
          foreignField: 'property',
          as: 'inquiries'
        }
      },
      {
        $project: {
          title: 1,
          address: 1,
          rent: 1,
          inquiryCount: { $size: '$inquiries' }
        }
      },
      { $sort: { inquiryCount: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        period,
        dateRange,
        propertiesByStatus,
        propertiesByType,
        propertiesByLocation,
        propertiesOverTime,
        averageRentByType,
        topPropertiesByInquiries
      }
    });

  } catch (error) {
    console.error('Get property analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get lease analytics
// @route   GET /api/analytics/leases
// @access  Private (Landlord, Admin)
router.get('/leases', authorize('landlord', 'admin'), async (req, res) => {
  try {
    const { period = 'month', startDate, endDate } = req.query;
    const userRole = req.user.role;
    
    let dateRange;
    if (period === 'custom' && startDate && endDate) {
      dateRange = { startDate: new Date(startDate), endDate: new Date(endDate) };
    } else {
      dateRange = getDateRange(period);
    }

    const userFilter = buildUserFilter(req.user, userRole);

    // Leases by status
    const leasesByStatus = await Lease.aggregate([
      { $match: userFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Leases over time
    const leasesOverTime = await Lease.aggregate([
      { 
        $match: { 
          ...userFilter, 
          createdAt: { $gte: dateRange.startDate, $lte: dateRange.endDate } 
        } 
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Revenue over time
    const revenueOverTime = await Lease.aggregate([
      { 
        $match: { 
          ...userFilter, 
          status: 'active',
          createdAt: { $gte: dateRange.startDate, $lte: dateRange.endDate } 
        } 
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          totalRevenue: { $sum: '$monthlyRent' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Lease duration analysis
    const leaseDurationAnalysis = await Lease.aggregate([
      { $match: userFilter },
      {
        $project: {
          duration: {
            $divide: [
              { $subtract: ['$endDate', '$startDate'] },
              1000 * 60 * 60 * 24 * 30 // Convert to months
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          averageDuration: { $avg: '$duration' },
          minDuration: { $min: '$duration' },
          maxDuration: { $max: '$duration' }
        }
      }
    ]);

    // Upcoming lease expirations
    const upcomingExpirations = await Lease.find({
      ...userFilter,
      status: 'active',
      endDate: {
        $gte: new Date(),
        $lte: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // Next 90 days
      }
    })
    .populate('property', 'title address')
    .populate('tenant', 'firstName lastName email')
    .sort({ endDate: 1 })
    .limit(20);

    res.status(200).json({
      status: 'success',
      data: {
        period,
        dateRange,
        leasesByStatus,
        leasesOverTime,
        revenueOverTime,
        leaseDurationAnalysis: leaseDurationAnalysis[0] || {},
        upcomingExpirations
      }
    });

  } catch (error) {
    console.error('Get lease analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get maintenance analytics
// @route   GET /api/analytics/maintenance
// @access  Private (Landlord, Admin)
router.get('/maintenance', authorize('landlord', 'admin'), async (req, res) => {
  try {
    const { period = 'month', startDate, endDate } = req.query;
    const userRole = req.user.role;
    
    let dateRange;
    if (period === 'custom' && startDate && endDate) {
      dateRange = { startDate: new Date(startDate), endDate: new Date(endDate) };
    } else {
      dateRange = getDateRange(period);
    }

    const userFilter = buildUserFilter(req.user, userRole);

    // Maintenance by status
    const maintenanceByStatus = await MaintenanceRequest.aggregate([
      { $match: userFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Maintenance by category
    const maintenanceByCategory = await MaintenanceRequest.aggregate([
      { $match: userFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    // Maintenance by priority
    const maintenanceByPriority = await MaintenanceRequest.aggregate([
      { $match: userFilter },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Maintenance over time
    const maintenanceOverTime = await MaintenanceRequest.aggregate([
      { 
        $match: { 
          ...userFilter, 
          createdAt: { $gte: dateRange.startDate, $lte: dateRange.endDate } 
        } 
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Average resolution time
    const resolutionTimeAnalysis = await MaintenanceRequest.aggregate([
      { 
        $match: { 
          ...userFilter, 
          status: 'completed',
          updatedAt: { $exists: true }
        } 
      },
      {
        $project: {
          resolutionTime: {
            $divide: [
              { $subtract: ['$updatedAt', '$createdAt'] },
              1000 * 60 * 60 * 24 // Convert to days
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          averageResolutionTime: { $avg: '$resolutionTime' },
          minResolutionTime: { $min: '$resolutionTime' },
          maxResolutionTime: { $max: '$resolutionTime' }
        }
      }
    ]);

    // Cost analysis
    const costAnalysis = await MaintenanceRequest.aggregate([
      { 
        $match: { 
          ...userFilter, 
          status: 'completed',
          actualCost: { $gt: 0 }
        } 
      },
      {
        $group: {
          _id: null,
          totalCost: { $sum: '$actualCost' },
          averageCost: { $avg: '$actualCost' },
          minCost: { $min: '$actualCost' },
          maxCost: { $max: '$actualCost' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Top properties by maintenance requests
    const topPropertiesByMaintenance = await MaintenanceRequest.aggregate([
      { $match: userFilter },
      {
        $lookup: {
          from: 'properties',
          localField: 'property',
          foreignField: '_id',
          as: 'property'
        }
      },
      { $unwind: '$property' },
      {
        $group: {
          _id: '$property._id',
          title: { $first: '$property.title' },
          address: { $first: '$property.address' },
          requestCount: { $sum: 1 }
        }
      },
      { $sort: { requestCount: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        period,
        dateRange,
        maintenanceByStatus,
        maintenanceByCategory,
        maintenanceByPriority,
        maintenanceOverTime,
        resolutionTimeAnalysis: resolutionTimeAnalysis[0] || {},
        costAnalysis: costAnalysis[0] || {},
        topPropertiesByMaintenance
      }
    });

  } catch (error) {
    console.error('Get maintenance analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Get inquiry analytics
// @route   GET /api/analytics/inquiries
// @access  Private (Landlord, Admin)
router.get('/inquiries', authorize('landlord', 'admin'), async (req, res) => {
  try {
    const { period = 'month', startDate, endDate } = req.query;
    const userRole = req.user.role;
    
    let dateRange;
    if (period === 'custom' && startDate && endDate) {
      dateRange = { startDate: new Date(startDate), endDate: new Date(endDate) };
    } else {
      dateRange = getDateRange(period);
    }

    const userFilter = buildUserFilter(req.user, userRole);

    // Inquiries by status
    const inquiriesByStatus = await Inquiry.aggregate([
      { $match: userFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Inquiries by type
    const inquiriesByType = await Inquiry.aggregate([
      { $match: userFilter },
      { $group: { _id: '$inquiryType', count: { $sum: 1 } } }
    ]);

    // Inquiries by priority
    const inquiriesByPriority = await Inquiry.aggregate([
      { $match: userFilter },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Inquiries over time
    const inquiriesOverTime = await Inquiry.aggregate([
      { 
        $match: { 
          ...userFilter, 
          createdAt: { $gte: dateRange.startDate, $lte: dateRange.endDate } 
        } 
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Average response time
    const responseTimeAnalysis = await Inquiry.aggregate([
      { 
        $match: { 
          ...userFilter, 
          status: 'responded',
          lastResponseAt: { $exists: true }
        } 
      },
      {
        $project: {
          responseTime: {
            $divide: [
              { $subtract: ['$lastResponseAt', '$createdAt'] },
              1000 * 60 * 60 * 24 // Convert to days
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          averageResponseTime: { $avg: '$responseTime' },
          minResponseTime: { $min: '$responseTime' },
          maxResponseTime: { $max: '$responseTime' }
        }
      }
    ]);

    // Top properties by inquiries
    const topPropertiesByInquiries = await Inquiry.aggregate([
      { $match: userFilter },
      {
        $lookup: {
          from: 'properties',
          localField: 'property',
          foreignField: '_id',
          as: 'property'
        }
      },
      { $unwind: '$property' },
      {
        $group: {
          _id: '$property._id',
          title: { $first: '$property.title' },
          address: { $first: '$property.address' },
          inquiryCount: { $sum: 1 }
        }
      },
      { $sort: { inquiryCount: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        period,
        dateRange,
        inquiriesByStatus,
        inquiriesByType,
        inquiriesByPriority,
        inquiriesOverTime,
        responseTimeAnalysis: responseTimeAnalysis[0] || {},
        topPropertiesByInquiries
      }
    });

  } catch (error) {
    console.error('Get inquiry analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// @desc    Generate comprehensive report
// @route   POST /api/analytics/reports
// @access  Private (Landlord, Admin)
router.post('/reports', [
  body('reportType').isIn(['comprehensive', 'properties', 'leases', 'maintenance', 'inquiries', 'financial']).withMessage('Invalid report type'),
  body('period').isIn(['week', 'month', 'quarter', 'year', 'custom']).withMessage('Invalid period'),
  body('format').isIn(['json', 'csv', 'pdf']).withMessage('Invalid format')
], authorize('landlord', 'admin'), async (req, res) => {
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

    const { reportType, period, format, startDate, endDate, includeCharts } = req.body;
    const userRole = req.user.role;

    let dateRange;
    if (period === 'custom' && startDate && endDate) {
      dateRange = { startDate: new Date(startDate), endDate: new Date(endDate) };
    } else {
      dateRange = getDateRange(period);
    }

    const userFilter = buildUserFilter(req.user, userRole);

    // Generate report data based on type
    let reportData = {};

    if (reportType === 'comprehensive' || reportType === 'properties') {
      const propertiesByStatus = await Property.aggregate([
        { $match: userFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);

      const propertiesByType = await Property.aggregate([
        { $match: userFilter },
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ]);

      reportData.properties = {
        byStatus: propertiesByStatus,
        byType: propertiesByType,
        total: await Property.countDocuments(userFilter)
      };
    }

    if (reportType === 'comprehensive' || reportType === 'leases') {
      const leasesByStatus = await Lease.aggregate([
        { $match: userFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);

      const activeLeases = await Lease.find({ 
        ...userFilter, 
        status: 'active' 
      }).select('monthlyRent startDate endDate');

      const totalMonthlyRevenue = activeLeases.reduce((sum, lease) => sum + lease.monthlyRent, 0);

      reportData.leases = {
        byStatus: leasesByStatus,
        total: await Lease.countDocuments(userFilter),
        totalMonthlyRevenue,
        averageRent: totalMonthlyRevenue / Math.max(activeLeases.length, 1)
      };
    }

    if (reportType === 'comprehensive' || reportType === 'maintenance') {
      const maintenanceByStatus = await MaintenanceRequest.aggregate([
        { $match: userFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);

      const maintenanceByCategory = await MaintenanceRequest.aggregate([
        { $match: userFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]);

      reportData.maintenance = {
        byStatus: maintenanceByStatus,
        byCategory: maintenanceByCategory,
        total: await MaintenanceRequest.countDocuments(userFilter)
      };
    }

    if (reportType === 'comprehensive' || reportType === 'inquiries') {
      const inquiriesByStatus = await Inquiry.aggregate([
        { $match: userFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);

      const inquiriesByType = await Inquiry.aggregate([
        { $match: userFilter },
        { $group: { _id: '$inquiryType', count: { $sum: 1 } } }
      ]);

      reportData.inquiries = {
        byStatus: inquiriesByStatus,
        byType: inquiriesByType,
        total: await Inquiry.countDocuments(userFilter)
      };
    }

    if (reportType === 'financial' || reportType === 'comprehensive') {
      const activeLeases = await Lease.find({ 
        ...userFilter, 
        status: 'active' 
      }).select('monthlyRent startDate endDate');

      const totalMonthlyRevenue = activeLeases.reduce((sum, lease) => sum + lease.monthlyRent, 0);

      // Calculate period revenue
      let totalPeriodRevenue = 0;
      activeLeases.forEach(lease => {
        const leaseStart = new Date(lease.startDate);
        const leaseEnd = new Date(lease.endDate);
        const periodStart = dateRange.startDate;
        const periodEnd = dateRange.endDate;
        
        const overlapStart = new Date(Math.max(leaseStart, periodStart));
        const overlapEnd = new Date(Math.min(leaseEnd, periodEnd));
        
        if (overlapStart <= overlapEnd) {
          const months = Math.ceil((overlapEnd - overlapStart) / (1000 * 60 * 60 * 24 * 30));
          totalPeriodRevenue += lease.monthlyRent * months;
        }
      });

      reportData.financial = {
        totalMonthlyRevenue,
        totalPeriodRevenue,
        averageRent: totalMonthlyRevenue / Math.max(activeLeases.length, 1),
        activeLeases: activeLeases.length
      };
    }

    // Add metadata
    reportData.metadata = {
      reportType,
      period,
      dateRange,
      generatedAt: new Date(),
      generatedBy: req.user.id,
      userRole
    };

    // Handle different formats
    if (format === 'csv') {
      // Convert to CSV format
      const csvData = convertToCSV(reportData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${reportType}-report-${Date.now()}.csv`);
      res.send(csvData);
    } else if (format === 'pdf') {
      // For PDF generation, you would typically use a library like puppeteer or pdfkit
      // For now, return JSON with a note about PDF generation
      res.status(200).json({
        status: 'success',
        message: 'PDF generation not implemented yet',
        data: reportData
      });
    } else {
      res.status(200).json({
        status: 'success',
        data: reportData
      });
    }

  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error'
    });
  }
});

// Helper function to convert data to CSV
const convertToCSV = (data) => {
  let csv = '';
  
  // Add metadata
  csv += 'Report Type,Period,Generated At\n';
  csv += `${data.metadata.reportType},${data.metadata.period},${data.metadata.generatedAt}\n\n`;
  
  // Add properties data
  if (data.properties) {
    csv += 'Properties\n';
    csv += 'Status,Count\n';
    data.properties.byStatus.forEach(item => {
      csv += `${item._id},${item.count}\n`;
    });
    csv += '\n';
  }
  
  // Add leases data
  if (data.leases) {
    csv += 'Leases\n';
    csv += 'Status,Count\n';
    data.leases.byStatus.forEach(item => {
      csv += `${item._id},${item.count}\n`;
    });
    csv += `Total Monthly Revenue,${data.leases.totalMonthlyRevenue}\n`;
    csv += `Average Rent,${data.leases.averageRent}\n\n`;
  }
  
  // Add maintenance data
  if (data.maintenance) {
    csv += 'Maintenance\n';
    csv += 'Status,Count\n';
    data.maintenance.byStatus.forEach(item => {
      csv += `${item._id},${item.count}\n`;
    });
    csv += '\n';
  }
  
  // Add inquiries data
  if (data.inquiries) {
    csv += 'Inquiries\n';
    csv += 'Status,Count\n';
    data.inquiries.byStatus.forEach(item => {
      csv += `${item._id},${item.count}\n`;
    });
    csv += '\n';
  }
  
  return csv;
};

module.exports = router;
