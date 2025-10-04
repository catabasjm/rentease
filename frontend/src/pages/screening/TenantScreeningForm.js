import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  CreditCard, 
  DollarSign, 
  Briefcase, 
  Shield, 
  User, 
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Clock
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import axios from 'axios';
import toast from 'react-hot-toast';
import eventBus from '../../utils/eventBus';

const TenantScreeningForm = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [inquiry, setInquiry] = useState(null);
  const [prospectTenant, setProspectTenant] = useState(null);
  
  const [formData, setFormData] = useState({
    creditScore: '',
    income: '',
    employmentStatus: '',
    employmentDetails: '',
    references: [
      { name: '', relationship: '', contact: '' }
    ],
    backgroundCheck: {
      hasCriminalRecord: false,
      hasEvictionHistory: false,
      details: ''
    },
    additionalInfo: '',
    documents: []
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const inquiryId = searchParams.get('inquiry');
    if (inquiryId) {
      fetchInquiryDetails(inquiryId);
    } else {
      setLoading(false);
    }
  }, [searchParams]);

  const fetchInquiryDetails = async (inquiryId) => {
    try {
      const response = await axios.get(`/api/inquiries/${inquiryId}`);
      setInquiry(response.data.data.inquiry);
      
      // Check if prospect tenant exists
      try {
        const prospectResponse = await axios.get(`/api/prospect-tenants/by-inquiry/${inquiryId}`);
        setProspectTenant(prospectResponse.data.data.prospectTenant);
      } catch (prospectError) {
        // Prospect tenant doesn't exist yet, that's okay
        console.log('No prospect tenant found yet');
      }
    } catch (error) {
      console.error('Failed to fetch inquiry details:', error);
      toast.error('Failed to load inquiry details');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.creditScore) {
      newErrors.creditScore = 'Credit score is required';
    } else if (formData.creditScore < 300 || formData.creditScore > 850) {
      newErrors.creditScore = 'Credit score must be between 300-850';
    }

    if (!formData.income) {
      newErrors.income = 'Annual income is required';
    } else if (formData.income <= 0) {
      newErrors.income = 'Income must be greater than 0';
    }

    if (!formData.employmentStatus) {
      newErrors.employmentStatus = 'Employment status is required';
    }

    if (!formData.employmentDetails.trim()) {
      newErrors.employmentDetails = 'Employment details are required';
    }

    // Validate references
    formData.references.forEach((ref, index) => {
      if (!ref.name.trim() || !ref.relationship.trim() || !ref.contact.trim()) {
        newErrors[`reference_${index}`] = 'All reference fields are required';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleNestedInputChange = (parent, field, value) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  const handleReferenceChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      references: prev.references.map((ref, i) => 
        i === index ? { ...ref, [field]: value } : ref
      )
    }));
  };

  const addReference = () => {
    setFormData(prev => ({
      ...prev,
      references: [...prev.references, { name: '', relationship: '', contact: '' }]
    }));
  };

  const removeReference = (index) => {
    if (formData.references.length > 1) {
      setFormData(prev => ({
        ...prev,
        references: prev.references.filter((_, i) => i !== index)
      }));
    }
  };

  const calculateScore = () => {
    let score = 0;
    let factors = 0;

    // Credit score (40% weight)
    if (formData.creditScore) {
      const creditScore = parseInt(formData.creditScore);
      if (creditScore >= 750) score += 40;
      else if (creditScore >= 700) score += 35;
      else if (creditScore >= 650) score += 30;
      else if (creditScore >= 600) score += 20;
      else if (creditScore >= 550) score += 10;
      factors++;
    }

    // Income (30% weight)
    if (formData.income && inquiry?.property?.rentAmount) {
      const income = parseFloat(formData.income);
      const rentAmount = inquiry.property.rentAmount;
      const incomeRatio = income / (rentAmount * 12);
      if (incomeRatio >= 3) score += 30;
      else if (incomeRatio >= 2.5) score += 25;
      else if (incomeRatio >= 2) score += 20;
      else if (incomeRatio >= 1.5) score += 15;
      else score += 10;
      factors++;
    }

    // Employment status (20% weight)
    if (formData.employmentStatus) {
      switch (formData.employmentStatus) {
        case 'employed':
          score += 20;
          break;
        case 'self_employed':
          score += 15;
          break;
        case 'student':
          score += 10;
          break;
        case 'retired':
          score += 15;
          break;
        case 'unemployed':
          score += 5;
          break;
        default:
          score += 5; // Default score for unknown status
          break;
      }
      factors++;
    }

    // Background check (10% weight)
    if (!formData.backgroundCheck.hasCriminalRecord && !formData.backgroundCheck.hasEvictionHistory) {
      score += 10;
      factors++;
    }

    return factors > 0 ? Math.round(score) : 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fill in all required fields correctly');
      return;
    }

    if (!prospectTenant) {
      toast.error('You must be accepted as a prospect tenant first. Please wait for the landlord to respond to your inquiry.');
      return;
    }

    try {
      setSubmitting(true);
      
      const overallScore = calculateScore();
      const screeningResults = {
        creditScore: parseInt(formData.creditScore),
        income: parseFloat(formData.income),
        employmentStatus: formData.employmentStatus,
        employmentDetails: formData.employmentDetails,
        references: formData.references,
        backgroundCheck: {
          passed: !formData.backgroundCheck.hasCriminalRecord && !formData.backgroundCheck.hasEvictionHistory,
          hasCriminalRecord: formData.backgroundCheck.hasCriminalRecord,
          hasEvictionHistory: formData.backgroundCheck.hasEvictionHistory,
          details: formData.backgroundCheck.details
        },
        overallScore: overallScore,
        additionalInfo: formData.additionalInfo,
        submittedBy: 'tenant',
        submittedAt: new Date()
      };

      await axios.put(`/api/prospect-tenants/${prospectTenant._id}/screening`, {
        screeningResults: screeningResults,
        notes: 'Screening data submitted by tenant'
      });

      toast.success('Screening information submitted successfully!');
      
      // Emit event to notify screening dashboard
      eventBus.emit('screeningSubmitted', { 
        prospectTenantId: prospectTenant._id, 
        propertyId: prospectTenant.property?._id 
      });
      
      navigate('/inquiries');
    } catch (error) {
      console.error('Failed to submit screening:', error);
      toast.error('Failed to submit screening information');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!inquiry) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Inquiry Not Found</h1>
          <p className="text-gray-600 mb-4">The inquiry you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/inquiries')} variant="primary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Inquiries
          </Button>
        </div>
      </div>
    );
  }

  if (!prospectTenant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Clock className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Screening Not Available Yet</h1>
          <p className="text-gray-600 mb-4">
            You need to be accepted as a prospect tenant first. Please wait for the landlord to respond to your inquiry and accept you as a prospect.
          </p>
          <Button onClick={() => navigate('/inquiries')} variant="primary">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Inquiries
          </Button>
        </div>
      </div>
    );
  }

  const currentScore = calculateScore();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="secondary"
            onClick={() => navigate('/inquiries')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Inquiries
          </Button>
          
          <div className="bg-white rounded-lg shadow p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Tenant Screening Form
            </h1>
            <p className="text-gray-600 mb-4">
              Please provide your screening information for the property: <strong>{inquiry.property?.title}</strong>
            </p>
            
            {currentScore > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-blue-600 mr-2" />
                  <span className="text-blue-800 font-medium">
                    Your estimated screening score: <strong>{currentScore}/100</strong>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Screening Form */}
        <Card>
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Financial Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <DollarSign className="h-5 w-5 mr-2 text-green-600" />
                Financial Information
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Credit Score *
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="number"
                      min="300"
                      max="850"
                      value={formData.creditScore}
                      onChange={(e) => handleInputChange('creditScore', e.target.value)}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                        errors.creditScore ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="e.g., 750"
                    />
                  </div>
                  {errors.creditScore && (
                    <p className="mt-1 text-sm text-red-600">{errors.creditScore}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Annual Income (₱) *
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="number"
                      min="0"
                      value={formData.income}
                      onChange={(e) => handleInputChange('income', e.target.value)}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                        errors.income ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="e.g., 600000"
                    />
                  </div>
                  {errors.income && (
                    <p className="mt-1 text-sm text-red-600">{errors.income}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Employment Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Briefcase className="h-5 w-5 mr-2 text-blue-600" />
                Employment Information
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employment Status *
                  </label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <select
                      value={formData.employmentStatus}
                      onChange={(e) => handleInputChange('employmentStatus', e.target.value)}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 appearance-none ${
                        errors.employmentStatus ? 'border-red-500' : 'border-gray-300'
                      }`}
                    >
                      <option value="">Select status</option>
                      <option value="employed">Employed</option>
                      <option value="self_employed">Self Employed</option>
                      <option value="student">Student</option>
                      <option value="retired">Retired</option>
                      <option value="unemployed">Unemployed</option>
                    </select>
                  </div>
                  {errors.employmentStatus && (
                    <p className="mt-1 text-sm text-red-600">{errors.employmentStatus}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employment Details *
                  </label>
                  <textarea
                    value={formData.employmentDetails}
                    onChange={(e) => handleInputChange('employmentDetails', e.target.value)}
                    rows="3"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                      errors.employmentDetails ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Please provide details about your employment, company name, position, etc."
                  />
                  {errors.employmentDetails && (
                    <p className="mt-1 text-sm text-red-600">{errors.employmentDetails}</p>
                  )}
                </div>
              </div>
            </div>

            {/* References */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <User className="h-5 w-5 mr-2 text-purple-600" />
                References
              </h2>
              
              {formData.references.map((ref, index) => (
                <div key={index} className="mb-4 p-4 border border-gray-200 rounded-lg">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-medium text-gray-900">Reference {index + 1}</h3>
                    {formData.references.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeReference(index)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={ref.name}
                        onChange={(e) => handleReferenceChange(index, 'name', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        placeholder="Full name"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Relationship *
                      </label>
                      <input
                        type="text"
                        value={ref.relationship}
                        onChange={(e) => handleReferenceChange(index, 'relationship', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        placeholder="e.g., Former Landlord, Employer"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact Information *
                      </label>
                      <input
                        type="text"
                        value={ref.contact}
                        onChange={(e) => handleReferenceChange(index, 'contact', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        placeholder="Phone or email"
                      />
                    </div>
                  </div>
                  
                  {errors[`reference_${index}`] && (
                    <p className="mt-1 text-sm text-red-600">{errors[`reference_${index}`]}</p>
                  )}
                </div>
              ))}
              
              <Button
                type="button"
                variant="secondary"
                onClick={addReference}
                className="mt-2"
              >
                Add Another Reference
              </Button>
            </div>

            {/* Background Check */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Shield className="h-5 w-5 mr-2 text-red-600" />
                Background Information
              </h2>
              
              <div className="space-y-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="hasCriminalRecord"
                    checked={formData.backgroundCheck.hasCriminalRecord}
                    onChange={(e) => handleNestedInputChange('backgroundCheck', 'hasCriminalRecord', e.target.checked)}
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                  />
                  <label htmlFor="hasCriminalRecord" className="ml-2 block text-sm text-gray-700">
                    I have a criminal record
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="hasEvictionHistory"
                    checked={formData.backgroundCheck.hasEvictionHistory}
                    onChange={(e) => handleNestedInputChange('backgroundCheck', 'hasEvictionHistory', e.target.checked)}
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                  />
                  <label htmlFor="hasEvictionHistory" className="ml-2 block text-sm text-gray-700">
                    I have been evicted before
                  </label>
                </div>

                {(formData.backgroundCheck.hasCriminalRecord || formData.backgroundCheck.hasEvictionHistory) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Please provide details
                    </label>
                    <textarea
                      value={formData.backgroundCheck.details}
                      onChange={(e) => handleNestedInputChange('backgroundCheck', 'details', e.target.value)}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Please provide details about the circumstances..."
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Additional Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Additional Information
              </h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  value={formData.additionalInfo}
                  onChange={(e) => handleInputChange('additionalInfo', e.target.value)}
                  rows="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Any additional information you'd like to share with the landlord..."
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/inquiries')}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={submitting}
              >
                Submit Screening Information
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default TenantScreeningForm;
