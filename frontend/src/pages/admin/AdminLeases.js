import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LeaseGrid from '../../components/leases/LeaseGrid';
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
  FileText, 
  BarChart3,
  Users,
  Calendar,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';

const AdminLeases = () => {
  const { user } = useAuth();
  const [leases, setLeases] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedLeases, setSelectedLeases] = useState([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });

  useEffect(() => {
    fetchLeases();
    fetchStats();
  }, [searchTerm, statusFilter, typeFilter, pagination.current]);

  const fetchLeases = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.current,
        limit: 12
      });

      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('status', statusFilter);
      if (typeFilter) params.append('leaseType', typeFilter);

      const response = await axios.get(`/api/admin/leases?${params}`);
      setLeases(response.data.data.leases);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error('Failed to fetch leases:', error);
      toast.error('Failed to load lease agreements');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const response = await axios.get('/api/admin/leases/stats');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleStatusUpdate = async (lease, newStatus) => {
    try {
      await axios.put(`/api/admin/leases/${lease._id}/status`, {
        status: newStatus
      });
      toast.success(`Lease status updated to ${newStatus}`);
      fetchLeases();
    } catch (error) {
      console.error('Failed to update lease status:', error);
      toast.error('Failed to update lease status');
    }
  };

  const handleDelete = async (lease) => {
    if (window.confirm(`Are you sure you want to delete "${lease.title}"? This action cannot be undone.`)) {
      try {
        await axios.delete(`/api/admin/leases/${lease._id}`);
        toast.success('Lease agreement deleted successfully');
        fetchLeases();
      } catch (error) {
        console.error('Failed to delete lease:', error);
        toast.error('Failed to delete lease agreement');
      }
    }
  };

  const handleDownload = async (lease) => {
    try {
      const response = await axios.get(`/api/leases/${lease._id}/download`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', lease.leaseFile.originalName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download lease:', error);
      toast.error('Failed to download lease file');
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedLeases.length === 0) {
      toast.error('Please select lease agreements first');
      return;
    }

    const confirmMessage = `Are you sure you want to ${action} ${selectedLeases.length} lease agreements?`;
    if (!window.confirm(confirmMessage)) return;

    try {
      const leaseIds = selectedLeases.map(l => l._id);
      await axios.put('/api/admin/leases/bulk', {
        leaseIds,
        action
      });
      
      toast.success(`Bulk ${action} completed successfully`);
      setSelectedLeases([]);
      fetchLeases();
    } catch (error) {
      console.error(`Failed to bulk ${action}:`, error);
      toast.error(`Failed to ${action} lease agreements`);
    }
  };

  const toggleLeaseSelection = (lease) => {
    setSelectedLeases(prev => 
      prev.find(l => l._id === lease._id)
        ? prev.filter(l => l._id !== lease._id)
        : [...prev, lease]
    );
  };

  const selectAllLeases = () => {
    setSelectedLeases(leases);
  };

  const clearSelection = () => {
    setSelectedLeases([]);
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
          <h1 className="text-3xl font-bold text-gray-900">Lease Agreement Management</h1>
          <p className="text-gray-600 mt-2">Manage all lease agreements on the platform</p>
        </div>

        {/* Stats Cards */}
        {!statsLoading && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
            <Card className="text-center">
              <div className="text-2xl font-bold text-gray-900">{stats.totalLeases}</div>
              <div className="text-sm text-gray-600">Total</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.activeLeases}</div>
              <div className="text-sm text-gray-600">Active</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.expiringLeases}</div>
              <div className="text-sm text-gray-600">Expiring</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.pendingLeases}</div>
              <div className="text-sm text-gray-600">Pending</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-gray-600">{stats.draftLeases}</div>
              <div className="text-sm text-gray-600">Draft</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.terminatedLeases}</div>
              <div className="text-sm text-gray-600">Terminated</div>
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
                  placeholder="Search lease agreements..."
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
                <option value="draft">Draft</option>
                <option value="pending_tenant_approval">Pending Tenant</option>
                <option value="pending_landlord_approval">Pending Landlord</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="terminated">Terminated</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            
            <div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">All Types</option>
                <option value="fixed_term">Fixed Term</option>
                <option value="month_to_month">Month to Month</option>
                <option value="week_to_week">Week to Week</option>
                <option value="custom">Custom</option>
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
        {selectedLeases.length > 0 && (
          <Card className="mb-6 bg-blue-50 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-blue-800">
                  {selectedLeases.length} lease agreements selected
                </h3>
                <p className="text-sm text-blue-700">
                  Choose an action to apply to all selected lease agreements
                </p>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('activate')}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Activate All
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('terminate')}
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Terminate All
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('cancel')}
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Cancel All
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

        {/* Leases Grid */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <>
              {/* Selection Controls */}
              {leases.length > 0 && (
                <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedLeases.length === leases.length}
                        onChange={selectedLeases.length === leases.length ? clearSelection : selectAllLeases}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Select All</span>
                    </label>
                    <span className="text-sm text-gray-600">
                      {selectedLeases.length} of {leases.length} selected
                    </span>
                  </div>
                </div>
              )}

              <LeaseGrid
                leases={leases}
                loading={loading}
                showActions={true}
                onEdit={(lease) => {
                  // Navigate to edit page
                  window.location.href = `/leases/${lease._id}/edit`;
                }}
                onDelete={handleDelete}
                onDownload={handleDownload}
                emptyMessage="No lease agreements found matching your criteria."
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

export default AdminLeases;
