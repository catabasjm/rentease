import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import PropertyGrid from '../../components/properties/PropertyGrid';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Search, 
  Filter, 
  CheckCircle, 
  XCircle, 
  Eye, 
  Star,
  BarChart3,
  Users,
  Home,
  Clock,
  TrendingUp
} from 'lucide-react';

const AdminProperties = () => {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedProperties, setSelectedProperties] = useState([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });

  useEffect(() => {
    fetchProperties();
    fetchStats();
  }, [searchTerm, statusFilter, typeFilter, pagination.current]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.current,
        limit: 12
      });

      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('status', statusFilter);
      if (typeFilter) params.append('propertyType', typeFilter);

      const response = await axios.get(`/api/admin/properties?${params}`);
      setProperties(response.data.data.properties);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error('Failed to fetch properties:', error);
      toast.error('Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const response = await axios.get('/api/admin/properties/stats');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleApprove = async (property) => {
    try {
      await axios.put(`/api/admin/properties/${property._id}/status`, {
        status: 'approved'
      });
      toast.success('Property approved successfully');
      fetchProperties();
    } catch (error) {
      console.error('Failed to approve property:', error);
      toast.error('Failed to approve property');
    }
  };

  const handleReject = async (property) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (reason) {
      try {
        await axios.put(`/api/admin/properties/${property._id}/status`, {
          status: 'rejected',
          rejectionReason: reason
        });
        toast.success('Property rejected successfully');
        fetchProperties();
      } catch (error) {
        console.error('Failed to reject property:', error);
        toast.error('Failed to reject property');
      }
    }
  };

  const handleUnlist = async (property) => {
    if (window.confirm(`Are you sure you want to unlist "${property.title}"?`)) {
      try {
        await axios.put(`/api/admin/properties/${property._id}/status`, {
          status: 'unlisted'
        });
        toast.success('Property unlisted successfully');
        fetchProperties();
      } catch (error) {
        console.error('Failed to unlist property:', error);
        toast.error('Failed to unlist property');
      }
    }
  };

  const handleFeature = async (property) => {
    try {
      await axios.put(`/api/admin/properties/${property._id}/feature`, {
        featured: !property.featured
      });
      toast.success(`Property ${property.featured ? 'unfeatured' : 'featured'} successfully`);
      fetchProperties();
    } catch (error) {
      console.error('Failed to feature property:', error);
      toast.error('Failed to update featured status');
    }
  };

  const handleDelete = async (property) => {
    if (window.confirm(`Are you sure you want to delete "${property.title}"? This action cannot be undone.`)) {
      try {
        await axios.delete(`/api/admin/properties/${property._id}`);
        toast.success('Property deleted successfully');
        fetchProperties();
      } catch (error) {
        console.error('Failed to delete property:', error);
        toast.error('Failed to delete property');
      }
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedProperties.length === 0) {
      toast.error('Please select properties first');
      return;
    }

    const confirmMessage = `Are you sure you want to ${action} ${selectedProperties.length} properties?`;
    if (!window.confirm(confirmMessage)) return;

    try {
      const propertyIds = selectedProperties.map(p => p._id);
      await axios.put('/api/admin/properties/bulk', {
        propertyIds,
        action
      });
      
      toast.success(`Bulk ${action} completed successfully`);
      setSelectedProperties([]);
      fetchProperties();
    } catch (error) {
      console.error(`Failed to bulk ${action}:`, error);
      toast.error(`Failed to ${action} properties`);
    }
  };

  const togglePropertySelection = (property) => {
    setSelectedProperties(prev => 
      prev.find(p => p._id === property._id)
        ? prev.filter(p => p._id !== property._id)
        : [...prev, property]
    );
  };

  const selectAllProperties = () => {
    setSelectedProperties(properties);
  };

  const clearSelection = () => {
    setSelectedProperties([]);
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only administrators can access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Property Management</h1>
          <p className="text-gray-600 mt-2">Manage all property listings on the platform</p>
        </div>

        {/* Stats Cards */}
        {!statsLoading && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
            <Card className="text-center">
              <div className="text-2xl font-bold text-gray-900">{stats.publishedProperties}</div>
              <div className="text-sm text-gray-600">Published</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.approvedProperties}</div>
              <div className="text-sm text-gray-600">Approved</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pendingProperties}</div>
              <div className="text-sm text-gray-600">Pending</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.rejectedProperties}</div>
              <div className="text-sm text-gray-600">Rejected</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-gray-600">{stats.draftProperties}</div>
              <div className="text-sm text-gray-600">Draft</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.recentProperties}</div>
              <div className="text-sm text-gray-600">New (30d)</div>
            </Card>
          </div>
        )}

        {/* Filters and Search */}
        <Card className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search properties..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">All Status</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="unlisted">Unlisted</option>
              </select>
            </div>
            
            <div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">All Types</option>
                <option value="apartment">Apartment</option>
                <option value="house">House</option>
                <option value="condo">Condo</option>
                <option value="townhouse">Townhouse</option>
                <option value="studio">Studio</option>
                <option value="duplex">Duplex</option>
                <option value="other">Other</option>
              </select>
            </div>
            
            <div className="flex space-x-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('');
                  setTypeFilter('');
                }}
              >
                <Filter className="h-4 w-4 mr-1" />
                Clear
              </Button>
            </div>
          </div>
        </Card>

        {/* Bulk Actions */}
        {selectedProperties.length > 0 && (
          <Card className="mb-6 bg-blue-50 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-blue-800">
                  {selectedProperties.length} properties selected
                </h3>
                <p className="text-sm text-blue-700">
                  Choose an action to apply to all selected properties
                </p>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('approve')}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Approve All
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('reject')}
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Reject All
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('unlist')}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  Unlist All
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleBulkAction('delete')}
                >
                  Delete All
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={clearSelection}
                >
                  Clear
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Properties Grid */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <>
              {/* Selection Controls */}
              {properties.length > 0 && (
                <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedProperties.length === properties.length}
                        onChange={selectedProperties.length === properties.length ? clearSelection : selectAllProperties}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Select All</span>
                    </label>
                    <span className="text-sm text-gray-600">
                      {selectedProperties.length} of {properties.length} selected
                    </span>
                  </div>
                </div>
              )}

              <PropertyGrid
                properties={properties}
                loading={loading}
                showActions={true}
                isAdmin={true}
                onEdit={(property) => {
                  // Navigate to edit page
                  window.location.href = `/properties/${property._id}/edit`;
                }}
                onDelete={handleDelete}
                onUnlist={handleUnlist}
                onApprove={handleApprove}
                onReject={handleReject}
                emptyMessage="No properties found matching your criteria."
              />
            </>
          )}
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex justify-center mt-8">
            <nav className="flex items-center space-x-2">
              <button
                onClick={() => setPagination(prev => ({ ...prev, current: prev.current - 1 }))}
                disabled={pagination.current === 1}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              
              {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                const page = i + 1;
                return (
                  <button
                    key={page}
                    onClick={() => setPagination(prev => ({ ...prev, current: page }))}
                    className={`px-3 py-2 text-sm font-medium rounded-md ${
                      page === pagination.current
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              
              <button
                onClick={() => setPagination(prev => ({ ...prev, current: prev.current + 1 }))}
                disabled={pagination.current === pagination.pages}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProperties;
