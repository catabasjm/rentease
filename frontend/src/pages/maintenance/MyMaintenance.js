import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import MaintenanceGrid from '../../components/maintenance/MaintenanceGrid';
import MaintenanceFilters from '../../components/maintenance/MaintenanceFilters';
import Button from '../../components/ui/Button';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus, Wrench, TrendingUp, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyMaintenance = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    category: '',
    property: '',
    createdFrom: '',
    createdTo: '',
    scheduledFrom: '',
    scheduledTo: '',
    urgent: false,
    overdue: false,
    hasImages: false
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });

  useEffect(() => {
    fetchRequests();
    fetchStats();
  }, [filters, pagination.current]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.current,
        limit: 12
      });

      // Add filters to params
      Object.keys(filters).forEach(key => {
        if (filters[key] && filters[key] !== '') {
          params.append(key, filters[key]);
        }
      });

      const response = await axios.get(`/api/maintenance?${params}`);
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
      const response = await axios.get('/api/maintenance/stats/overview');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }));
    fetchRequests();
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      status: '',
      priority: '',
      category: '',
      property: '',
      createdFrom: '',
      createdTo: '',
      scheduledFrom: '',
      scheduledTo: '',
      urgent: false,
      overdue: false,
      hasImages: false
    });
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleEdit = (request) => {
    // Navigate to edit page
    window.location.href = `/maintenance/${request._id}/edit`;
  };

  const handleDelete = async (request) => {
    if (window.confirm(`Are you sure you want to delete "${request.title}"? This action cannot be undone.`)) {
      try {
        await axios.delete(`/api/maintenance/${request._id}`);
        toast.success('Maintenance request deleted successfully');
        fetchRequests();
      } catch (error) {
        console.error('Failed to delete maintenance request:', error);
        toast.error('Failed to delete maintenance request');
      }
    }
  };

  const handleView = (request) => {
    // Navigate to detail page
    window.location.href = `/maintenance/${request._id}`;
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, current: page }));
  };

  if (user?.role !== 'landlord' && user?.role !== 'tenant') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only landlords and tenants can access this page.</p>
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
            <h1 className="text-3xl font-bold text-gray-900">Maintenance Requests</h1>
            <p className="text-gray-600 mt-2">
              {user?.role === 'landlord' 
                ? 'Manage maintenance requests for your properties' 
                : 'Track your maintenance requests'
              }
            </p>
          </div>
          
          {user?.role === 'tenant' && (
            <Link to="/maintenance/create">
              <Button variant="primary" className="mt-4 md:mt-0">
                <Plus className="h-5 w-5 mr-2" />
                Submit Request
              </Button>
            </Link>
          )}
        </div>

        {/* Stats Cards */}
        {!statsLoading && stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <Wrench className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.totalRequests}</div>
                  <div className="text-sm text-gray-600">Total</div>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.pendingRequests}</div>
                  <div className="text-sm text-gray-600">Pending</div>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <TrendingUp className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.inProgressRequests}</div>
                  <div className="text-sm text-gray-600">In Progress</div>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.completedRequests}</div>
                  <div className="text-sm text-gray-600">Completed</div>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <AlertTriangle className="h-8 w-8 text-red-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.urgentRequests}</div>
                  <div className="text-sm text-gray-600">Urgent</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <MaintenanceFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onSearch={handleSearch}
          onClearFilters={handleClearFilters}
        />

        {/* Results Summary */}
        {!loading && (
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-gray-600">
              Showing {requests.length} of {pagination.total} maintenance requests
            </p>
            
            {pagination.total > 0 && (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">Page</span>
                <select
                  value={pagination.current}
                  onChange={(e) => handlePageChange(parseInt(e.target.value))}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(page => (
                    <option key={page} value={page}>
                      {page}
                    </option>
                  ))}
                </select>
                <span className="text-sm text-gray-600">of {pagination.pages}</span>
              </div>
            )}
          </div>
        )}

        {/* Requests Grid */}
        <MaintenanceGrid
          requests={requests}
          loading={loading}
          showActions={true}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onView={handleView}
          emptyMessage={user?.role === 'tenant' 
            ? "You haven't submitted any maintenance requests yet. Submit your first request to get started!"
            : "No maintenance requests found for your properties."
          }
        />

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex justify-center mt-8">
            <nav className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(pagination.current - 1)}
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
                    onClick={() => handlePageChange(page)}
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
                onClick={() => handlePageChange(pagination.current + 1)}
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

export default MyMaintenance;
