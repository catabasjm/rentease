import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import PropertyGrid from '../../components/properties/PropertyGrid';
import Button from '../../components/ui/Button';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus, XCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const MyProperties = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedProperties, setSelectedProperties] = useState([]);

  useEffect(() => {
    if (user?.role === 'landlord') {
      fetchMyProperties();
    }
  }, [user, statusFilter]);

  const fetchMyProperties = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      
      const response = await axios.get(`/api/properties/my?${params}`);
      setProperties(response.data.data.properties);
    } catch (error) {
      console.error('Failed to fetch properties:', error);
      console.error('Error response:', error.response?.data);
      const message = error.response?.data?.message || 'Failed to load your properties';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (property) => {
    // Navigate to edit page
    navigate(`/properties/${property._id}/edit`);
  };

  const handleDelete = async (property) => {
    if (window.confirm(`Are you sure you want to delete "${property.title}"? This action cannot be undone.`)) {
      try {
        await axios.delete(`/api/properties/${property._id}`);
        toast.success('Property deleted successfully');
        fetchMyProperties();
      } catch (error) {
        console.error('Failed to delete property:', error);
        toast.error('Failed to delete property');
      }
    }
  };

  const handleUnlist = async (property) => {
    if (window.confirm(`Are you sure you want to unlist "${property.title}"?`)) {
      try {
        await axios.put(`/api/properties/${property._id}/unlist`);
        toast.success('Property unlisted successfully');
        fetchMyProperties();
      } catch (error) {
        console.error('Failed to unlist property:', error);
        toast.error('Failed to unlist property');
      }
    }
  };

  const handleSubmitForApproval = async (property) => {
    try {
      await axios.post(`/api/properties/${property._id}/submit`);
      toast.success('Property submitted for approval');
      fetchMyProperties();
    } catch (error) {
      console.error('Failed to submit property:', error);
      toast.error('Failed to submit property for approval');
    }
  };

  const getStatusStats = () => {
    const stats = {
      total: properties.length,
      draft: properties.filter(p => p.status === 'draft').length,
      pending: properties.filter(p => p.status === 'pending_approval').length,
      approved: properties.filter(p => p.status === 'approved').length,
      rejected: properties.filter(p => p.status === 'rejected').length,
      unlisted: properties.filter(p => p.status === 'unlisted').length
    };
    return stats;
  };

  const stats = getStatusStats();

  if (user?.role !== 'landlord') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only landlords can access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Properties</h1>
            <p className="text-gray-600 mt-2">
              Manage your property listings
            </p>
          </div>
          
          <Link to="/properties/create">
            <Button variant="primary" className="mt-4 md:mt-0">
              <Plus className="h-5 w-5 mr-2" />
              Add New Property
            </Button>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-600">Total</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-gray-600">{stats.draft}</div>
            <div className="text-sm text-gray-600">Draft</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <div className="text-sm text-gray-600">Pending</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
            <div className="text-sm text-gray-600">Approved</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
            <div className="text-sm text-gray-600">Rejected</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-gray-600">{stats.unlisted}</div>
            <div className="text-sm text-gray-600">Unlisted</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-gray-700">Filter by status:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">All Status</option>
                <option value="draft">Draft</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="unlisted">Unlisted</option>
              </select>
            </div>
            
            <div className="text-sm text-gray-600">
              Showing {properties.length} properties
            </div>
          </div>
        </div>

        {/* Properties Grid */}
        <PropertyGrid
          properties={properties}
          loading={loading}
          showActions={true}
          isAdmin={false}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onUnlist={handleUnlist}
          onApprove={undefined}
          onReject={undefined}
          emptyMessage="You haven't listed any properties yet. Create your first listing to get started!"
        />

        {/* Action Buttons for Draft Properties */}
        {properties.some(p => p.status === 'draft') && (
          <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-yellow-800">
                  You have {stats.draft} draft properties
                </h3>
                <p className="text-sm text-yellow-700 mt-1">
                  Submit your draft properties for approval to make them visible to tenants.
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  const draftProperties = properties.filter(p => p.status === 'draft');
                  draftProperties.forEach(property => {
                    handleSubmitForApproval(property);
                  });
                }}
              >
                Submit All Drafts
              </Button>
            </div>
          </div>
        )}

        {/* Rejected Properties Notice */}
        {properties.some(p => p.status === 'rejected') && (
          <div className="mt-8 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start">
              <XCircle className="h-5 w-5 text-red-400 mt-0.5 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-red-800">
                  You have {stats.rejected} rejected properties
                </h3>
                <p className="text-sm text-red-700 mt-1">
                  Review the rejection reasons and make necessary changes before resubmitting.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyProperties;
