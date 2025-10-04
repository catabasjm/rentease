import React, { useState } from 'react';
import { Search, Filter, X, Download } from 'lucide-react';
import Button from '../ui/Button';

const UserFilters = ({ 
  filters, 
  onFiltersChange, 
  onSearch, 
  onClearFilters,
  onExport,
  showAdvanced = true 
}) => {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const handleFilterChange = (key, value) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch();
  };

  const clearFilters = () => {
    onClearFilters();
    setShowAdvancedFilters(false);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
      <form onSubmit={handleSearch} className="space-y-4">
        {/* Search Bar */}
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
          <Button type="submit" variant="primary">
            Search
          </Button>
        </div>

        {/* Basic Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              value={filters.role || ''}
              onChange={(e) => handleFilterChange('role', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="landlord">Landlord</option>
              <option value="tenant">Tenant</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Verification
            </label>
            <select
              value={filters.isVerified || ''}
              onChange={(e) => handleFilterChange('isVerified', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All</option>
              <option value="true">Verified</option>
              <option value="false">Unverified</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Activity
            </label>
            <select
              value={filters.isActive || ''}
              onChange={(e) => handleFilterChange('isActive', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>

        {/* Advanced Filters Toggle */}
        {showAdvanced && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="flex items-center text-sm text-primary-600 hover:text-primary-700"
            >
              <Filter className="h-4 w-4 mr-1" />
              {showAdvancedFilters ? 'Hide' : 'Show'} Advanced Filters
            </button>
            
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => onExport('csv')}
                className="flex items-center text-sm text-gray-600 hover:text-gray-700"
              >
                <Download className="h-4 w-4 mr-1" />
                Export CSV
              </button>
              
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center text-sm text-gray-600 hover:text-gray-700"
              >
                <X className="h-4 w-4 mr-1" />
                Clear All
              </button>
            </div>
          </div>
        )}

        {/* Advanced Filters */}
        {showAdvanced && showAdvancedFilters && (
          <div className="border-t border-gray-200 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Created From
                </label>
                <input
                  type="date"
                  value={filters.createdFrom || ''}
                  onChange={(e) => handleFilterChange('createdFrom', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Created To
                </label>
                <input
                  type="date"
                  value={filters.createdTo || ''}
                  onChange={(e) => handleFilterChange('createdTo', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Login From
                </label>
                <input
                  type="date"
                  value={filters.lastLoginFrom || ''}
                  onChange={(e) => handleFilterChange('lastLoginFrom', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Login To
                </label>
                <input
                  type="date"
                  value={filters.lastLoginTo || ''}
                  onChange={(e) => handleFilterChange('lastLoginTo', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="recentUsers"
                  checked={filters.recentUsers || false}
                  onChange={(e) => handleFilterChange('recentUsers', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="recentUsers" className="ml-2 text-sm text-gray-700">
                  Recent Users (Last 30 days)
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="inactiveUsers"
                  checked={filters.inactiveUsers || false}
                  onChange={(e) => handleFilterChange('inactiveUsers', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="inactiveUsers" className="ml-2 text-sm text-gray-700">
                  Inactive Users
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="unverifiedUsers"
                  checked={filters.unverifiedUsers || false}
                  onChange={(e) => handleFilterChange('unverifiedUsers', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="unverifiedUsers" className="ml-2 text-sm text-gray-700">
                  Unverified Users
                </label>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export default UserFilters;
