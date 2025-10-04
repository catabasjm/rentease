const express = require('express');
const { body, validationResult } = require('express-validator');
const ProspectTenant = require('../models/ProspectTenant');
const TenantProperty = require('../models/TenantProperty');
const Inquiry = require('../models/Inquiry');
const Property = require('../models/Property');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { sendEmail } = require('../services/emailService');

const router = express.Router();

// @desc    Clean up orphaned prospect tenants (those without valid inquiries)
// @route   POST /api/prospect-tenants/cleanup
// @access  Private (Landlord, Admin)
router.post('/cleanup', protect, async (req, res) => {
  try {
    // Find all prospect tenants
    const prospectTenants = await ProspectTenant.find({}).populate('inquiry');
    
    // Find orphaned prospect tenants (those where inquiry is null or doesn't exist)
    const orphanedProspectTenants = prospectTenants.filter(prospect => !prospect.inquiry);
    
    if (orphanedProspectTenants.length > 0) {
      // Delete orphaned prospect tenants
      const orphanedIds = orphanedProspectTenants.map(prospect => prospect._id);
      await ProspectTenant.deleteMany({ _id: { $in: orphanedIds } });
      
      console.log(`Cleaned up ${orphanedProspectTenants.length} orphaned prospect tenants`);
      
      res.status(200).json({
        status: 'success',
        message: `Cleaned up ${orphanedProspectTenants.length} orphaned prospect tenants`,
        data: { deletedCount: orphanedProspectTenants.length }
      });
    } else {
      res.status(200).json({
        status: 'success',
        message: 'No orphaned prospect tenants found',
        data: { deletedCount: 0 }
      });
    }
    
  } catch (error) {
    console.error('Cleanup orphaned prospect tenants error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error during cleanup'
    });
  }
});

// @desc    Get prospect tenant by inquiry ID (for tenant screening form)
// @route   GET /api/prospect-tenants/by-inquiry/:inquiryId
// @access  Private (Tenant - own inquiry, Landlord - own property, Admin)
router.get('/by-inquiry/:inquiryId', protect, async (req, res) => {
  try {
    const prospectTenant = await ProspectTenant.findOne({ inquiry: req.params.inquiryId })
      .populate('property', 'title address city barangay rentAmount')
      .populate('tenant', 'firstName lastName email phone')
      .populate('landlord', 'firstName lastName email')
      .populate('inquiry', 'subject message inquiryType');

    if (!prospectTenant) {
      return res.status(404).json({
        status: 'error',
        message: 'Prospect tenant not found for this inquiry'
      });
    }

    // Check authorization
    const canView = req.user.role === 'admin' || 
                   (req.user.role === 'tenant' && prospectTenant.tenant._id.toString() === req.user.id) ||
                   (req.user.role === 'landlord' && prospectTenant.landlord._id.toString() === req.user.id);

    if (!canView) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    res.status(200).json({
      status: 'success',
      data: { prospectTenant }
    });

  } catch (error) {
    console.error('Get prospect tenant by inquiry error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while fetching prospect tenant'
    });
  }
});

// @desc    Get all prospect tenants for a landlord
// @route   GET /api/prospect-tenants
// @access  Private (Landlord, Admin)
router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    
    if (req.user.role === 'landlord') {
      filter.landlord = req.user.id;
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    // Add filters
    if (req.query.property) filter.property = req.query.property;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.isWalkIn) filter.isWalkIn = req.query.isWalkIn === 'true';

    const prospectTenants = await ProspectTenant.find(filter)
      .populate('property', 'title address city barangay rentAmount')
      .populate('tenant', 'firstName lastName email phone')
      .populate('landlord', 'firstName lastName email')
      .populate('inquiry', 'subject message inquiryType')
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      data: { prospectTenants }
    });

  } catch (error) {
    console.error('Get prospect tenants error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while fetching prospect tenants'
    });
  }
});

