import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import MaintenanceGrid from '../../components/maintenance/MaintenanceGrid';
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
  Wrench, 
  BarChart3,
  Users,
  Calendar,
  TrendingUp,
  AlertTriangle,
  Clock
} from 'lucide-react';

const AdminMaintenance = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedRequests, setSelectedRequests] = useState([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });

  useEffect(() => {
    fetchRequests();
    fetchStats();
  }, [searchTerm, statusFilter, priorityFilter, categoryFilter, pagination.current]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.current,
        limit: 12
      });

      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('status', statusFilter);
      if (priorityFilter) params.append('priority', priorityFilter);
      if (categoryFilter) params.append('category', categoryFilter);

      const response = await axios.get(`/api/admin/maintenance?${params}`);
      setRequests(response.data.data.requests);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error('Failed to fetch maintenance requests:', error);
      toast.error('Failed to load maintenance requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const response = await axios.get('/api/admin/maintenance/stats');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleStatusUpdate = async (request, newStatus) => {
    try {
      await axios.put(`/api/admin/maintenance/${request._id}/status`, {
        status: newStatus
      });
      toast.success(`Maintenance request status updated to ${newStatus}`);
      fetchRequests();
    } catch (error) {
      console.error('Failed to update maintenance request status:', error);
      toast.error('Failed to update maintenance request status');
    }
  };

  const handleDelete = async (request) => {
    if (window.confirm(`Are you sure you want to delete "${request.title}"? This action cannot be undone.`)) {
      try {
        await axios.delete(`/api/admin/maintenance/${request._id}`);
        toast.success('Maintenance request deleted successfully');
        fetchRequests();
      } catch (error) {
        console.error('Failed to delete maintenance request:', error);
        toast.error('Failed to delete maintenance request');
      }
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedRequests.length === 0) {
      toast.error('Please select maintenance requests first');
      return;
    }

    const confirmMessage = `Are you sure you want to ${action} ${selectedRequests.length} maintenance requests?`;
    if (!window.confirm(confirmMessage)) return;

    try {
      const requestIds = selectedRequests.map(r => r._id);
      await axios.put('/api/admin/maintenance/bulk', {
        requestIds,
        action
      });
      
      toast.success(`Bulk ${action} completed successfully`);
      setSelectedRequests([]);
      fetchRequests();
    } catch (error) {
      console.error(`Failed to bulk ${action}:`, error);
      toast.error(`Failed to ${action} maintenance requests`);
    }
  };

  const toggleRequestSelection = (request) => {
    setSelectedRequests(prev => 
      prev.find(r => r._id === request._id)
        ? prev.filter(r => r._id !== request._id)
        : [...prev, request]
    );
  };

  const selectAllRequests = () => {
    setSelectedRequests(requests);
  };

  const clearSelection = () => {
    setSelectedRequests([]);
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
          <h1 className="text-3xl font-bold text-gray-900">Maintenance Request Management</h1>
          <p className="text-gray-600 mt-2">Manage all maintenance requests on the platform</p>
        </div>

        {/* Stats Cards */}
        {!statsLoading && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
            <Card className="text-center">
              <div className="text-2xl font-bold text-gray-900">{stats.totalRequests}</div>
              <div className="text-sm text-gray-600">Total</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pendingRequests}</div>
              <div className="text-sm text-gray-600">Pending</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.inProgressRequests}</div>
              <div className="text-sm text-gray-600">In Progress</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.completedRequests}</div>
              <div className="text-sm text-gray-600">Completed</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.urgentRequests}</div>
              <div className="text-sm text-gray-600">Urgent</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-gray-600">₱{stats.totalCost?.toFixed(2) || '0.00'}</div>
              <div className="text-sm text-gray-600">Total Cost</div>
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
                  placeholder="Search maintenance requests..."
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
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            
            <div>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>
            
            <div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">All Categories</option>
                <option value="plumbing">Plumbing</option>
                <option value="electrical">Electrical</option>
                <option value="hvac">HVAC</option>
                <option value="appliance">Appliance</option>
                <option value="structural">Structural</option>
                <option value="pest_control">Pest Control</option>
                <option value="cleaning">Cleaning</option>
                <option value="security">Security</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Bulk Actions */}
        {selectedRequests.length > 0 && (
          <Card className="mb-6 bg-blue-50 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-blue-800">
                  {selectedRequests.length} maintenance requests selected
                </h3>
                <p className="text-sm text-blue-700">
                  Choose an action to apply to all selected maintenance requests
                </p>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('status', { status: 'in_progress' })}
                >
                  <Wrench className="h-4 w-4 mr-1" />
                  Mark In Progress
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('status', { status: 'completed' })}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Mark Completed
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('status', { status: 'cancelled' })}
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

        {/* Requests Grid */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <>
              {/* Selection Controls */}
              {requests.length > 0 && (
                <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedRequests.length === requests.length}
                        onChange={selectedRequests.length === requests.length ? clearSelection : selectAllRequests}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Select All</span>
                    </label>
                    <span className="text-sm text-gray-600">
                      {selectedRequests.length} of {requests.length} selected
                    </span>
                  </div>
                </div>
              )}

              <MaintenanceGrid
                requests={requests}
                loading={loading}
                showActions={true}
                onEdit={(request) => {
                  // Navigate to edit page
                  window.location.href = `/maintenance/${request._id}/edit`;
                }}
                onDelete={handleDelete}
                onView={(request) => {
                  // Navigate to detail page
                  window.location.href = `/maintenance/${request._id}`;
                }}
                emptyMessage="No maintenance requests found matching your criteria."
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

export default AdminMaintenance;
