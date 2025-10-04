import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Building } from 'lucide-react';
import ScreeningForm from '../../components/screening/ScreeningForm';

const CreateScreening = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [tenants, setTenants] = useState([]);
  const [properties, setProperties] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [step, setStep] = useState(1); // 1: Select tenant & property, 2: Fill form

  useEffect(() => {
    fetchTenants();
    fetchProperties();
  }, []);

  const fetchTenants = async () => {
    try {
      const response = await fetch('/api/users?role=tenant', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setTenants(data.users || []);
      }
    } catch (error) {
      console.error('Error fetching tenants:', error);
    }
  };

  const fetchProperties = async () => {
    try {
      const response = await fetch('/api/properties', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProperties(data.properties || []);
      }
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  };

  const handleTenantSelect = (tenant) => {
    setSelectedTenant(tenant);
    if (selectedProperty) {
      setStep(2);
    }
  };

  const handlePropertySelect = (property) => {
    setSelectedProperty(property);
    if (selectedTenant) {
      setStep(2);
    }
  };

  const handleFormSubmit = async (formData, documents) => {
    setLoading(true);
    try {
      const response = await fetch('/api/screening', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          tenantId: selectedTenant._id,
          propertyId: selectedProperty._id,
          screeningData: formData
        })
      });

      if (response.ok) {
        const screening = await response.json();
        
        // Upload documents if any
        if (documents.length > 0) {
          const formData = new FormData();
          documents.forEach(doc => {
            formData.append('documents', doc.file);
          });
          
          await fetch(`/api/screening/${screening._id}/documents`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: formData
          });
        }
        
        navigate(`/screening/${screening._id}`);
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to create screening');
      }
    } catch (error) {
      console.error('Error creating screening:', error);
      alert('Failed to create screening');
    } finally {
      setLoading(false);
    }
  };

  const UserCard = ({ user, isSelected, onClick }) => (
    <div
      onClick={onClick}
      className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 ${
        isSelected 
          ? 'border-primary-500 bg-primary-50' 
          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
      }`}
    >
      <div className="flex items-center space-x-3">
        <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
          {user.profileImage ? (
            <img
              src={user.profileImage}
              alt={`${user.firstName} ${user.lastName}`}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <User className="h-6 w-6 text-primary-600" />
          )}
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-gray-900">
            {user.firstName} {user.lastName}
          </h3>
          <p className="text-sm text-gray-600">{user.email}</p>
          <p className="text-sm text-gray-500">{user.phone}</p>
        </div>
        {isSelected && (
          <div className="w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center">
            <div className="w-2 h-2 bg-white rounded-full"></div>
          </div>
        )}
      </div>
    </div>
  );

  const PropertyCard = ({ property, isSelected, onClick }) => (
    <div
      onClick={onClick}
      className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 ${
        isSelected 
          ? 'border-primary-500 bg-primary-50' 
          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
      }`}
    >
      <div className="flex items-start space-x-3">
        <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
          {property.images && property.images.length > 0 ? (
            <img
              src={property.images[0]}
              alt={property.title}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <Building className="h-6 w-6 text-gray-500" />
          )}
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-gray-900">{property.title}</h3>
          <p className="text-sm text-gray-600">{property.address}</p>
          <p className="text-sm text-gray-500">
            {property.type} • ${property.monthlyRent}/month
          </p>
        </div>
        {isSelected && (
          <div className="w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center">
            <div className="w-2 h-2 bg-white rounded-full"></div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
        >
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create New Screening</h1>
          <p className="text-gray-600">
            {step === 1 ? 'Select tenant and property' : 'Complete screening information'}
          </p>
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="flex items-center space-x-4">
        <div className={`flex items-center space-x-2 ${step >= 1 ? 'text-primary-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            step >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
          }`}>
            1
          </div>
          <span className="font-medium">Select Tenant & Property</span>
        </div>
        
        <div className={`w-16 h-1 ${step >= 2 ? 'bg-primary-600' : 'bg-gray-200'}`}></div>
        
        <div className={`flex items-center space-x-2 ${step >= 2 ? 'text-primary-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            step >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
          }`}>
            2
          </div>
          <span className="font-medium">Screening Details</span>
        </div>
      </div>

      {step === 1 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Tenant Selection */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Select Tenant</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {tenants.map((tenant) => (
                <UserCard
                  key={tenant._id}
                  user={tenant}
                  isSelected={selectedTenant?._id === tenant._id}
                  onClick={() => handleTenantSelect(tenant)}
                />
              ))}
            </div>
            {tenants.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <User className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p>No tenants available</p>
              </div>
            )}
          </div>

          {/* Property Selection */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Select Property</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {properties.map((property) => (
                <PropertyCard
                  key={property._id}
                  property={property}
                  isSelected={selectedProperty?._id === property._id}
                  onClick={() => handlePropertySelect(property)}
                />
              ))}
            </div>
            {properties.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Building className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p>No properties available</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <ScreeningForm
          onSubmit={handleFormSubmit}
          tenant={selectedTenant}
          property={selectedProperty}
          loading={loading}
        />
      )}

      {/* Step 1 Actions */}
      {step === 1 && selectedTenant && selectedProperty && (
        <div className="flex justify-end">
          <button
            onClick={() => setStep(2)}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-200"
          >
            Continue to Screening Details
          </button>
        </div>
      )}
    </div>
  );
};

export default CreateScreening;

