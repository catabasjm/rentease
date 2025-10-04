import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LeaseGrid from '../../components/leases/LeaseGrid';
import LeaseFilters from '../../components/leases/LeaseFilters';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Button from '../../components/ui/Button';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus, FileText, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyLeases = () => {
  const { user } = useAuth();
  const [leases, setLeases] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    leaseType: '',
    property: '',
    tenant: '',
    startDateFrom: '',
    startDateTo: '',
    minRent: '',
    maxRent: '',
    expiringSoon: false,
    hasFile: false,
    signed: false
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });

  useEffect(() => {
    fetchLeases();
    fetchStats();
  }, [filters, pagination.current]);

  const fetchLeases = async () => {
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

      const response = await axios.get(`/api/leases?${params}`);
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
      const response = await axios.get('/api/leases/stats/overview');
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
    fetchLeases();
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      status: '',
      leaseType: '',
      property: '',
      tenant: '',
      startDateFrom: '',
      startDateTo: '',
      minRent: '',
      maxRent: '',
      expiringSoon: false,
      hasFile: false,
      signed: false
    });
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleEdit = (lease) => {
    // Navigate to edit page
    window.location.href = `/leases/${lease._id}/edit`;
  };

  const handleDelete = async (lease) => {
    if (window.confirm(`Are you sure you want to delete "${lease.title}"? This action cannot be undone.`)) {
      try {
        await axios.delete(`/api/leases/${lease._id}`);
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
            <h1 className="text-3xl font-bold text-gray-900">My Lease Agreements</h1>
            <p className="text-gray-600 mt-2">
              {user?.role === 'landlord' 
                ? 'Manage your property lease agreements' 
                : 'View your lease agreements'
              }
            </p>
          </div>
          
          {user?.role === 'landlord' && (
            <Link to="/leases/create">
              <Button variant="primary" className="mt-4 md:mt-0">
                <Plus className="h-5 w-5 mr-2" />
                Create Lease Agreement
              </Button>
            </Link>
          )}
        </div>

        {/* Stats Cards */}
        {!statsLoading && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.totalLeases}</div>
                  <div className="text-sm text-gray-600">Total Leases</div>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.activeLeases}</div>
                  <div className="text-sm text-gray-600">Active Leases</div>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <AlertTriangle className="h-8 w-8 text-yellow-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.expiringLeases}</div>
                  <div className="text-sm text-gray-600">Expiring Soon</div>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <TrendingUp className="h-8 w-8 text-purple-600 mr-3" />
                <div>
                  <div className="text-2xl font-bold text-gray-900">{stats.pendingLeases}</div>
                  <div className="text-sm text-gray-600">Pending</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <LeaseFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onSearch={handleSearch}
          onClearFilters={handleClearFilters}
        />

        {/* Results Summary */}
        {!loading && (
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-gray-600">
              Showing {leases.length} of {pagination.total} lease agreements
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

        {/* Leases Grid */}
        <LeaseGrid
          leases={leases}
          loading={loading}
          showActions={user?.role === 'landlord'}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onDownload={handleDownload}
          emptyMessage={user?.role === 'landlord' 
            ? "You haven't created any lease agreements yet. Create your first lease to get started!"
            : "You don't have any lease agreements yet."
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

export default MyLeases;