// @desc    Accept inquiry as prospect tenant
// @route   POST /api/prospect-tenants/accept/:inquiryId
// @access  Private (Landlord - own property)
router.post('/accept/:inquiryId', protect, authorize('landlord'), async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.inquiryId)
      .populate('property')
      .populate('tenant')
      .populate('landlord');

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    // Check if landlord owns the property
    if (inquiry.property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to accept this inquiry'
      });
    }

    // Check if already exists as prospect tenant
    const existingProspect = await ProspectTenant.findOne({
      inquiry: inquiry._id,
      tenant: inquiry.tenant._id,
      property: inquiry.property._id
    });

    if (existingProspect) {
      return res.status(400).json({
        status: 'error',
        message: 'Tenant is already a prospect for this property'
      });
    }

    // Extract screening data from inquiry if available
    let screeningResults = null;
    let overallScore = null;
    
    if (inquiry.screeningData && Object.keys(inquiry.screeningData).length > 0) {
      screeningResults = {
        creditScore: inquiry.screeningData.creditScore || null,
        income: inquiry.screeningData.annualIncome || null,
        employmentStatus: inquiry.screeningData.employmentStatus || null,
        employmentDetails: inquiry.screeningData.employmentDetails || null,
        references: inquiry.screeningData.references || [],
        backgroundCheck: {
          passed: !(inquiry.screeningData.backgroundCheck?.hasCriminalRecord || inquiry.screeningData.backgroundCheck?.hasEvictionHistory),
          hasCriminalRecord: inquiry.screeningData.backgroundCheck?.hasCriminalRecord || false,
          hasEvictionHistory: inquiry.screeningData.backgroundCheck?.hasEvictionHistory || false,
          details: inquiry.screeningData.backgroundCheck?.details || null
        },
        additionalInfo: inquiry.screeningData.additionalInfo || null,
        submittedBy: 'tenant'
      };
      
      overallScore = inquiry.screeningData.overallScore || null;
    }

    // Create prospect tenant with extracted screening data
    const prospectTenant = await ProspectTenant.create({
      property: inquiry.property._id,
      tenant: inquiry.tenant._id,
      landlord: req.user.id,
      inquiry: inquiry._id,
      status: screeningResults ? 'screened' : 'prospect',
      screeningResults: screeningResults,
      overallScore: overallScore,
      screeningDate: screeningResults ? new Date() : null,
      isWalkIn: false,
      notes: screeningResults ? 'Tenant accepted as prospect with screening data' : 'Tenant accepted as prospect - screening pending'
    });

    // Update inquiry status
    await Inquiry.findByIdAndUpdate(inquiry._id, {
      status: 'responded'
    });

    // Populate the created prospect tenant
    await prospectTenant.populate([
      { path: 'property', select: 'title address city barangay rentAmount' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email' },
      { path: 'inquiry', select: 'subject message inquiryType' }
    ]);

    res.status(201).json({
      status: 'success',
      message: 'Tenant accepted as prospect successfully',
      data: { prospectTenant }
    });

  } catch (error) {
    console.error('Accept prospect tenant error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while accepting prospect tenant'
    });
  }
});

// @desc    Reject inquiry
// @route   POST /api/prospect-tenants/reject/:inquiryId
// @access  Private (Landlord - own property)
router.post('/reject/:inquiryId', protect, authorize('landlord'), async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.inquiryId)
      .populate('property');

    if (!inquiry) {
      return res.status(404).json({
        status: 'error',
        message: 'Inquiry not found'
      });
    }

    // Check if landlord owns the property
    if (inquiry.property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to reject this inquiry'
      });
    }

    // Update inquiry status
    await Inquiry.findByIdAndUpdate(inquiry._id, {
      status: 'rejected',
      rejectionReason: req.body.reason || 'Rejected by landlord'
    });

    res.status(200).json({
      status: 'success',
      message: 'Inquiry rejected successfully'
    });

  } catch (error) {
    console.error('Reject inquiry error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while rejecting inquiry'
    });
  }
});

