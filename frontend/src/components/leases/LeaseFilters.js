import React, { useState } from 'react';
import { Search, Filter, X } from 'lucide-react';
import Button from '../ui/Button';

const LeaseFilters = ({ 
  filters, 
  onFiltersChange, 
  onSearch, 
  onClearFilters,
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
                placeholder="Search by title, property, or tenant name..."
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
              Status
            </label>
            <select
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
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
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Lease Type
            </label>
            <select
              value={filters.leaseType || ''}
              onChange={(e) => handleFilterChange('leaseType', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Types</option>
              <option value="fixed_term">Fixed Term</option>
              <option value="month_to_month">Month to Month</option>
              <option value="week_to_week">Week to Week</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Property
            </label>
            <input
              type="text"
              placeholder="Property name or address"
              value={filters.property || ''}
              onChange={(e) => handleFilterChange('property', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tenant
            </label>
            <input
              type="text"
              placeholder="Tenant name"
              value={filters.tenant || ''}
              onChange={(e) => handleFilterChange('tenant', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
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
            
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center text-sm text-gray-600 hover:text-gray-700"
            >
              <X className="h-4 w-4 mr-1" />
              Clear All
            </button>
          </div>
        )}

        {/* Advanced Filters */}
        {showAdvanced && showAdvancedFilters && (
          <div className="border-t border-gray-200 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date From
                </label>
                <input
                  type="date"
                  value={filters.startDateFrom || ''}
                  onChange={(e) => handleFilterChange('startDateFrom', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date To
                </label>
                <input
                  type="date"
                  value={filters.startDateTo || ''}
                  onChange={(e) => handleFilterChange('startDateTo', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Min Rent Amount
                </label>
                <input
                  type="number"
                  placeholder="Min rent"
                  value={filters.minRent || ''}
                  onChange={(e) => handleFilterChange('minRent', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Max Rent Amount
                </label>
                <input
                  type="number"
                  placeholder="Max rent"
                  value={filters.maxRent || ''}
                  onChange={(e) => handleFilterChange('maxRent', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="expiringSoon"
                  checked={filters.expiringSoon || false}
                  onChange={(e) => handleFilterChange('expiringSoon', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="expiringSoon" className="ml-2 text-sm text-gray-700">
                  Expiring Soon (30 days)
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="hasFile"
                  checked={filters.hasFile || false}
                  onChange={(e) => handleFilterChange('hasFile', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="hasFile" className="ml-2 text-sm text-gray-700">
                  Has PDF File
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="signed"
                  checked={filters.signed || false}
                  onChange={(e) => handleFilterChange('signed', e.target.checked)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="signed" className="ml-2 text-sm text-gray-700">
                  Fully Signed
                </label>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export default LeaseFilters;
