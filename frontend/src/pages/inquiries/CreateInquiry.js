import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  MessageSquare, 
  Home,
  Calendar,
  Clock,
  Phone,
  Mail,
  Paperclip,
  Send,
  ChevronLeft,
  CreditCard,
  DollarSign,
  Briefcase,
  User,
  Shield,
  XCircle,
  Plus
} from 'lucide-react';

const CreateInquiry = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [existingInquiries, setExistingInquiries] = useState([]);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    setValue,
    watch,
    reset
  } = useForm({
    mode: 'onSubmit',
    defaultValues: {
      property: '',
      inquiryType: user?.role === 'tenant' ? 'rental_application' : '',
      priority: 'medium',
      subject: '',
      message: '',
      screeningData: {
        creditScore: '',
        annualIncome: '',
        employmentStatus: '',
        employmentDetails: '',
        references: [],
        backgroundCheck: {
          hasCriminalRecord: false,
          hasEvictionHistory: false,
          details: ''
        },
        additionalInfo: ''
      }
    }
  });

  const watchProperty = watch('property');
  const watchInquiryType = watch('inquiryType');

  useEffect(() => {
    if (user?.role !== 'tenant') {
      toast.error('Only tenants can submit inquiries.');
      navigate('/dashboard');
    }

    fetchProperties();
  }, [user, navigate]);

  useEffect(() => {
    // Auto-select property from URL params if available
    const urlParams = new URLSearchParams(location.search);
    const propertyId = urlParams.get('property');
    if (propertyId && properties.length > 0) {
      const property = properties.find(p => p._id === propertyId);
      if (property) {
        setValue('property', propertyId);
        setSelectedProperty(property);
      }
    }
  }, [properties, location.search, setValue]);

  useEffect(() => {
    // Update selected property when property changes
    if (watchProperty && properties.length > 0) {
      const property = properties.find(p => p._id === watchProperty);
      setSelectedProperty(property);
    }
  }, [watchProperty, properties]);

  const fetchProperties = async () => {
    try {
      const [propertiesResponse, inquiriesResponse] = await Promise.all([
        axios.get('/api/properties'),
        axios.get('/api/inquiries')
      ]);
      
      setProperties(propertiesResponse.data.data.properties);
      setExistingInquiries(inquiriesResponse.data.data.inquiries);
    } catch (error) {
      console.error('Failed to fetch properties:', error);
      toast.error('Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => {
      const maxSize = 10 * 1024 * 1024; // 10MB
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
      
      if (file.size > maxSize) {
        toast.error(`File ${file.name} is too large. Maximum size is 10MB.`);
        return false;
      }
      
      if (!allowedTypes.includes(file.type)) {
        toast.error(`File ${file.name} is not a supported type.`);
        return false;
      }
      
      return true;
    });

    setAttachments(prev => [...prev, ...validFiles]);
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // Reference management functions
  const addReference = () => {
    const currentReferences = watch('screeningData.references') || [];
    setValue('screeningData.references', [...currentReferences, { name: '', contact: '', relationship: '' }]);
  };

  const removeReference = (index) => {
    const currentReferences = watch('screeningData.references') || [];
    setValue('screeningData.references', currentReferences.filter((_, i) => i !== index));
  };

  const updateReference = (index, field, value) => {
    const currentReferences = watch('screeningData.references') || [];
    const updatedReferences = currentReferences.map((ref, i) => 
      i === index ? { ...ref, [field]: value } : ref
    );
    setValue('screeningData.references', updatedReferences);
  };

  const hasExistingInquiry = (propertyId) => {
    return existingInquiries.some(inquiry => 
      inquiry.property._id === propertyId && inquiry.status !== 'cancelled'
    );
  };


  const onSubmit = async (data) => {
    // Manual validation check
    const requiredFields = ['property', 'inquiryType', 'subject', 'message'];
    const missingFields = requiredFields.filter(field => !data[field] || data[field].toString().trim() === '');
    
    if (missingFields.length > 0) {
      toast.error(`Please fill in all required fields: ${missingFields.join(', ')}`);
      return;
    }

    // Check if user already has an inquiry for this property
    if (hasExistingInquiry(data.property)) {
      toast.error('You have already submitted an inquiry for this property');
      return;
    }
    
    setSubmitting(true);
    try {
      // Prepare the data
      const inquiryData = {
        property: data.property,
        inquiryType: data.inquiryType,
        subject: data.subject?.trim(),
        message: data.message?.trim(),
        priority: data.priority || 'medium',
        preferredContactMethod: data.preferredContactMethod || 'email',
        preferredContactTime: data.preferredContactTime || 'any',
        requestedViewingDate: data.requestedViewingDate,
        requestedViewingTime: data.requestedViewingTime,
        tenantNotes: data.tenantNotes?.trim()
      };


      let response;
      if (attachments.length > 0) {
        // Use FormData when there are attachments
        const formData = new FormData();
        Object.keys(inquiryData).forEach(key => {
          if (inquiryData[key] !== '' && inquiryData[key] !== null && inquiryData[key] !== undefined) {
            formData.append(key, inquiryData[key]);
          }
        });
        
        // Add attachments
        attachments.forEach((file) => {
          formData.append('attachments', file);
        });

        response = await axios.post('/api/inquiries', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else {
        // Use JSON when no attachments
        response = await axios.post('/api/inquiries', inquiryData, {
          headers: {
            'Content-Type': 'application/json',
          },
        });
      }

      toast.success('Inquiry submitted successfully!');
      navigate('/inquiries');
    } catch (error) {
      console.error('Failed to submit inquiry:', error);
      
      // Show detailed validation errors
      if (error.response?.data?.errors) {
        const errorMessages = error.response.data.errors.map(err => err.msg || err.message).join(', ');
        toast.error(`Validation failed: ${errorMessages}`);
      } else {
        const message = error.response?.data?.message || 'Failed to submit inquiry';
        toast.error(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">No Properties Available</h1>
          <p className="text-gray-600 mb-4">There are no properties available for inquiry.</p>
          <Button onClick={() => navigate('/properties')}>
            Browse Properties
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/inquiries')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ChevronLeft className="h-5 w-5 mr-1" />
          Back to Inquiries
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Submit Property Inquiry</h1>
          <p className="text-gray-600 mt-2">Submit an inquiry about a property you're interested in</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Property Selection */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Property Information</h2>
            
            <div>
              <label htmlFor="property" className="block text-sm font-medium text-gray-700 mb-1">
                Select Property *
              </label>
              <select
                id="property"
                {...register('property', { required: 'Property selection is required' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">Choose a property</option>
                {properties.map((property) => {
                  const hasInquiry = hasExistingInquiry(property._id);
                  return (
                    <option 
                      key={property._id} 
                      value={property._id}
                      disabled={hasInquiry}
                    >
                      {property.title} - {property.address.street}, {property.address.city}
                      {hasInquiry ? ' (Already inquired)' : ''}
                    </option>
                  );
                })}
              </select>
              {errors.property && <p className="mt-1 text-sm text-red-600">{errors.property.message}</p>}
            </div>

            {selectedProperty && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-start space-x-4">
                  {selectedProperty.images && selectedProperty.images.length > 0 && (
                    <img
                      src={selectedProperty.images[0].url}
                      alt={selectedProperty.title}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{selectedProperty.title}</h3>
                    <p className="text-gray-600">
                      {selectedProperty.address.street}, {selectedProperty.address.barangay}, {selectedProperty.address.city}, {selectedProperty.address.zipCode}, {selectedProperty.address.country}
                    </p>
                    <p className="text-sm text-gray-500">
                      ₱{selectedProperty.rentAmount?.toLocaleString()}/{selectedProperty.rentPeriod}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Inquiry Details */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Inquiry Details</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="inquiryType" className="block text-sm font-medium text-gray-700 mb-1">
                  Inquiry Type *
                </label>
                <select
                  id="inquiryType"
                  {...register('inquiryType', { required: 'Inquiry type is required' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">Select type</option>
                  <option value="rental_application">Rental Application</option>
                  <option value="viewing_request">Viewing Request</option>
                  <option value="availability_check">Availability Check</option>
                  <option value="other">Other</option>
                </select>
                {errors.inquiryType && <p className="mt-1 text-sm text-red-600">{errors.inquiryType.message}</p>}
              </div>

              <div>
                <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  id="priority"
                  {...register('priority')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">
                Subject *
              </label>
              <input
                id="subject"
                type="text"
                {...register('subject', { 
                  required: 'Subject is required',
                  maxLength: { value: 200, message: 'Subject cannot exceed 200 characters' }
                })}
                placeholder="Brief description of your inquiry"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              {errors.subject && <p className="mt-1 text-sm text-red-600">{errors.subject.message}</p>}
            </div>

            <div className="mt-6">
              <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                Message *
              </label>
              <textarea
                id="message"
                {...register('message', { 
                  required: 'Message is required',
                  maxLength: { value: 2000, message: 'Message cannot exceed 2000 characters' }
                })}
                rows="6"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Please provide detailed information about your inquiry..."
              />
              {errors.message && <p className="mt-1 text-sm text-red-600">{errors.message.message}</p>}
            </div>
          </Card>

          {/* Contact Preferences */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Contact Preferences</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="preferredContactMethod" className="block text-sm font-medium text-gray-700 mb-1">
                  Preferred Contact Method
                </label>
                <select
                  id="preferredContactMethod"
                  {...register('preferredContactMethod')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="email">Email</option>
                  <option value="phone">Phone</option>
                  <option value="in_person">In Person</option>
                  <option value="any">Any Method</option>
                </select>
              </div>

              <div>
                <label htmlFor="preferredContactTime" className="block text-sm font-medium text-gray-700 mb-1">
                  Preferred Contact Time
                </label>
                <select
                  id="preferredContactTime"
                  {...register('preferredContactTime')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="any">Any Time</option>
                  <option value="morning">Morning (9 AM - 12 PM)</option>
                  <option value="afternoon">Afternoon (12 PM - 5 PM)</option>
                  <option value="evening">Evening (5 PM - 8 PM)</option>
                </select>
              </div>
            </div>

            {/* Viewing Request Fields */}
            {watchInquiryType === 'viewing_request' && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="requestedViewingDate" className="block text-sm font-medium text-gray-700 mb-1">
                    Preferred Viewing Date
                  </label>
                  <input
                    id="requestedViewingDate"
                    type="date"
                    {...register('requestedViewingDate')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="requestedViewingTime" className="block text-sm font-medium text-gray-700 mb-1">
                    Preferred Viewing Time
                  </label>
                  <input
                    id="requestedViewingTime"
                    type="time"
                    {...register('requestedViewingTime')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}
          </Card>

          {/* Tenant Screening Information */}
          {watchInquiryType === 'rental_application' && (
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <Shield className="h-5 w-5 mr-2 text-primary-600" />
                Tenant Screening Information
              </h2>
              <p className="text-gray-600 mb-6">
                Please provide your screening information to help the landlord make an informed decision about your rental application.
              </p>

              {/* Financial Information */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <CreditCard className="h-5 w-5 mr-2 text-primary-600" />
                  Financial Information
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="creditScore" className="block text-sm font-medium text-gray-700 mb-1">
                      Credit Score (Optional)
                    </label>
                    <input
                      id="creditScore"
                      type="number"
                      min="300"
                      max="850"
                      {...register('screeningData.creditScore')}
                      placeholder="e.g., 750"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label htmlFor="annualIncome" className="block text-sm font-medium text-gray-700 mb-1">
                      Annual Income (₱) (Optional)
                    </label>
                    <input
                      id="annualIncome"
                      type="number"
                      min="0"
                      {...register('screeningData.annualIncome')}
                      placeholder="e.g., 600000"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Employment Information */}
              <div className="space-y-6 mt-8">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <Briefcase className="h-5 w-5 mr-2 text-primary-600" />
                  Employment Information
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="employmentStatus" className="block text-sm font-medium text-gray-700 mb-1">
                      Employment Status (Optional)
                    </label>
                    <select
                      id="employmentStatus"
                      {...register('screeningData.employmentStatus')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                      <option value="">Select status</option>
                      <option value="employed">Employed</option>
                      <option value="self_employed">Self Employed</option>
                      <option value="student">Student</option>
                      <option value="retired">Retired</option>
                      <option value="unemployed">Unemployed</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="employmentDetails" className="block text-sm font-medium text-gray-700 mb-1">
                      Employment Details (Optional)
                    </label>
                    <input
                      id="employmentDetails"
                      type="text"
                      {...register('screeningData.employmentDetails')}
                      placeholder="e.g., Software Engineer at Google"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* References */}
              <div className="space-y-6 mt-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <User className="h-5 w-5 mr-2 text-primary-600" />
                    References (Optional)
                  </h3>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={addReference}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Reference
                  </Button>
                </div>

                {(watch('screeningData.references') || []).map((_, index) => (
                  <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border border-gray-200 rounded-lg">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={watch(`screeningData.references.${index}.name`) || ''}
                        onChange={(e) => updateReference(index, 'name', e.target.value)}
                        placeholder="Reference Name"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact
                      </label>
                      <input
                        type="text"
                        value={watch(`screeningData.references.${index}.contact`) || ''}
                        onChange={(e) => updateReference(index, 'contact', e.target.value)}
                        placeholder="Email or Phone"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div className="flex items-end">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Relationship
                        </label>
                        <input
                          type="text"
                          value={watch(`screeningData.references.${index}.relationship`) || ''}
                          onChange={(e) => updateReference(index, 'relationship', e.target.value)}
                          placeholder="e.g., Previous Landlord"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => removeReference(index)}
                        className="ml-2"
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Background Information */}
              <div className="space-y-6 mt-8">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <Shield className="h-5 w-5 mr-2 text-primary-600" />
                  Background Information
                </h3>
                
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="hasCriminalRecord"
                      {...register('screeningData.backgroundCheck.hasCriminalRecord')}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="hasCriminalRecord" className="ml-2 block text-sm text-gray-700">
                      I have a criminal record
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="hasEvictionHistory"
                      {...register('screeningData.backgroundCheck.hasEvictionHistory')}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="hasEvictionHistory" className="ml-2 block text-sm text-gray-700">
                      I have an eviction history
                    </label>
                  </div>

                  <div>
                    <label htmlFor="backgroundDetails" className="block text-sm font-medium text-gray-700 mb-1">
                      Background Check Details (Optional)
                    </label>
                    <textarea
                      id="backgroundDetails"
                      {...register('screeningData.backgroundCheck.details')}
                      rows="3"
                      placeholder="Provide any relevant details about your background..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Additional Information */}
              <div className="space-y-6 mt-8">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <MessageSquare className="h-5 w-5 mr-2 text-primary-600" />
                  Additional Information
                </h3>
                
                <div>
                  <label htmlFor="additionalInfo" className="block text-sm font-medium text-gray-700 mb-1">
                    Additional Information (Optional)
                  </label>
                  <textarea
                    id="additionalInfo"
                    {...register('screeningData.additionalInfo')}
                    rows="4"
                    placeholder="Any other relevant information you'd like to provide (e.g., pets, work from home, etc.)..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
            </Card>
          )}

          {/* Attachments */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Attachments (Optional)</h2>
            
            <div>
              <label htmlFor="attachments" className="block text-sm font-medium text-gray-700 mb-1">
                Upload Files
              </label>
              <input
                id="attachments"
                type="file"
                multiple
                onChange={handleFileUpload}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.txt"
              />
              <p className="mt-1 text-sm text-gray-500">
                Supported formats: Images (JPG, PNG, GIF, WebP), Documents (PDF, DOC, DOCX, TXT). Max 10MB per file.
              </p>
            </div>

            {attachments.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Selected Files:</h3>
                <div className="space-y-2">
                  {attachments.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <Paperclip className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-900">{file.name}</span>
                        <span className="text-xs text-gray-500 ml-2">
                          ({(file.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAttachment(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Additional Notes */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Additional Notes (Optional)</h2>
            
            <div>
              <label htmlFor="tenantNotes" className="block text-sm font-medium text-gray-700 mb-1">
                Additional Information
              </label>
              <textarea
                id="tenantNotes"
                {...register('tenantNotes', { 
                  maxLength: { value: 1000, message: 'Notes cannot exceed 1000 characters' }
                })}
                rows="4"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Any additional information you'd like to share..."
              />
              {errors.tenantNotes && <p className="mt-1 text-sm text-red-600">{errors.tenantNotes.message}</p>}
            </div>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <Button 
              type="button" 
              variant="secondary"
              onClick={() => navigate('/inquiries')}
              disabled={submitting}
            >
              Cancel
            </Button>
            
            <Button 
              type="submit" 
              variant="primary" 
              loading={submitting}
              disabled={submitting}
              onClick={(e) => {
                console.log('Submit button clicked');
                console.log('Form data:', watch());
                console.log('Form errors:', errors);
                console.log('Form is valid:', isValid);
              }}
            >
              <Send className="h-4 w-4 mr-2" />
              Submit Inquiry
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateInquiry;
