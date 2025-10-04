import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import PropertyImageUpload from '../../components/properties/PropertyImageUpload';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Home, 
  MapPin, 
  Bed, 
  Bath, 
  Square,
  Save,
  Eye
} from 'lucide-react';

const CreateProperty = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    propertyType: '',
    listingType: 'rent',
    price: {
      amount: '',
      currency: 'PHP',
      period: 'monthly'
    },
    address: {
      street: '',
      city: '',
      barangay: '',
      zipCode: '',
      country: 'Philippines'
    },
    propertyDetails: {
      bedrooms: '',
      bathrooms: '',
      squareFeet: '',
      lotSize: '',
      yearBuilt: '',
      parking: '',
      petFriendly: false,
      furnished: false,
      utilities: [],
      amenities: []
    },
    contactInfo: {
      showPhone: true,
      showEmail: true,
      customMessage: ''
    },
    tags: []
  });
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});

  const propertyTypes = [
    { value: 'apartment', label: 'Apartment' },
    { value: 'house', label: 'House' },
    { value: 'condo', label: 'Condo' },
    { value: 'townhouse', label: 'Townhouse' },
    { value: 'studio', label: 'Studio' },
    { value: 'duplex', label: 'Duplex' },
    { value: 'other', label: 'Other' }
  ];


  const parkingOptions = [
    { value: 'none', label: 'No Parking' },
    { value: 'street', label: 'Street Parking' },
    { value: 'garage', label: 'Garage' },
    { value: 'covered', label: 'Covered Parking' },
    { value: 'uncovered', label: 'Uncovered Parking' }
  ];

  const utilityOptions = [
    { value: 'electricity', label: 'Electricity' },
    { value: 'water', label: 'Water' },
    { value: 'gas', label: 'Gas' },
    { value: 'internet', label: 'Internet' },
    { value: 'cable', label: 'Cable' },
    { value: 'trash', label: 'Trash' },
    { value: 'sewer', label: 'Sewer' }
  ];

  const amenityOptions = [
    { value: 'pool', label: 'Swimming Pool' },
    { value: 'gym', label: 'Gym/Fitness Center' },
    { value: 'laundry', label: 'Laundry Facilities' },
    { value: 'dishwasher', label: 'Dishwasher' },
    { value: 'air_conditioning', label: 'Air Conditioning' },
    { value: 'heating', label: 'Heating' },
    { value: 'balcony', label: 'Balcony' },
    { value: 'garden', label: 'Garden' },
    { value: 'fireplace', label: 'Fireplace' },
    { value: 'hardwood_floors', label: 'Hardwood Floors' },
    { value: 'carpet', label: 'Carpet' },
    { value: 'elevator', label: 'Elevator' },
    { value: 'doorman', label: 'Doorman' },
    { value: 'security', label: 'Security' },
    { value: 'parking', label: 'Parking' },
    { value: 'storage', label: 'Storage' }
  ];

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleArrayChange = (field, value, checked) => {
    setFormData(prev => ({
      ...prev,
      propertyDetails: {
        ...prev.propertyDetails,
        [field]: checked 
          ? [...prev.propertyDetails[field], value]
          : prev.propertyDetails[field].filter(item => item !== value)
      }
    }));
  };

  // Helper function to prevent Enter key submission
  const preventEnterSubmit = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const validateStep = (step) => {
    const newErrors = {};

    switch (step) {
      case 1:
        if (!formData.title.trim()) newErrors.title = 'Title is required';
        if (!formData.description.trim()) newErrors.description = 'Description is required';
        if (!formData.propertyType) newErrors.propertyType = 'Property type is required';
        if (!formData.price.amount) newErrors['price.amount'] = 'Price is required';
        break;
      case 2:
        if (!formData.address.street.trim()) newErrors['address.street'] = 'Street address is required';
        if (!formData.address.city.trim()) newErrors['address.city'] = 'City is required';
        if (!formData.address.barangay.trim()) newErrors['address.barangay'] = 'Barangay is required';
        if (!formData.address.zipCode.trim()) newErrors['address.zipCode'] = 'ZIP code is required';
        if (!formData.address.country.trim()) newErrors['address.country'] = 'Country is required';
        break;
      case 3:
        if (!formData.propertyDetails.bedrooms) newErrors['propertyDetails.bedrooms'] = 'Number of bedrooms is required';
        if (!formData.propertyDetails.bathrooms) newErrors['propertyDetails.bathrooms'] = 'Number of bathrooms is required';
        break;
      case 4:
        // Images step - no validation required as images are optional
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateAllSteps = () => {
    const newErrors = {};

    // Step 1 validation
    if (!formData.title || !formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.description || !formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.propertyType || !formData.propertyType.trim()) newErrors.propertyType = 'Property type is required';
    if (!formData.price.amount || !formData.price.amount.toString().trim()) newErrors['price.amount'] = 'Price is required';

    // Step 2 validation
    if (!formData.address.street || !formData.address.street.trim()) newErrors['address.street'] = 'Street address is required';
    if (!formData.address.city || !formData.address.city.trim()) newErrors['address.city'] = 'City is required';
    if (!formData.address.barangay || !formData.address.barangay.trim()) newErrors['address.barangay'] = 'Barangay is required';
    if (!formData.address.zipCode || !formData.address.zipCode.trim()) newErrors['address.zipCode'] = 'ZIP code is required';
    if (!formData.address.country || !formData.address.country.trim()) newErrors['address.country'] = 'Country is required';

    // Step 3 validation
    if (!formData.propertyDetails.bedrooms || !formData.propertyDetails.bedrooms.toString().trim()) newErrors['propertyDetails.bedrooms'] = 'Number of bedrooms is required';
    if (!formData.propertyDetails.bathrooms || !formData.propertyDetails.bathrooms.toString().trim()) newErrors['propertyDetails.bathrooms'] = 'Number of bathrooms is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Only allow submission on the final step
    if (currentStep < 4) {
      return;
    }
    
    if (!validateAllSteps()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      // Clean up the form data - convert empty strings to undefined
      const cleanFormData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        propertyType: formData.propertyType,
        listingType: formData.listingType,
        rentAmount: parseFloat(formData.price.amount),
        currency: formData.price.currency || 'PHP',
        rentPeriod: formData.price.period || 'monthly',
        address: {
          street: formData.address.street.trim(),
          city: formData.address.city.trim(),
          barangay: formData.address.barangay.trim(),
          zipCode: formData.address.zipCode.trim(),
          country: formData.address.country.trim()
        },
        propertyDetails: {
          bedrooms: parseInt(formData.propertyDetails.bedrooms),
          bathrooms: parseFloat(formData.propertyDetails.bathrooms),
          squareFeet: formData.propertyDetails.squareFeet ? parseInt(formData.propertyDetails.squareFeet) : undefined,
          lotSize: formData.propertyDetails.lotSize ? parseInt(formData.propertyDetails.lotSize) : undefined,
          yearBuilt: formData.propertyDetails.yearBuilt ? parseInt(formData.propertyDetails.yearBuilt) : undefined,
          parking: formData.propertyDetails.parking || undefined,
          petFriendly: formData.propertyDetails.petFriendly || false,
          furnished: formData.propertyDetails.furnished || false,
          utilities: formData.propertyDetails.utilities || [],
          amenities: formData.propertyDetails.amenities || []
        }
      };

      const submitData = {
        ...cleanFormData,
        status: 'pending_approval'
      };

      const response = await axios.post('/api/properties', submitData);
      
      // Upload images if any
      if (images.length > 0) {
        try {
          const formDataImages = new FormData();
          images.forEach((image, index) => {
            if (image.file) {
              formDataImages.append('images', image.file);
              if (image.caption) {
                formDataImages.append('captions', image.caption);
              }
            }
          });
          
          console.log('Uploading images:', images.length, 'files');
          await axios.post(`/api/properties/${response.data.data.property._id}/images`, formDataImages, {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          });
          console.log('Images uploaded successfully');
        } catch (imageError) {
          console.error('Failed to upload images:', imageError);
          console.error('Image upload error response:', imageError.response?.data);
          // Don't fail the entire property creation if image upload fails
          toast.error('Property created but failed to upload some images. You can add them later.');
        }
      }

      toast.success('Property created successfully!');
      navigate('/properties/my');
    } catch (error) {
      console.error('Failed to create property:', error);
      console.error('Error response:', error.response?.data);
      const message = error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || 'Failed to create property';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const saveDraft = async () => {
    setLoading(true);
    try {
      // Clean up the form data - convert empty strings to undefined
      const cleanFormData = {
        title: formData.title.trim() || undefined,
        description: formData.description.trim() || undefined,
        propertyType: formData.propertyType || undefined,
        listingType: formData.listingType || undefined,
        rentAmount: formData.price.amount ? parseFloat(formData.price.amount) : undefined,
        currency: formData.price.currency || 'PHP',
        rentPeriod: formData.price.period || 'monthly',
        address: {
          street: formData.address.street.trim() || undefined,
          city: formData.address.city.trim() || undefined,
          barangay: formData.address.barangay.trim() || undefined,
          zipCode: formData.address.zipCode.trim() || undefined,
          country: formData.address.country.trim() || 'Philippines'
        },
        propertyDetails: {
          bedrooms: formData.propertyDetails.bedrooms ? parseInt(formData.propertyDetails.bedrooms) : undefined,
          bathrooms: formData.propertyDetails.bathrooms ? parseFloat(formData.propertyDetails.bathrooms) : undefined,
          squareFeet: formData.propertyDetails.squareFeet ? parseInt(formData.propertyDetails.squareFeet) : undefined,
          lotSize: formData.propertyDetails.lotSize ? parseInt(formData.propertyDetails.lotSize) : undefined,
          yearBuilt: formData.propertyDetails.yearBuilt ? parseInt(formData.propertyDetails.yearBuilt) : undefined,
          parking: formData.propertyDetails.parking || undefined,
          petFriendly: formData.propertyDetails.petFriendly || false,
          furnished: formData.propertyDetails.furnished || false,
          utilities: formData.propertyDetails.utilities || [],
          amenities: formData.propertyDetails.amenities || []
        }
      };

      const submitData = {
        ...cleanFormData,
        status: 'draft'
      };

      console.log('Sending draft data:', submitData);
      const response = await axios.post('/api/properties', submitData);
      
      // Upload images if any (for drafts too)
      if (images.length > 0) {
        try {
          const formDataImages = new FormData();
          images.forEach((image, index) => {
            if (image.file) {
              formDataImages.append('images', image.file);
              if (image.caption) {
                formDataImages.append('captions', image.caption);
              }
            }
          });
          
          console.log('Uploading images for draft:', images.length, 'files');
          await axios.post(`/api/properties/${response.data.data.property._id}/images`, formDataImages, {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          });
          console.log('Images uploaded successfully for draft');
        } catch (imageError) {
          console.error('Failed to upload images for draft:', imageError);
          console.error('Image upload error response:', imageError.response?.data);
          // Don't fail the entire draft creation if image upload fails
          toast.error('Draft saved but failed to upload some images. You can add them later.');
        }
      }
      
      toast.success('Draft saved successfully!');
      navigate('/properties/my');
    } catch (error) {
      console.error('Failed to save draft:', error);
      console.error('Error response:', error.response?.data);
      const message = error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || 'Failed to save draft';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'landlord') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only landlords can create property listings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create Property Listing</h1>
          <p className="text-gray-600 mt-2">Add a new property to your portfolio</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step <= currentStep 
                    ? 'bg-primary-600 text-white' 
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {step}
                </div>
                {step < 4 && (
                  <div className={`w-16 h-1 mx-2 ${
                    step < currentStep ? 'bg-primary-600' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2 text-sm text-gray-600">
            <span>Basic Info</span>
            <span>Location</span>
            <span>Details</span>
            <span>Images</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} onKeyDown={(e) => {
          // Prevent form submission on Enter key unless we're on the final step
          if (e.key === 'Enter' && currentStep < 4) {
            preventEnterSubmit(e);
          }
        }}>
          {/* Step 1: Basic Information */}
          {currentStep === 1 && (
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h2>
              
              <div className="space-y-6">
                <Input
                  label="Property Title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  error={errors.title}
                  required
                  placeholder="e.g., Beautiful 2BR Apartment in Downtown"
                  icon={<Home className="h-5 w-5 text-gray-400" />}
                  onKeyDown={preventEnterSubmit}
                />

                <div>
                  <label className="form-label">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    error={errors.description}
                    required
                    rows={4}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.description ? 'border-red-300' : 'border-gray-300'}`}
                    placeholder="Describe your property in detail..."
                  />
                  {errors.description && <p className="error-message">{errors.description}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="form-label">Property Type</label>
                    <select
                      value={formData.propertyType}
                      onChange={(e) => handleInputChange('propertyType', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.propertyType ? 'border-red-300' : 'border-gray-300'}`}
                    >
                      <option value="">Select property type</option>
                      {propertyTypes.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                    {errors.propertyType && <p className="error-message">{errors.propertyType}</p>}
                  </div>

                  <div>
                    <label className="form-label">Listing Type</label>
                    <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-700 flex items-center">
                      <Home className="h-4 w-4 mr-2 text-gray-500" />
                      For Rent
                    </div>
                    <p className="text-sm text-gray-500 mt-1">All properties are for rent only</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Price"
                    type="number"
                    value={formData.price.amount}
                    onChange={(e) => handleInputChange('price.amount', e.target.value)}
                    error={errors['price.amount']}
                    required
                    placeholder="1200"
                    icon={<span className="text-gray-400">₱</span>}
                  />

                  <div>
                    <label className="form-label">Currency</label>
                    <select
                      value={formData.price.currency}
                      onChange={(e) => handleInputChange('price.currency', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                      <option value="PHP">PHP (Philippine Peso)</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="CAD">CAD</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">Period</label>
                    <select
                      value={formData.price.period}
                      onChange={(e) => handleInputChange('price.period', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="weekly">Weekly</option>
                      <option value="daily">Daily</option>
                      <option value="yearly">Yearly</option>
                      <option value="one-time">One-time</option>
                    </select>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Step 2: Location */}
          {currentStep === 2 && (
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Location</h2>
              
              <div className="space-y-6">
                <Input
                  label="Street Address"
                  type="text"
                  value={formData.address.street}
                  onChange={(e) => handleInputChange('address.street', e.target.value)}
                  error={errors['address.street']}
                  required
                  placeholder="123 Main Street"
                  icon={<MapPin className="h-5 w-5 text-gray-400" />}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="City"
                    type="text"
                    value={formData.address.city}
                    onChange={(e) => handleInputChange('address.city', e.target.value)}
                    error={errors['address.city']}
                    required
                    placeholder="Cebu City"
                  />

                  <Input
                    label="Barangay"
                    type="text"
                    value={formData.address.barangay}
                    onChange={(e) => handleInputChange('address.barangay', e.target.value)}
                    error={errors['address.barangay']}
                    required
                    placeholder="Lahug"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="ZIP Code"
                    type="text"
                    value={formData.address.zipCode}
                    onChange={(e) => handleInputChange('address.zipCode', e.target.value)}
                    error={errors['address.zipCode']}
                    required
                    placeholder="6000"
                  />

                  <Input
                    label="Country"
                    type="text"
                    value={formData.address.country}
                    onChange={(e) => handleInputChange('address.country', e.target.value)}
                    placeholder="Philippines"
                  />
                </div>
              </div>
            </Card>
          )}

          {/* Step 3: Property Details */}
          {currentStep === 3 && (
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Property Details</h2>
              
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Bedrooms"
                    type="number"
                    value={formData.propertyDetails.bedrooms}
                    onChange={(e) => handleInputChange('propertyDetails.bedrooms', e.target.value)}
                    error={errors['propertyDetails.bedrooms']}
                    required
                    placeholder="2"
                    icon={<Bed className="h-5 w-5 text-gray-400" />}
                    onKeyDown={preventEnterSubmit}
                  />

                  <Input
                    label="Bathrooms"
                    type="number"
                    step="0.5"
                    value={formData.propertyDetails.bathrooms}
                    onChange={(e) => handleInputChange('propertyDetails.bathrooms', e.target.value)}
                    error={errors['propertyDetails.bathrooms']}
                    required
                    placeholder="1.5"
                    icon={<Bath className="h-5 w-5 text-gray-400" />}
                    onKeyDown={preventEnterSubmit}
                  />

                  <Input
                    label="Square Feet"
                    type="number"
                    value={formData.propertyDetails.squareFeet}
                    onChange={(e) => handleInputChange('propertyDetails.squareFeet', e.target.value)}
                    placeholder="1200"
                    icon={<Square className="h-5 w-5 text-gray-400" />}
                    onKeyDown={preventEnterSubmit}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Lot Size (sq ft)"
                    type="number"
                    value={formData.propertyDetails.lotSize}
                    onChange={(e) => handleInputChange('propertyDetails.lotSize', e.target.value)}
                    placeholder="5000"
                    onKeyDown={preventEnterSubmit}
                  />

                  <Input
                    label="Year Built"
                    type="number"
                    value={formData.propertyDetails.yearBuilt}
                    onChange={(e) => handleInputChange('propertyDetails.yearBuilt', e.target.value)}
                    placeholder="2020"
                    onKeyDown={preventEnterSubmit}
                  />
                </div>

                <div>
                  <label className="form-label">Parking</label>
                  <select
                    value={formData.propertyDetails.parking}
                    onChange={(e) => handleInputChange('propertyDetails.parking', e.target.value)}
                    onKeyDown={preventEnterSubmit}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Select parking option</option>
                    {parkingOptions.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="petFriendly"
                      checked={formData.propertyDetails.petFriendly}
                      onChange={(e) => handleInputChange('propertyDetails.petFriendly', e.target.checked)}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="petFriendly" className="ml-2 text-sm text-gray-700">
                      Pet Friendly
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="furnished"
                      checked={formData.propertyDetails.furnished}
                      onChange={(e) => handleInputChange('propertyDetails.furnished', e.target.checked)}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="furnished" className="ml-2 text-sm text-gray-700">
                      Furnished
                    </label>
                  </div>
                </div>

                {/* Utilities */}
                <div>
                  <label className="form-label">Utilities Included</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                    {utilityOptions.map(utility => (
                      <div key={utility.value} className="flex items-center">
                        <input
                          type="checkbox"
                          id={utility.value}
                          checked={formData.propertyDetails.utilities.includes(utility.value)}
                          onChange={(e) => handleArrayChange('utilities', utility.value, e.target.checked)}
                          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                        />
                        <label htmlFor={utility.value} className="ml-2 text-sm text-gray-700">
                          {utility.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Amenities */}
                <div>
                  <label className="form-label">Amenities</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                    {amenityOptions.map(amenity => (
                      <div key={amenity.value} className="flex items-center">
                        <input
                          type="checkbox"
                          id={amenity.value}
                          checked={formData.propertyDetails.amenities.includes(amenity.value)}
                          onChange={(e) => handleArrayChange('amenities', amenity.value, e.target.checked)}
                          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                        />
                        <label htmlFor={amenity.value} className="ml-2 text-sm text-gray-700">
                          {amenity.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Step 4: Images */}
          {currentStep === 4 && (
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Property Images</h2>
              
              <PropertyImageUpload
                images={images}
                onImagesChange={setImages}
                maxImages={10}
              />
            </Card>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <div>
              {currentStep > 1 && (
                <Button type="button" variant="secondary" onClick={prevStep}>
                  Previous
                </Button>
              )}
            </div>
            
            <div className="flex space-x-4">
              <Button
                type="button"
                variant="secondary"
                onClick={saveDraft}
                loading={loading}
              >
                <Save className="h-4 w-4 mr-2" />
                Save Draft
              </Button>
              
              {currentStep < 4 ? (
                <Button type="button" variant="primary" onClick={nextStep}>
                  Next
                </Button>
              ) : (
                <Button type="submit" variant="primary" loading={loading}>
                  <Eye className="h-4 w-4 mr-2" />
                  Create Listing
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProperty;
