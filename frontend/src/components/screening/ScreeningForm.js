import React, { useState, useEffect } from 'react';
import { User, Building, CreditCard, Briefcase, FileText, Upload } from 'lucide-react';

const ScreeningForm = ({ onSubmit, tenant, property, loading = false }) => {
  const [formData, setFormData] = useState({
    personalInfo: {
      fullName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      ssn: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: ''
      }
    },
    employmentInfo: {
      employer: '',
      position: '',
      salary: '',
      employmentStartDate: '',
      employerContact: ''
    },
    financialInfo: {
      annualIncome: '',
      creditScore: '',
      bankReferences: [''],
      previousLandlordReferences: [{
        name: '',
        phone: '',
        email: '',
        property: '',
        rentAmount: '',
        leaseStartDate: '',
        leaseEndDate: ''
      }]
    },
    identityVerification: {
      driversLicense: null,
      passport: null,
      utilityBill: null
    }
  });

  const [documents, setDocuments] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (tenant) {
      setFormData(prev => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          fullName: `${tenant.firstName} ${tenant.lastName}`,
          email: tenant.email,
          phone: tenant.phone
        }
      }));
    }
  }, [tenant]);

  const handleInputChange = (section, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const handleNestedInputChange = (section, nestedSection, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [nestedSection]: {
          ...prev[section][nestedSection],
          [field]: value
        }
      }
    }));
  };

  const handleArrayInputChange = (section, field, index, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: prev[section][field].map((item, i) => 
          i === index ? { ...item, [Object.keys(item)[0]]: value } : item
        )
      }
    }));
  };

  const addReference = (type) => {
    if (type === 'landlord') {
      setFormData(prev => ({
        ...prev,
        financialInfo: {
          ...prev.financialInfo,
          previousLandlordReferences: [...prev.financialInfo.previousLandlordReferences, {
            name: '',
            phone: '',
            email: '',
            property: '',
            rentAmount: '',
            leaseStartDate: '',
            leaseEndDate: ''
          }]
        }
      }));
    } else if (type === 'bank') {
      setFormData(prev => ({
        ...prev,
        financialInfo: {
          ...prev.financialInfo,
          bankReferences: [...prev.financialInfo.bankReferences, '']
        }
      }));
    }
  };

  const removeReference = (type, index) => {
    if (type === 'landlord') {
      setFormData(prev => ({
        ...prev,
        financialInfo: {
          ...prev.financialInfo,
          previousLandlordReferences: prev.financialInfo.previousLandlordReferences.filter((_, i) => i !== index)
        }
      }));
    } else if (type === 'bank') {
      setFormData(prev => ({
        ...prev,
        financialInfo: {
          ...prev.financialInfo,
          bankReferences: prev.financialInfo.bankReferences.filter((_, i) => i !== index)
        }
      }));
    }
  };

  const handleFileUpload = (type, file) => {
    setDocuments(prev => [...prev, { type, file }]);
  };

  const validateForm = () => {
    const newErrors = {};

    // Personal Info validation
    if (!formData.personalInfo.fullName) newErrors.fullName = 'Full name is required';
    if (!formData.personalInfo.email) newErrors.email = 'Email is required';
    if (!formData.personalInfo.phone) newErrors.phone = 'Phone is required';
    if (!formData.personalInfo.dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required';
    if (!formData.personalInfo.ssn) newErrors.ssn = 'SSN is required';

    // Financial Info validation
    if (!formData.financialInfo.annualIncome) newErrors.annualIncome = 'Annual income is required';
    if (!formData.financialInfo.creditScore) newErrors.creditScore = 'Credit score is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(formData, documents);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Personal Information */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <div className="flex items-center space-x-2 mb-6">
          <User className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
            <input
              type="text"
              value={formData.personalInfo.fullName}
              onChange={(e) => handleInputChange('personalInfo', 'fullName', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              disabled={!!tenant}
            />
            {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={formData.personalInfo.email}
              onChange={(e) => handleInputChange('personalInfo', 'email', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              disabled={!!tenant}
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
            <input
              type="tel"
              value={formData.personalInfo.phone}
              onChange={(e) => handleInputChange('personalInfo', 'phone', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              disabled={!!tenant}
            />
            {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
            <input
              type="date"
              value={formData.personalInfo.dateOfBirth}
              onChange={(e) => handleInputChange('personalInfo', 'dateOfBirth', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
            {errors.dateOfBirth && <p className="text-red-500 text-xs mt-1">{errors.dateOfBirth}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">SSN</label>
            <input
              type="text"
              value={formData.personalInfo.ssn}
              onChange={(e) => handleInputChange('personalInfo', 'ssn', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="XXX-XX-XXXX"
            />
            {errors.ssn && <p className="text-red-500 text-xs mt-1">{errors.ssn}</p>}
          </div>
        </div>

        {/* Address */}
        <div className="mt-6">
          <h4 className="text-md font-medium text-gray-900 mb-4">Address</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Street Address</label>
              <input
                type="text"
                value={formData.personalInfo.address.street}
                onChange={(e) => handleNestedInputChange('personalInfo', 'address', 'street', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
              <input
                type="text"
                value={formData.personalInfo.address.city}
                onChange={(e) => handleNestedInputChange('personalInfo', 'address', 'city', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
              <input
                type="text"
                value={formData.personalInfo.address.state}
                onChange={(e) => handleNestedInputChange('personalInfo', 'address', 'state', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ZIP Code</label>
              <input
                type="text"
                value={formData.personalInfo.address.zipCode}
                onChange={(e) => handleNestedInputChange('personalInfo', 'address', 'zipCode', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Employment Information */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <div className="flex items-center space-x-2 mb-6">
          <Briefcase className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900">Employment Information</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Employer</label>
            <input
              type="text"
              value={formData.employmentInfo.employer}
              onChange={(e) => handleInputChange('employmentInfo', 'employer', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Position</label>
            <input
              type="text"
              value={formData.employmentInfo.position}
              onChange={(e) => handleInputChange('employmentInfo', 'position', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Salary</label>
            <input
              type="number"
              value={formData.employmentInfo.salary}
              onChange={(e) => handleInputChange('employmentInfo', 'salary', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Employment Start Date</label>
            <input
              type="date"
              value={formData.employmentInfo.employmentStartDate}
              onChange={(e) => handleInputChange('employmentInfo', 'employmentStartDate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Employer Contact</label>
            <input
              type="text"
              value={formData.employmentInfo.employerContact}
              onChange={(e) => handleInputChange('employmentInfo', 'employerContact', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="HR contact information"
            />
          </div>
        </div>
      </div>

      {/* Financial Information */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <div className="flex items-center space-x-2 mb-6">
          <CreditCard className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900">Financial Information</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Annual Income</label>
            <input
              type="number"
              value={formData.financialInfo.annualIncome}
              onChange={(e) => handleInputChange('financialInfo', 'annualIncome', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
            {errors.annualIncome && <p className="text-red-500 text-xs mt-1">{errors.annualIncome}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Credit Score</label>
            <input
              type="number"
              value={formData.financialInfo.creditScore}
              onChange={(e) => handleInputChange('financialInfo', 'creditScore', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              min="300"
              max="850"
            />
            {errors.creditScore && <p className="text-red-500 text-xs mt-1">{errors.creditScore}</p>}
          </div>
        </div>

        {/* Bank References */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-md font-medium text-gray-900">Bank References</h4>
            <button
              type="button"
              onClick={() => addReference('bank')}
              className="px-3 py-1 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
            >
              Add Reference
            </button>
          </div>
          
          {formData.financialInfo.bankReferences.map((reference, index) => (
            <div key={index} className="flex items-center space-x-2 mb-2">
              <input
                type="text"
                value={reference}
                onChange={(e) => {
                  const newReferences = [...formData.financialInfo.bankReferences];
                  newReferences[index] = e.target.value;
                  setFormData(prev => ({
                    ...prev,
                    financialInfo: {
                      ...prev.financialInfo,
                      bankReferences: newReferences
                    }
                  }));
                }}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Bank name and contact information"
              />
              {formData.financialInfo.bankReferences.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeReference('bank', index)}
                  className="px-2 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Previous Landlord References */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-md font-medium text-gray-900">Previous Landlord References</h4>
            <button
              type="button"
              onClick={() => addReference('landlord')}
              className="px-3 py-1 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
            >
              Add Reference
            </button>
          </div>
          
          {formData.financialInfo.previousLandlordReferences.map((reference, index) => (
            <div key={index} className="bg-gray-50 rounded-lg p-4 mb-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Landlord Name</label>
                  <input
                    type="text"
                    value={reference.name}
                    onChange={(e) => {
                      const newReferences = [...formData.financialInfo.previousLandlordReferences];
                      newReferences[index] = { ...newReferences[index], name: e.target.value };
                      setFormData(prev => ({
                        ...prev,
                        financialInfo: {
                          ...prev.financialInfo,
                          previousLandlordReferences: newReferences
                        }
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={reference.phone}
                    onChange={(e) => {
                      const newReferences = [...formData.financialInfo.previousLandlordReferences];
                      newReferences[index] = { ...newReferences[index], phone: e.target.value };
                      setFormData(prev => ({
                        ...prev,
                        financialInfo: {
                          ...prev.financialInfo,
                          previousLandlordReferences: newReferences
                        }
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={reference.email}
                    onChange={(e) => {
                      const newReferences = [...formData.financialInfo.previousLandlordReferences];
                      newReferences[index] = { ...newReferences[index], email: e.target.value };
                      setFormData(prev => ({
                        ...prev,
                        financialInfo: {
                          ...prev.financialInfo,
                          previousLandlordReferences: newReferences
                        }
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Property</label>
                  <input
                    type="text"
                    value={reference.property}
                    onChange={(e) => {
                      const newReferences = [...formData.financialInfo.previousLandlordReferences];
                      newReferences[index] = { ...newReferences[index], property: e.target.value };
                      setFormData(prev => ({
                        ...prev,
                        financialInfo: {
                          ...prev.financialInfo,
                          previousLandlordReferences: newReferences
                        }
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rent Amount</label>
                  <input
                    type="number"
                    value={reference.rentAmount}
                    onChange={(e) => {
                      const newReferences = [...formData.financialInfo.previousLandlordReferences];
                      newReferences[index] = { ...newReferences[index], rentAmount: e.target.value };
                      setFormData(prev => ({
                        ...prev,
                        financialInfo: {
                          ...prev.financialInfo,
                          previousLandlordReferences: newReferences
                        }
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Lease Start Date</label>
                  <input
                    type="date"
                    value={reference.leaseStartDate}
                    onChange={(e) => {
                      const newReferences = [...formData.financialInfo.previousLandlordReferences];
                      newReferences[index] = { ...newReferences[index], leaseStartDate: e.target.value };
                      setFormData(prev => ({
                        ...prev,
                        financialInfo: {
                          ...prev.financialInfo,
                          previousLandlordReferences: newReferences
                        }
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Lease End Date</label>
                  <input
                    type="date"
                    value={reference.leaseEndDate}
                    onChange={(e) => {
                      const newReferences = [...formData.financialInfo.previousLandlordReferences];
                      newReferences[index] = { ...newReferences[index], leaseEndDate: e.target.value };
                      setFormData(prev => ({
                        ...prev,
                        financialInfo: {
                          ...prev.financialInfo,
                          previousLandlordReferences: newReferences
                        }
                      }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
              </div>
              
              {formData.financialInfo.previousLandlordReferences.length > 1 && (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeReference('landlord', index)}
                    className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                  >
                    Remove Reference
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Document Upload */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <div className="flex items-center space-x-2 mb-6">
          <Upload className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900">Document Upload</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Driver's License</label>
            <input
              type="file"
              onChange={(e) => handleFileUpload('driversLicense', e.target.files[0])}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              accept=".pdf,.jpg,.jpeg,.png"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Passport</label>
            <input
              type="file"
              onChange={(e) => handleFileUpload('passport', e.target.files[0])}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              accept=".pdf,.jpg,.jpeg,.png"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Utility Bill</label>
            <input
              type="file"
              onChange={(e) => handleFileUpload('utilityBill', e.target.files[0])}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              accept=".pdf,.jpg,.jpeg,.png"
            />
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end space-x-4">
        <button
          type="button"
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Creating Screening...' : 'Create Screening'}
        </button>
      </div>
    </form>
  );
};

export default ScreeningForm;

