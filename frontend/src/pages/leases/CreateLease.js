import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LeaseFileUpload from '../../components/leases/LeaseFileUpload';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  FileText, 
  Calendar, 
  User, 
  Home,
  Save,
  Upload,
  Plus,
  Minus
} from 'lucide-react';

const CreateLease = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [properties, setProperties] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [errors, setErrors] = useState({});
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    property: '',
    tenant: '',
    leaseType: '',
    startDate: '',
    endDate: '',
    rentAmount: '',
    rentCurrency: 'PHP',
    rentPeriod: 'monthly',
    securityDeposit: {
      amount: '',
      currency: 'PHP'
    },
    utilities: {
      included: [],
      tenantResponsible: []
    },
    leaseTerms: {
      lateFee: {
        amount: '',
        gracePeriod: 5
      },
      petPolicy: {
        allowed: false,
        petDeposit: '',
        petRent: '',
        restrictions: ''
      },
      smokingPolicy: {
        allowed: false,
        restrictions: ''
      },
      maintenance: {
        tenantResponsible: [],
        landlordResponsible: []
      },
      termination: {
        noticePeriod: 30,
        earlyTerminationFee: ''
      }
    },
    renewalOptions: {
      autoRenew: false,
      renewalPeriod: 'monthly',
      rentIncrease: ''
    },
    specialConditions: [''],
    notes: ''
  });

  const leaseTypes = [
    { value: 'fixed_term', label: 'Fixed Term' },
    { value: 'month_to_month', label: 'Month to Month' },
    { value: 'week_to_week', label: 'Week to Week' },
    { value: 'custom', label: 'Custom' }
  ];

  const utilityOptions = [
    { value: 'electricity', label: 'Electricity' },
    { value: 'water', label: 'Water' },
    { value: 'gas', label: 'Gas' },
    { value: 'internet', label: 'Internet' },
    { value: 'cable', label: 'Cable' },
    { value: 'trash', label: 'Trash' },
    { value: 'sewer', label: 'Sewer' },
    { value: 'heating', label: 'Heating' },
    { value: 'cooling', label: 'Cooling' }
  ];

  const maintenanceOptions = {
    tenantResponsible: [
      { value: 'minor_repairs', label: 'Minor Repairs' },
      { value: 'yard_maintenance', label: 'Yard Maintenance' },
      { value: 'snow_removal', label: 'Snow Removal' },
      { value: 'cleaning', label: 'Cleaning' },
      { value: 'pest_control', label: 'Pest Control' }
    ],
    landlordResponsible: [
      { value: 'major_repairs', label: 'Major Repairs' },
      { value: 'appliance_repair', label: 'Appliance Repair' },
      { value: 'structural_issues', label: 'Structural Issues' },
      { value: 'plumbing', label: 'Plumbing' },
      { value: 'electrical', label: 'Electrical' },
      { value: 'hvac', label: 'HVAC' }
    ]
  };

  useEffect(() => {
    if (user?.role === 'landlord') {
      fetchProperties();
      fetchTenants();
    }
  }, [user]);

  const fetchProperties = async () => {
    try {
      const response = await axios.get('/api/properties/my');
      setProperties(response.data.data.properties);
    } catch (error) {
      console.error('Failed to fetch properties:', error);
    }
  };

  const fetchTenants = async () => {
    try {
      const response = await axios.get('/api/admin/users?role=tenant');
      setTenants(response.data.data.users);
    } catch (error) {
      console.error('Failed to fetch tenants:', error);
    }
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child, subChild] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: subChild ? {
            ...prev[parent][child],
            [subChild]: value
          } : value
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
    const fieldParts = field.split('.');
    
    setFormData(prev => {
      const newFormData = { ...prev };
      let current = newFormData;
      
      // Navigate to the parent object
      for (let i = 0; i < fieldParts.length - 1; i++) {
        current = current[fieldParts[i]];
      }
      
      // Get the array field name (last part)
      const arrayField = fieldParts[fieldParts.length - 1];
      
      // Update the array
      current[arrayField] = checked 
        ? [...current[arrayField], value]
        : current[arrayField].filter(item => item !== value);
      
      return newFormData;
    });
  };

  const addSpecialCondition = () => {
    setFormData(prev => ({
      ...prev,
      specialConditions: [...prev.specialConditions, '']
    }));
  };

  const removeSpecialCondition = (index) => {
    setFormData(prev => ({
      ...prev,
      specialConditions: prev.specialConditions.filter((_, i) => i !== index)
    }));
  };

  const updateSpecialCondition = (index, value) => {
    setFormData(prev => ({
      ...prev,
      specialConditions: prev.specialConditions.map((condition, i) => 
        i === index ? value : condition
      )
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.property) newErrors.property = 'Property is required';
    if (!formData.tenant) newErrors.tenant = 'Tenant is required';
    if (!formData.leaseType) newErrors.leaseType = 'Lease type is required';
    if (!formData.startDate) newErrors.startDate = 'Start date is required';
    if (!formData.endDate) newErrors.endDate = 'End date is required';
    if (!formData.rentAmount) newErrors.rentAmount = 'Rent amount is required';

    if (formData.startDate && formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
      newErrors.endDate = 'End date must be after start date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        rentAmount: parseFloat(formData.rentAmount),
        securityDeposit: {
          ...formData.securityDeposit,
          amount: parseFloat(formData.securityDeposit.amount) || 0
        },
        leaseTerms: {
          ...formData.leaseTerms,
          lateFee: {
            ...formData.leaseTerms.lateFee,
            amount: parseFloat(formData.leaseTerms.lateFee.amount) || 0
          },
          petPolicy: {
            ...formData.leaseTerms.petPolicy,
            petDeposit: parseFloat(formData.leaseTerms.petPolicy.petDeposit) || 0,
            petRent: parseFloat(formData.leaseTerms.petPolicy.petRent) || 0
          },
          termination: {
            ...formData.leaseTerms.termination,
            earlyTerminationFee: parseFloat(formData.leaseTerms.termination.earlyTerminationFee) || 0
          }
        },
        renewalOptions: {
          ...formData.renewalOptions,
          rentIncrease: parseFloat(formData.renewalOptions.rentIncrease) || 0
        },
        specialConditions: formData.specialConditions.filter(condition => condition.trim())
      };

      const response = await axios.post('/api/leases', submitData);
      
      // Upload file if selected
      if (selectedFile) {
        const formDataFile = new FormData();
        formDataFile.append('leaseFile', selectedFile);
        
        await axios.post(`/api/leases/${response.data.data.lease._id}/upload`, formDataFile, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      toast.success('Lease agreement created successfully!');
      navigate('/leases');
    } catch (error) {
      console.error('Failed to create lease:', error);
      const message = error.response?.data?.message || 'Failed to create lease agreement';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const saveDraft = async () => {
    setLoading(true);
    try {
      const submitData = {
        ...formData,
        status: 'draft',
        rentAmount: parseFloat(formData.rentAmount) || 0,
        securityDeposit: {
          ...formData.securityDeposit,
          amount: parseFloat(formData.securityDeposit.amount) || 0
        }
      };

      await axios.post('/api/leases', submitData);
      toast.success('Draft saved successfully!');
      navigate('/leases');
    } catch (error) {
      console.error('Failed to save draft:', error);
      toast.error('Failed to save draft');
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'landlord') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only landlords can create lease agreements.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create Lease Agreement</h1>
          <p className="text-gray-600 mt-2">Create a new lease agreement for your property</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h2>
            
            <div className="space-y-6">
              <Input
                label="Lease Title"
                type="text"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                error={errors.title}
                required
                placeholder="e.g., Lease Agreement for 123 Main Street"
                icon={<FileText className="h-5 w-5 text-gray-400" />}
              />

              <div>
                <label className="form-label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Brief description of the lease agreement..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">Property</label>
                  <select
                    value={formData.property}
                    onChange={(e) => handleInputChange('property', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.property ? 'border-red-300' : 'border-gray-300'}`}
                    required
                  >
                    <option value="">Select property</option>
                    {properties.map(property => (
                      <option key={property._id} value={property._id}>
                        {property.title} - {property.address?.street}, {property.address?.barangay}, {property.address?.city}
                      </option>
                    ))}
                  </select>
                  {errors.property && <p className="error-message">{errors.property}</p>}
                </div>

                <div>
                  <label className="form-label">Tenant</label>
                  <select
                    value={formData.tenant}
                    onChange={(e) => handleInputChange('tenant', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.tenant ? 'border-red-300' : 'border-gray-300'}`}
                    required
                  >
                    <option value="">Select tenant</option>
                    {tenants.map(tenant => (
                      <option key={tenant._id} value={tenant._id}>
                        {tenant.firstName} {tenant.lastName} - {tenant.email}
                      </option>
                    ))}
                  </select>
                  {errors.tenant && <p className="error-message">{errors.tenant}</p>}
                </div>
              </div>

              <div>
                <label className="form-label">Lease Type</label>
                <select
                  value={formData.leaseType}
                  onChange={(e) => handleInputChange('leaseType', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.leaseType ? 'border-red-300' : 'border-gray-300'}`}
                  required
                >
                  <option value="">Select lease type</option>
                  {leaseTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
                {errors.leaseType && <p className="error-message">{errors.leaseType}</p>}
              </div>
            </div>
          </Card>

          {/* Lease Period */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Lease Period</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Start Date"
                type="date"
                value={formData.startDate}
                onChange={(e) => handleInputChange('startDate', e.target.value)}
                error={errors.startDate}
                required
                icon={<Calendar className="h-5 w-5 text-gray-400" />}
              />

              <Input
                label="End Date"
                type="date"
                value={formData.endDate}
                onChange={(e) => handleInputChange('endDate', e.target.value)}
                error={errors.endDate}
                required
                icon={<Calendar className="h-5 w-5 text-gray-400" />}
              />
            </div>
          </Card>

          {/* Financial Terms */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Financial Terms</h2>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                  label="Rent Amount"
                  type="number"
                  value={formData.rentAmount}
                  onChange={(e) => handleInputChange('rentAmount', e.target.value)}
                  error={errors.rentAmount}
                  required
                  placeholder="1200"
                  icon={<span className="text-gray-400">₱</span>}
                />

                <div>
                  <label className="form-label">Currency</label>
                  <select
                    value={formData.rentCurrency}
                    onChange={(e) => handleInputChange('rentCurrency', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="PHP">PHP (Philippine Peso)</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                  </select>
                </div>

                <div>
                  <label className="form-label">Rent Period</label>
                  <select
                    value={formData.rentPeriod}
                    onChange={(e) => handleInputChange('rentPeriod', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                    <option value="daily">Daily</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Security Deposit"
                  type="number"
                  value={formData.securityDeposit.amount}
                  onChange={(e) => handleInputChange('securityDeposit.amount', e.target.value)}
                  placeholder="1200"
                />

                <div>
                  <label className="form-label">Deposit Currency</label>
                  <select
                    value={formData.securityDeposit.currency}
                    onChange={(e) => handleInputChange('securityDeposit.currency', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="PHP">PHP (Philippine Peso)</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                  </select>
                </div>
              </div>
            </div>
          </Card>

          {/* Utilities */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Utilities</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="form-label">Utilities Included</label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {utilityOptions.map(utility => (
                    <div key={utility.value} className="flex items-center">
                      <input
                        type="checkbox"
                        id={`included-${utility.value}`}
                        checked={formData.utilities.included.includes(utility.value)}
                        onChange={(e) => handleArrayChange('utilities.included', utility.value, e.target.checked)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <label htmlFor={`included-${utility.value}`} className="ml-2 text-sm text-gray-700">
                        {utility.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Tenant Responsible</label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {utilityOptions.map(utility => (
                    <div key={utility.value} className="flex items-center">
                      <input
                        type="checkbox"
                        id={`tenant-${utility.value}`}
                        checked={formData.utilities.tenantResponsible.includes(utility.value)}
                        onChange={(e) => handleArrayChange('utilities.tenantResponsible', utility.value, e.target.checked)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <label htmlFor={`tenant-${utility.value}`} className="ml-2 text-sm text-gray-700">
                        {utility.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Lease Terms */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Lease Terms</h2>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Late Fee Amount"
                  type="number"
                  value={formData.leaseTerms.lateFee.amount}
                  onChange={(e) => handleInputChange('leaseTerms.lateFee.amount', e.target.value)}
                  placeholder="50"
                />

                <Input
                  label="Grace Period (days)"
                  type="number"
                  value={formData.leaseTerms.lateFee.gracePeriod}
                  onChange={(e) => handleInputChange('leaseTerms.lateFee.gracePeriod', e.target.value)}
                  placeholder="5"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">Pet Policy</label>
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="petAllowed"
                        checked={formData.leaseTerms.petPolicy.allowed}
                        onChange={(e) => handleInputChange('leaseTerms.petPolicy.allowed', e.target.checked)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <label htmlFor="petAllowed" className="ml-2 text-sm text-gray-700">
                        Pets Allowed
                      </label>
                    </div>
                    
                    {formData.leaseTerms.petPolicy.allowed && (
                      <>
                        <Input
                          label="Pet Deposit"
                          type="number"
                          value={formData.leaseTerms.petPolicy.petDeposit}
                          onChange={(e) => handleInputChange('leaseTerms.petPolicy.petDeposit', e.target.value)}
                          placeholder="200"
                        />
                        <Input
                          label="Pet Rent (monthly)"
                          type="number"
                          value={formData.leaseTerms.petPolicy.petRent}
                          onChange={(e) => handleInputChange('leaseTerms.petPolicy.petRent', e.target.value)}
                          placeholder="25"
                        />
                        <div>
                          <label className="form-label">Pet Restrictions</label>
                          <textarea
                            value={formData.leaseTerms.petPolicy.restrictions}
                            onChange={(e) => handleInputChange('leaseTerms.petPolicy.restrictions', e.target.value)}
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            placeholder="e.g., Dogs only, maximum 2 pets, no aggressive breeds"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="form-label">Smoking Policy</label>
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="smokingAllowed"
                        checked={formData.leaseTerms.smokingPolicy.allowed}
                        onChange={(e) => handleInputChange('leaseTerms.smokingPolicy.allowed', e.target.checked)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <label htmlFor="smokingAllowed" className="ml-2 text-sm text-gray-700">
                        Smoking Allowed
                      </label>
                    </div>
                    
                    <div>
                      <label className="form-label">Smoking Restrictions</label>
                      <textarea
                        value={formData.leaseTerms.smokingPolicy.restrictions}
                        onChange={(e) => handleInputChange('leaseTerms.smokingPolicy.restrictions', e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="e.g., Outside only, designated areas"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">Tenant Maintenance Responsibilities</label>
                  <div className="space-y-2 mt-2">
                    {maintenanceOptions.tenantResponsible.map(option => (
                      <div key={option.value} className="flex items-center">
                        <input
                          type="checkbox"
                          id={`tenant-maint-${option.value}`}
                          checked={formData.leaseTerms.maintenance.tenantResponsible.includes(option.value)}
                          onChange={(e) => handleArrayChange('leaseTerms.maintenance.tenantResponsible', option.value, e.target.checked)}
                          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                        />
                        <label htmlFor={`tenant-maint-${option.value}`} className="ml-2 text-sm text-gray-700">
                          {option.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label">Landlord Maintenance Responsibilities</label>
                  <div className="space-y-2 mt-2">
                    {maintenanceOptions.landlordResponsible.map(option => (
                      <div key={option.value} className="flex items-center">
                        <input
                          type="checkbox"
                          id={`landlord-maint-${option.value}`}
                          checked={formData.leaseTerms.maintenance.landlordResponsible.includes(option.value)}
                          onChange={(e) => handleArrayChange('leaseTerms.maintenance.landlordResponsible', option.value, e.target.checked)}
                          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                        />
                        <label htmlFor={`landlord-maint-${option.value}`} className="ml-2 text-sm text-gray-700">
                          {option.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Notice Period (days)"
                  type="number"
                  value={formData.leaseTerms.termination.noticePeriod}
                  onChange={(e) => handleInputChange('leaseTerms.termination.noticePeriod', e.target.value)}
                  placeholder="30"
                />

                <Input
                  label="Early Termination Fee"
                  type="number"
                  value={formData.leaseTerms.termination.earlyTerminationFee}
                  onChange={(e) => handleInputChange('leaseTerms.termination.earlyTerminationFee', e.target.value)}
                  placeholder="500"
                />
              </div>
            </div>
          </Card>

          {/* Special Conditions */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Special Conditions</h2>
            
            <div className="space-y-4">
              {formData.specialConditions.map((condition, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={condition}
                    onChange={(e) => updateSpecialCondition(index, e.target.value)}
                    placeholder="Enter special condition..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                  {formData.specialConditions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSpecialCondition(index)}
                      className="p-2 text-red-600 hover:text-red-700"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
              
              <button
                type="button"
                onClick={addSpecialCondition}
                className="flex items-center text-primary-600 hover:text-primary-700"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Special Condition
              </button>
            </div>
          </Card>

          {/* Notes */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Additional Notes</h2>
            
            <div>
              <label className="form-label">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Any additional notes or terms..."
              />
            </div>
          </Card>

          {/* File Upload */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Lease Document</h2>
            
            <LeaseFileUpload
              onFileSelect={setSelectedFile}
              currentFile={selectedFile}
            />
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-between">
            <Button
              type="button"
              variant="secondary"
              onClick={saveDraft}
              loading={loading}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Draft
            </Button>
            
            <Button type="submit" variant="primary" loading={loading}>
              <Upload className="h-4 w-4 mr-2" />
              Create Lease Agreement
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateLease;
