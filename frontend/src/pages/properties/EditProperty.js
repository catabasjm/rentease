import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { ArrowLeft, Save, Upload, X, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';

const EditProperty = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [property, setProperty] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    propertyType: '',
    listingType: 'rent',
    rentAmount: '',
    currency: 'PHP',
    rentPeriod: 'monthly',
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
    images: []
  });

  const [uploadingImages, setUploadingImages] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);

  const propertyTypes = [
    { value: 'apartment', label: 'Apartment' },
    { value: 'house', label: 'House' },
    { value: 'condo', label: 'Condominium' },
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
    'electricity', 'water', 'gas', 'internet', 'cable', 'trash', 'sewer'
  ];

  const amenityOptions = [
    'pool', 'gym', 'laundry', 'dishwasher', 'air_conditioning', 'heating',
    'balcony', 'garden', 'fireplace', 'hardwood_floors', 'carpet',
    'elevator', 'doorman', 'security', 'parking', 'storage'
  ];

  useEffect(() => {
    if (user?.role === 'landlord') {
      fetchProperty();
    }
  }, [id, user]);

  const fetchProperty = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/properties/${id}`);
      const propertyData = response.data.data.property;
      
      setProperty(propertyData);
      setFormData({
        title: propertyData.title || '',
        description: propertyData.description || '',
        propertyType: propertyData.propertyType || '',
        listingType: propertyData.listingType || 'rent',
        rentAmount: propertyData.rentAmount || '',
        currency: propertyData.currency || 'PHP',
        rentPeriod: propertyData.rentPeriod || 'monthly',
        address: {
          street: propertyData.address?.street || '',
          city: propertyData.address?.city || '',
          barangay: propertyData.address?.barangay || '',
          zipCode: propertyData.address?.zipCode || '',
          country: propertyData.address?.country || 'Philippines'
        },
        propertyDetails: {
          bedrooms: propertyData.propertyDetails?.bedrooms || '',
          bathrooms: propertyData.propertyDetails?.bathrooms || '',
          squareFeet: propertyData.propertyDetails?.squareFeet || '',
          lotSize: propertyData.propertyDetails?.lotSize || '',
          yearBuilt: propertyData.propertyDetails?.yearBuilt || '',
          parking: propertyData.propertyDetails?.parking || '',
          petFriendly: propertyData.propertyDetails?.petFriendly || false,
          furnished: propertyData.propertyDetails?.furnished || false,
          utilities: propertyData.propertyDetails?.utilities || [],
          amenities: propertyData.propertyDetails?.amenities || []
        },
        images: propertyData.images || []
      });
    } catch (error) {
      console.error('Failed to fetch property:', error);
      toast.error('Failed to load property details');
      navigate('/properties/my');
    } finally {
      setLoading(false);
    }
  };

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

  const handleImageUpload = async (files) => {
    if (files.length === 0) return;

    setUploadingImages(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach(file => {
        formData.append('images', file);
      });

      const response = await axios.post(`/api/properties/${id}/images`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setFormData(prev => ({
        ...prev,
        images: response.data.data.images // Replace with all images from backend
      }));

      toast.success(`${files.length} image(s) uploaded successfully`);
    } catch (error) {
      console.error('Image upload failed:', error);
      toast.error('Failed to upload images: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploadingImages(false);
    }
  };

  const removeImage = (imageIndex) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, index) => index !== imageIndex)
    }));
  };

  const setPrimaryImage = (imageIndex) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.map((img, index) => ({
        ...img,
        isPrimary: index === imageIndex
      }))
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (property.status === 'pending_approval') {
      toast.error('Cannot edit property that is pending approval');
      return;
    }

    try {
      setSaving(true);
      
      // Clean up form data - convert empty strings to undefined for optional fields
      const cleanedData = {
        ...formData,
        propertyDetails: {
          ...formData.propertyDetails,
          squareFeet: formData.propertyDetails.squareFeet || undefined,
          lotSize: formData.propertyDetails.lotSize || undefined,
          yearBuilt: formData.propertyDetails.yearBuilt || undefined,
          parking: formData.propertyDetails.parking || undefined
        }
      };

      // Set status based on current status
      if (property.status === 'draft') {
        cleanedData.status = 'pending_approval'; // Submit for approval
      } else if (property.status === 'rejected') {
        cleanedData.status = 'pending_approval'; // Resubmit for approval
      }

      await axios.put(`/api/properties/${id}`, cleanedData);
      
      const successMessage = property.status === 'draft' 
        ? 'Property submitted for approval successfully!' 
        : property.status === 'rejected'
        ? 'Property resubmitted for approval successfully!'
        : 'Property updated successfully';
      
      toast.success(successMessage);
      navigate('/properties/my');
    } catch (error) {
      console.error('Failed to update property:', error);
      console.error('Error response:', error.response?.data);
      const message = error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || 'Failed to update property';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAsDraft = async () => {
    try {
      setSaving(true);
      
      const cleanedData = {
        ...formData,
        status: 'draft',
        propertyDetails: {
          ...formData.propertyDetails,
          squareFeet: formData.propertyDetails.squareFeet || undefined,
          lotSize: formData.propertyDetails.lotSize || undefined,
          yearBuilt: formData.propertyDetails.yearBuilt || undefined,
          parking: formData.propertyDetails.parking || undefined
        }
      };

      await axios.put(`/api/properties/${id}`, cleanedData);
      
      toast.success('Property saved as draft successfully!');
      navigate('/properties/my');
    } catch (error) {
      console.error('Failed to save draft:', error);
      const message = error.response?.data?.message || 'Failed to save draft';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading property details...</p>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Property Not Found</h1>
          <p className="text-gray-600 mb-4">The property you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/properties/my')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to My Properties
          </Button>
        </div>
      </div>
    );
  }

  if (property.status === 'pending_approval') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Cannot Edit Property</h1>
          <p className="text-gray-600 mb-4">This property is pending approval and cannot be edited.</p>
          <Button onClick={() => navigate('/properties/my')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to My Properties
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Button
                variant="secondary"
                onClick={() => navigate('/properties/my')}
                className="mr-4"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Edit Property</h1>
                <p className="text-gray-600 mt-2">
                  Update your property listing details
                </p>
              </div>
            </div>
            
            <div className="flex space-x-3">
              {property.status === 'draft' ? (
                <>
                  <Button
                    variant="secondary"
                    onClick={handleSaveAsDraft}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Save as Draft
                      </>
                    )}
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleSubmit}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Submit Listing
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  onClick={handleSubmit}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Update Property
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Property Status Alert */}
        {property.status === 'rejected' && property.rejectionReason && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <X className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  Property Rejected
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  <p><strong>Reason:</strong> {property.rejectionReason}</p>
                  <p className="mt-1">Please address the issues mentioned above and resubmit your property.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Property Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Property Type *
                </label>
                <select
                  value={formData.propertyType}
                  onChange={(e) => handleInputChange('propertyType', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                >
                  <option value="">Select Property Type</option>
                  {propertyTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Listing Type *
                </label>
                <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-700 flex items-center">
                  <span className="text-gray-500">For Rent</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Monthly Rent *
                </label>
                <div className="flex">
                  <div className="flex items-center px-3 py-2 border border-r-0 border-gray-300 rounded-l-md bg-gray-50">
                    <span className="text-gray-500">₱</span>
                  </div>
                  <input
                    type="number"
                    value={formData.rentAmount}
                    onChange={(e) => handleInputChange('rentAmount', e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-r-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="0"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Currency
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => handleInputChange('currency', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="PHP">PHP (Philippine Peso)</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="CAD">CAD</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rent Period
                </label>
                <select
                  value={formData.rentPeriod}
                  onChange={(e) => handleInputChange('rentPeriod', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Describe your property..."
                required
              />
            </div>
          </div>

          {/* Address Information */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Address Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Street Address *
                </label>
                <input
                  type="text"
                  value={formData.address.street}
                  onChange={(e) => handleInputChange('address.street', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  City *
                </label>
                <input
                  type="text"
                  value={formData.address.city}
                  onChange={(e) => handleInputChange('address.city', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Barangay *
                </label>
                <input
                  type="text"
                  value={formData.address.barangay}
                  onChange={(e) => handleInputChange('address.barangay', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ZIP Code *
                </label>
                <input
                  type="text"
                  value={formData.address.zipCode}
                  onChange={(e) => handleInputChange('address.zipCode', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Country *
                </label>
                <input
                  type="text"
                  value={formData.address.country}
                  onChange={(e) => handleInputChange('address.country', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Property Details */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Property Details</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bedrooms *
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.propertyDetails.bedrooms}
                  onChange={(e) => handleInputChange('propertyDetails.bedrooms', parseInt(e.target.value) || '')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bathrooms *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={formData.propertyDetails.bathrooms}
                  onChange={(e) => handleInputChange('propertyDetails.bathrooms', parseFloat(e.target.value) || '')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Square Feet
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.propertyDetails.squareFeet}
                  onChange={(e) => handleInputChange('propertyDetails.squareFeet', parseInt(e.target.value) || '')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Lot Size (sq ft)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.propertyDetails.lotSize}
                  onChange={(e) => handleInputChange('propertyDetails.lotSize', parseInt(e.target.value) || '')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Year Built
                </label>
                <input
                  type="number"
                  min="1800"
                  max={new Date().getFullYear()}
                  value={formData.propertyDetails.yearBuilt}
                  onChange={(e) => handleInputChange('propertyDetails.yearBuilt', parseInt(e.target.value) || '')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Parking
                </label>
                <select
                  value={formData.propertyDetails.parking}
                  onChange={(e) => handleInputChange('propertyDetails.parking', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Select Parking</option>
                  {parkingOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="petFriendly"
                  checked={formData.propertyDetails.petFriendly}
                  onChange={(e) => handleInputChange('propertyDetails.petFriendly', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="petFriendly" className="ml-2 block text-sm text-gray-700">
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
                <label htmlFor="furnished" className="ml-2 block text-sm text-gray-700">
                  Furnished
                </label>
              </div>
            </div>
          </div>

          {/* Utilities */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Utilities Included</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {utilityOptions.map(utility => (
                <div key={utility} className="flex items-center">
                  <input
                    type="checkbox"
                    id={`utility-${utility}`}
                    checked={formData.propertyDetails.utilities.includes(utility)}
                    onChange={(e) => handleArrayChange('utilities', utility, e.target.checked)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor={`utility-${utility}`} className="ml-2 block text-sm text-gray-700 capitalize">
                    {utility.replace('_', ' ')}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Amenities */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Amenities</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {amenityOptions.map(amenity => (
                <div key={amenity} className="flex items-center">
                  <input
                    type="checkbox"
                    id={`amenity-${amenity}`}
                    checked={formData.propertyDetails.amenities.includes(amenity)}
                    onChange={(e) => handleArrayChange('amenities', amenity, e.target.checked)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor={`amenity-${amenity}`} className="ml-2 block text-sm text-gray-700 capitalize">
                    {amenity.replace('_', ' ')}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Images */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Property Images</h2>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Images
              </label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleImageUpload(e.target.files);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={uploadingImages}
              />
              {uploadingImages && (
                <p className="mt-2 text-sm text-gray-600">Uploading images...</p>
              )}
            </div>

            {formData.images.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {formData.images.map((image, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={image.url}
                      alt={`Property ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                    {image.isPrimary && (
                      <div className="absolute top-2 left-2 bg-primary-600 text-white px-2 py-1 rounded text-xs">
                        Primary
                      </div>
                    )}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="bg-red-600 text-white p-1 rounded-full hover:bg-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!image.isPrimary && (
                        <button
                          type="button"
                          onClick={() => setPrimaryImage(index)}
                          className="w-full bg-primary-600 text-white px-2 py-1 rounded text-xs hover:bg-primary-700"
                        >
                          Set Primary
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProperty;