// @desc    Send walk-in invitation
// @route   POST /api/prospect-tenants/invite
// @access  Private (Landlord - own property)
router.post('/invite', [
  body('propertyId').isMongoId().withMessage('Valid property ID is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('message').optional().trim()
], protect, authorize('landlord'), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { propertyId, email, message } = req.body;

    // Verify property exists and belongs to landlord
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    if (property.landlord.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to invite for this property'
      });
    }

    // Check if user exists with this email
    let user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'No user found with this email address'
      });
    }

    // Create prospect tenant for walk-in
    const prospectTenant = await ProspectTenant.create({
      property: propertyId,
      tenant: user._id,
      landlord: req.user.id,
      inquiry: null, // No inquiry for walk-ins
      status: 'prospect',
      isWalkIn: true,
      invitedBy: req.user.id,
      invitedAt: new Date(),
      notes: message
    });

    // Send invitation email
    const invitationLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/inquiries/create?property=${propertyId}`;
    
    await sendEmail({
      to: email,
      subject: `Property Inquiry Invitation - ${property.title}`,
      html: `
        <h2>Property Inquiry Invitation</h2>
        <p>You have been invited to submit an inquiry for the following property:</p>
        <h3>${property.title}</h3>
        <p><strong>Address:</strong> ${property.address.street}, ${property.address.city}</p>
        <p><strong>Monthly Rent:</strong> ₱${property.rentAmount?.toLocaleString()}</p>
        ${message ? `<p><strong>Message from landlord:</strong> ${message}</p>` : ''}
        <p>Click the link below to submit your inquiry:</p>
        <a href="${invitationLink}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Submit Inquiry</a>
        <p>This link will automatically select the property for you.</p>
      `
    });

    res.status(201).json({
      status: 'success',
      message: 'Invitation sent successfully',
      data: { prospectTenant }
    });

  } catch (error) {
    console.error('Send invitation error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while sending invitation'
    });
  }
});

// @desc    Update prospect tenant screening results
// @route   PUT /api/prospect-tenants/:id/screening
// @access  Private (Landlord - own property, Admin)
router.put('/:id/screening', [
  body('screeningResults.creditScore').optional().isInt({ min: 300, max: 850 }),
  body('screeningResults.income').optional().isFloat({ min: 0 }),
  body('screeningResults.employmentStatus').optional().isIn(['employed', 'self_employed', 'unemployed', 'student', 'retired']),
  body('screeningResults.employmentDetails').optional().trim(),
  body('screeningResults.references').optional().isArray(),
  body('screeningResults.backgroundCheck.passed').optional().isBoolean(),
  body('screeningResults.backgroundCheck.hasCriminalRecord').optional().isBoolean(),
  body('screeningResults.backgroundCheck.hasEvictionHistory').optional().isBoolean(),
  body('screeningResults.backgroundCheck.details').optional().trim(),
  body('screeningResults.overallScore').optional().isInt({ min: 0, max: 100 }),
  body('screeningResults.additionalInfo').optional().trim(),
  body('screeningResults.submittedBy').optional().isIn(['tenant', 'landlord']),
  body('notes').optional().trim()
], protect, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const prospectTenant = await ProspectTenant.findById(req.params.id);

    if (!prospectTenant) {
      return res.status(404).json({
        status: 'error',
        message: 'Prospect tenant not found'
      });
    }

    // Check authorization
    const canUpdate = req.user.role === 'admin' || 
                     (req.user.role === 'landlord' && prospectTenant.landlord.toString() === req.user.id) ||
                     (req.user.role === 'tenant' && prospectTenant.tenant.toString() === req.user.id);

    if (!canUpdate) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to update this prospect tenant'
      });
    }

    // Update screening results
    const updateData = {
      screeningResults: req.body.screeningResults,
      screeningDate: new Date(),
      status: 'screened',
      notes: req.body.notes
    };

    const updatedProspectTenant = await ProspectTenant.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate([
      { path: 'property', select: 'title address city barangay rentAmount' },
      { path: 'tenant', select: 'firstName lastName email phone' },
      { path: 'landlord', select: 'firstName lastName email' }
    ]);

    res.status(200).json({
      status: 'success',
      message: 'Screening results updated successfully',
      data: { prospectTenant: updatedProspectTenant }
    });

  } catch (error) {
    console.error('Update screening error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while updating screening results'
    });
  }
});

// @desc    Process prospect tenants for property (approve winner, reject others)
// @route   POST /api/prospect-tenants/process/:propertyId
// @access  Private (Landlord - own property, Admin)
router.post('/process/:propertyId', protect, async (req, res) => {
  try {
    const property = await Property.findById(req.params.propertyId);

    if (!property) {
      return res.status(404).json({
        status: 'error',
        message: 'Property not found'
      });
    }

    // Check authorization
    const canProcess = req.user.role === 'admin' || 
                      (req.user.role === 'landlord' && property.landlord.toString() === req.user.id);

    if (!canProcess) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to process prospect tenants for this property'
      });
    }

    // Get all screened prospect tenants for this property
    const prospectTenants = await ProspectTenant.find({
      property: req.params.propertyId,
      status: 'screened'
    }).populate('tenant');

    if (prospectTenants.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No screened prospect tenants found for this property'
      });
    }

    // Find the winner (highest percentage score)
    const winner = prospectTenants.reduce((prev, current) => {
      const prevScore = prev.screeningResults?.overallScore || 0;
      const currentScore = current.screeningResults?.overallScore || 0;
      return currentScore > prevScore ? current : prev;
    });

    // If only one prospect, approve them regardless of score
    if (prospectTenants.length === 1) {
      const singleProspect = prospectTenants[0];
      
      // Create tenant-property relationship
      const tenantProperty = await TenantProperty.create({
        property: req.params.propertyId,
        tenant: singleProspect.tenant._id,
        landlord: req.user.id,
        prospectTenant: singleProspect._id,
        leaseStartDate: new Date(),
        leaseEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        monthlyRent: property.rentAmount,
        securityDeposit: property.rentAmount, // 1 month rent as deposit
        screeningScore: singleProspect.screeningResults.overallScore
      });

      // Update prospect tenant status
      await ProspectTenant.findByIdAndUpdate(singleProspect._id, {
        status: 'approved',
        approvedDate: new Date()
      });

      res.status(200).json({
        status: 'success',
        message: 'Single prospect tenant approved successfully',
        data: { 
          approvedTenant: singleProspect,
          tenantProperty
        }
      });

    } else {
      // Multiple prospects - approve winner, reject others
      const results = [];

      // Approve winner
      const tenantProperty = await TenantProperty.create({
        property: req.params.propertyId,
        tenant: winner.tenant._id,
        landlord: req.user.id,
        prospectTenant: winner._id,
        leaseStartDate: new Date(),
        leaseEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        monthlyRent: property.rentAmount,
        securityDeposit: property.rentAmount,
        screeningScore: winner.screeningResults.overallScore
      });

      await ProspectTenant.findByIdAndUpdate(winner._id, {
        status: 'approved',
        approvedDate: new Date()
      });

      results.push({ prospectTenant: winner, status: 'approved' });

      // Reject others
      const rejectedIds = prospectTenants
        .filter(pt => pt._id.toString() !== winner._id.toString())
        .map(pt => pt._id);

      await ProspectTenant.updateMany(
        { _id: { $in: rejectedIds } },
        { 
          status: 'rejected',
          rejectionReason: 'Outscored by another applicant'
        }
      );

      const rejected = await ProspectTenant.find({ _id: { $in: rejectedIds } });
      results.push(...rejected.map(pt => ({ prospectTenant: pt, status: 'rejected' })));

      res.status(200).json({
        status: 'success',
        message: 'Prospect tenants processed successfully',
        data: { 
          results,
          tenantProperty
        }
      });
    }

  } catch (error) {
    console.error('Process prospect tenants error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while processing prospect tenants'
    });
  }
});

module.exports = router;
