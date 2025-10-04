import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import MaintenanceImageUpload from '../../components/maintenance/MaintenanceImageUpload';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Wrench, 
  Calendar, 
  MapPin, 
  User, 
  Home,
  Save,
  Send,
  Plus
} from 'lucide-react';

const CreateMaintenance = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [properties, setProperties] = useState([]);
  const [leases, setLeases] = useState([]);
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    property: '',
    lease: '',
    category: '',
    priority: 'medium',
    location: '',
    estimatedCost: {
      amount: '',
      currency: 'PHP'
    },
    isUrgent: false,
    requiresEntry: false,
    entryInstructions: '',
    tenantNotes: ''
  });

  const categories = [
    { value: 'plumbing', label: 'Plumbing' },
    { value: 'electrical', label: 'Electrical' },
    { value: 'hvac', label: 'HVAC' },
    { value: 'appliance', label: 'Appliance' },
    { value: 'structural', label: 'Structural' },
    { value: 'pest_control', label: 'Pest Control' },
    { value: 'cleaning', label: 'Cleaning' },
    { value: 'security', label: 'Security' },
    { value: 'other', label: 'Other' }
  ];

  const priorities = [
    { value: 'low', label: 'Low', description: 'Can wait a few days' },
    { value: 'medium', label: 'Medium', description: 'Should be addressed within 24-48 hours' },
    { value: 'high', label: 'High', description: 'Needs attention within 24 hours' },
    { value: 'emergency', label: 'Emergency', description: 'Immediate attention required' }
  ];

  useEffect(() => {
    if (user?.role === 'tenant') {
      fetchUserLeases();
    }
  }, [user]);

  const fetchUserLeases = async () => {
    try {
      const response = await axios.get('/api/leases/my');
      setLeases(response.data.data.leases);
    } catch (error) {
      console.error('Failed to fetch leases:', error);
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
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleLeaseChange = (leaseId) => {
    const selectedLease = leases.find(lease => lease._id === leaseId);
    if (selectedLease) {
      setFormData(prev => ({
        ...prev,
        lease: leaseId,
        property: selectedLease.property._id
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.lease) newErrors.lease = 'Please select a lease';
    if (!formData.category) newErrors.category = 'Category is required';
    if (!formData.location.trim()) newErrors.location = 'Location is required';

    if (formData.title.length > 200) {
      newErrors.title = 'Title cannot exceed 200 characters';
    }

    if (formData.description.length > 2000) {
      newErrors.description = 'Description cannot exceed 2000 characters';
    }

    if (formData.location.length > 200) {
      newErrors.location = 'Location cannot exceed 200 characters';
    }

    if (formData.estimatedCost.amount && isNaN(formData.estimatedCost.amount)) {
      newErrors.estimatedCost = 'Estimated cost must be a valid number';
    }

    if (formData.requiresEntry && !formData.entryInstructions.trim()) {
      newErrors.entryInstructions = 'Entry instructions are required when entry is needed';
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
        estimatedCost: {
          ...formData.estimatedCost,
          amount: formData.estimatedCost.amount ? parseFloat(formData.estimatedCost.amount) : undefined
        }
      };

      const response = await axios.post('/api/maintenance', submitData);
      
      // Upload images if any
      if (images.length > 0) {
        const formDataFile = new FormData();
        images.forEach((image, index) => {
          if (image.file) {
            formDataFile.append('images', image.file);
            if (image.caption) {
              formDataFile.append('captions', image.caption);
            }
          }
        });
        
        await axios.post(`/api/maintenance/${response.data.data.request._id}/images`, formDataFile, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      toast.success('Maintenance request submitted successfully!');
      navigate('/maintenance');
    } catch (error) {
      console.error('Failed to create maintenance request:', error);
      const message = error.response?.data?.message || 'Failed to create maintenance request';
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
        estimatedCost: {
          ...formData.estimatedCost,
          amount: formData.estimatedCost.amount ? parseFloat(formData.estimatedCost.amount) : undefined
        }
      };

      await axios.post('/api/maintenance', submitData);
      toast.success('Draft saved successfully!');
      navigate('/maintenance');
    } catch (error) {
      console.error('Failed to save draft:', error);
      toast.error('Failed to save draft');
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'tenant') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only tenants can submit maintenance requests.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Submit Maintenance Request</h1>
          <p className="text-gray-600 mt-2">Report maintenance issues for your rental property</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h2>
            
            <div className="space-y-6">
              <Input
                label="Request Title"
                type="text"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                error={errors.title}
                required
                placeholder="e.g., Kitchen faucet is leaking"
                icon={<Wrench className="h-5 w-5 text-gray-400" />}
              />

              <div>
                <label className="form-label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={4}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.description ? 'border-red-300' : 'border-gray-300'}`}
                  placeholder="Please provide a detailed description of the maintenance issue..."
                  required
                />
                {errors.description && <p className="error-message">{errors.description}</p>}
                <p className="text-sm text-gray-500 mt-1">
                  {formData.description.length}/2000 characters
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">Lease Agreement</label>
                  <select
                    value={formData.lease}
                    onChange={(e) => handleLeaseChange(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.lease ? 'border-red-300' : 'border-gray-300'}`}
                    required
                  >
                    <option value="">Select lease agreement</option>
                    {leases.map(lease => (
                      <option key={lease._id} value={lease._id}>
                        {lease.title} - {lease.property?.title}
                      </option>
                    ))}
                  </select>
                  {errors.lease && <p className="error-message">{errors.lease}</p>}
                </div>

                <div>
                  <label className="form-label">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => handleInputChange('category', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.category ? 'border-red-300' : 'border-gray-300'}`}
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map(category => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                  {errors.category && <p className="error-message">{errors.category}</p>}
                </div>
              </div>

              <Input
                label="Location"
                type="text"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                error={errors.location}
                required
                placeholder="e.g., Kitchen, Master bedroom, Basement"
                icon={<MapPin className="h-5 w-5 text-gray-400" />}
              />
            </div>
          </Card>

          {/* Priority and Urgency */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Priority & Urgency</h2>
            
            <div className="space-y-6">
              <div>
                <label className="form-label">Priority Level</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  {priorities.map(priority => (
                    <div
                      key={priority.value}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        formData.priority === priority.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      onClick={() => handleInputChange('priority', priority.value)}
                    >
                      <div className="flex items-center">
                        <input
                          type="radio"
                          name="priority"
                          value={priority.value}
                          checked={formData.priority === priority.value}
                          onChange={(e) => handleInputChange('priority', e.target.value)}
                          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                        />
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {priority.label}
                          </div>
                          <div className="text-sm text-gray-500">
                            {priority.description}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isUrgent"
                  checked={formData.isUrgent}
                  onChange={(e) => handleInputChange('isUrgent', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="isUrgent" className="ml-2 text-sm text-gray-700">
                  This is an urgent request requiring immediate attention
                </label>
              </div>
            </div>
          </Card>

          {/* Cost Estimation */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Cost Estimation (Optional)</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Estimated Cost"
                type="number"
                value={formData.estimatedCost.amount}
                onChange={(e) => handleInputChange('estimatedCost.amount', e.target.value)}
                error={errors.estimatedCost}
                placeholder="0.00"
                icon={<User className="h-5 w-5 text-gray-400" />}
              />

              <div>
                <label className="form-label">Currency</label>
                <select
                  value={formData.estimatedCost.currency}
                  onChange={(e) => handleInputChange('estimatedCost.currency', e.target.value)}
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
          </Card>

          {/* Entry Requirements */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Entry Requirements</h2>
            
            <div className="space-y-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="requiresEntry"
                  checked={formData.requiresEntry}
                  onChange={(e) => handleInputChange('requiresEntry', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="requiresEntry" className="ml-2 text-sm text-gray-700">
                  Maintenance requires entry to the property
                </label>
              </div>

              {formData.requiresEntry && (
                <div>
                  <label className="form-label">Entry Instructions</label>
                  <textarea
                    value={formData.entryInstructions}
                    onChange={(e) => handleInputChange('entryInstructions', e.target.value)}
                    rows={3}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${errors.entryInstructions ? 'border-red-300' : 'border-gray-300'}`}
                    placeholder="e.g., Key is under the doormat, please call before entering, etc."
                    required={formData.requiresEntry}
                  />
                  {errors.entryInstructions && <p className="error-message">{errors.entryInstructions}</p>}
                </div>
              )}
            </div>
          </Card>

          {/* Additional Notes */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Additional Notes</h2>
            
            <div>
              <label className="form-label">Additional Notes (Optional)</label>
              <textarea
                value={formData.tenantNotes}
                onChange={(e) => handleInputChange('tenantNotes', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Any additional information that might be helpful..."
              />
            </div>
          </Card>

          {/* Image Upload */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Photos</h2>
            
            <MaintenanceImageUpload
              images={images}
              onImagesChange={setImages}
              maxImages={10}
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
              <Send className="h-4 w-4 mr-2" />
              Submit Request
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateMaintenance;
