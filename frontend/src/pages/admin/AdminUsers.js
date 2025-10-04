import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import UserGrid from '../../components/users/UserGrid';
import UserFilters from '../../components/users/UserFilters';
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
  Users, 
  BarChart3,
  UserPlus,
  Shield,
  User,
  TrendingUp,
  AlertTriangle,
  Download
} from 'lucide-react';

const AdminUsers = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    status: '',
    isVerified: '',
    isActive: '',
    createdFrom: '',
    createdTo: '',
    lastLoginFrom: '',
    lastLoginTo: '',
    recentUsers: false,
    inactiveUsers: false,
    unverifiedUsers: false
  });
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, [filters, pagination.current]);

  const fetchUsers = async () => {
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

      const response = await axios.get(`/api/admin/users?${params}`);
      setUsers(response.data.data.users);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const response = await axios.get('/api/admin/stats');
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
    fetchUsers();
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      role: '',
      status: '',
      isVerified: '',
      isActive: '',
      createdFrom: '',
      createdTo: '',
      lastLoginFrom: '',
      lastLoginTo: '',
      recentUsers: false,
      inactiveUsers: false,
      unverifiedUsers: false
    });
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleEdit = (user) => {
    // Navigate to edit page
    window.location.href = `/admin/users/${user._id}/edit`;
  };

  const handleDelete = async (user) => {
    if (window.confirm(`Are you sure you want to delete "${user.firstName} ${user.lastName}"? This action cannot be undone.`)) {
      try {
        await axios.delete(`/api/admin/users/${user._id}`);
        toast.success('User deleted successfully');
        fetchUsers();
      } catch (error) {
        console.error('Failed to delete user:', error);
        toast.error('Failed to delete user');
      }
    }
  };

  const handleView = (user) => {
    // Navigate to detail page
    window.location.href = `/admin/users/${user._id}`;
  };

  const handleBulkAction = async (action) => {
    if (selectedUsers.length === 0) {
      toast.error('Please select users first');
      return;
    }

    const confirmMessage = `Are you sure you want to ${action} ${selectedUsers.length} users?`;
    if (!window.confirm(confirmMessage)) return;

    try {
      const userIds = selectedUsers.map(u => u._id);
      await axios.put('/api/admin/users/bulk', {
        userIds,
        action
      });
      
      toast.success(`Bulk ${action} completed successfully`);
      setSelectedUsers([]);
      fetchUsers();
    } catch (error) {
      console.error(`Failed to bulk ${action}:`, error);
      toast.error(`Failed to ${action} users`);
    }
  };

  const handleExport = async (format) => {
    try {
      const params = new URLSearchParams({ format });
      Object.keys(filters).forEach(key => {
        if (filters[key] && filters[key] !== '') {
          params.append(key, filters[key]);
        }
      });

      const response = await axios.get(`/api/admin/users/export?${params}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `users.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Export completed successfully');
    } catch (error) {
      console.error('Failed to export users:', error);
      toast.error('Failed to export users');
    }
  };

  const toggleUserSelection = (user) => {
    setSelectedUsers(prev => 
      prev.find(u => u._id === user._id)
        ? prev.filter(u => u._id !== user._id)
        : [...prev, user]
    );
  };

  const selectAllUsers = () => {
    setSelectedUsers(users);
  };

  const clearSelection = () => {
    setSelectedUsers([]);
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, current: page }));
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
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600 mt-2">Manage all users on the platform</p>
          </div>
          
          <Button variant="primary" className="mt-4 md:mt-0">
            <UserPlus className="h-5 w-5 mr-2" />
            Create Admin
          </Button>
        </div>

        {/* Stats Cards */}
        {!statsLoading && stats && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            <Card className="text-center">
              <div className="text-2xl font-bold text-gray-900">{stats.totalUsers}</div>
              <div className="text-sm text-gray-600">Total Users</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.totalLandlords}</div>
              <div className="text-sm text-gray-600">Landlords</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.totalTenants}</div>
              <div className="text-sm text-gray-600">Tenants</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.verifiedUsers}</div>
              <div className="text-sm text-gray-600">Verified</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.activeUsers}</div>
              <div className="text-sm text-gray-600">Active</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.recentUsers}</div>
              <div className="text-sm text-gray-600">Recent (30d)</div>
            </Card>
          </div>
        )}

        {/* Filters */}
        <UserFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onSearch={handleSearch}
          onClearFilters={handleClearFilters}
          onExport={handleExport}
        />

        {/* Bulk Actions */}
        {selectedUsers.length > 0 && (
          <Card className="mb-6 bg-blue-50 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-blue-800">
                  {selectedUsers.length} users selected
                </h3>
                <p className="text-sm text-blue-700">
                  Choose an action to apply to all selected users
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
                  onClick={() => handleBulkAction('deactivate')}
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Deactivate All
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('verify')}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Verify All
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

        {/* Results Summary */}
        {!loading && (
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-gray-600">
              Showing {users.length} of {pagination.total} users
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

        {/* Users Grid */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <>
              {/* Selection Controls */}
              {users.length > 0 && (
                <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedUsers.length === users.length}
                        onChange={selectedUsers.length === users.length ? clearSelection : selectAllUsers}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Select All</span>
                    </label>
                    <span className="text-sm text-gray-600">
                      {selectedUsers.length} of {users.length} selected
                    </span>
                  </div>
                </div>
              )}

              <UserGrid
                users={users}
                loading={loading}
                showActions={true}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onView={handleView}
                emptyMessage="No users found matching your criteria."
              />
            </>
          )}
        </div>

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

export default AdminUsers;