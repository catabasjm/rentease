import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import PropertyGrid from '../../components/properties/PropertyGrid';
import PropertyFilters from '../../components/properties/PropertyFilters';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

const PropertyListings = () => {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    propertyType: '',
    city: '',
    state: '',
    minRent: '',
    maxRent: '',
    bedrooms: '',
    bathrooms: '',
    petFriendly: false,
    furnished: false,
    sort: ''
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });

  useEffect(() => {
    fetchProperties();
  }, [filters, pagination.current]);

  const fetchProperties = async () => {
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

      const response = await axios.get(`/api/properties?${params}`);
      setProperties(response.data.data.properties);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error('Failed to fetch properties:', error);
      toast.error('Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }));
    fetchProperties();
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      propertyType: '',
      listingType: '',
      city: '',
      state: '',
      minPrice: '',
      maxPrice: '',
      bedrooms: '',
      bathrooms: '',
      petFriendly: false,
      furnished: false,
      sort: ''
    });
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleFavorite = async (propertyId) => {
    try {
      await axios.post(`/api/properties/${propertyId}/favorite`);
      
      // Update the property in the list
      setProperties(prev => prev.map(property => {
        if (property._id === propertyId) {
          const isFavorited = property.favorites?.includes(user.id);
          return {
            ...property,
            favorites: isFavorited 
              ? property.favorites.filter(id => id !== user.id)
              : [...(property.favorites || []), user.id]
          };
        }
        return property;
      }));
      
      toast.success('Favorite status updated');
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      toast.error('Failed to update favorite status');
    }
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, current: page }));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Properties for Rent</h1>
            <p className="text-gray-600 mt-2">
              Find your perfect rental home from our curated selection
            </p>
          </div>
          
          {user?.role === 'landlord' && (
            <Link to="/properties/create">
              <button className="mt-4 md:mt-0 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors flex items-center">
                <Plus className="h-5 w-5 mr-2" />
                List Property for Rent
              </button>
            </Link>
          )}
        </div>

        {/* Filters */}
        <PropertyFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onSearch={handleSearch}
          onClearFilters={handleClearFilters}
        />

        {/* Results Summary */}
        {!loading && (
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-gray-600">
              Showing {properties.length} of {pagination.total} properties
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

        {/* Properties Grid */}
        <PropertyGrid
          properties={properties}
          loading={loading}
          showActions={false}
          isAdmin={false}
          onFavorite={user ? handleFavorite : null}
          onEdit={undefined}
          onDelete={undefined}
          onUnlist={undefined}
          onApprove={undefined}
          onReject={undefined}
          emptyMessage="No properties match your search criteria. Try adjusting your filters."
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

export default PropertyListings;
