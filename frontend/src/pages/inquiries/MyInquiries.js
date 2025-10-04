import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import InquiryGrid from '../../components/inquiries/InquiryGrid';
import InquiryFilters from '../../components/inquiries/InquiryFilters';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import axios from 'axios';
import toast from 'react-hot-toast';
import eventBus from '../../utils/eventBus';
import { 
  Plus
} from 'lucide-react';

const MyInquiries = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [inquiries, setInquiries] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    inquiryType: '',
    priority: '',
    property: '',
    urgent: false,
    overdue: false,
    hasAttachments: false,
    createdFrom: '',
    createdTo: '',
    lastResponseFrom: '',
    lastResponseTo: ''
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0
  });

  useEffect(() => {
    fetchInquiries();
    fetchStats();
  }, [filters, pagination.current]);

  const fetchInquiries = async () => {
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

      const response = await axios.get(`/api/inquiries?${params}`);
      setInquiries(response.data.data.inquiries);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error('Failed to fetch inquiries:', error);
      toast.error('Failed to load inquiries');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const response = await axios.get('/api/inquiries/stats/overview');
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
    fetchInquiries();
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      status: '',
      inquiryType: '',
      priority: '',
      property: '',
      urgent: false,
      overdue: false,
      hasAttachments: false,
      createdFrom: '',
      createdTo: '',
      lastResponseFrom: '',
      lastResponseTo: ''
    });
    setPagination(prev => ({ ...prev, current: 1 }));
  };


  const handleDelete = async (inquiry) => {
    if (window.confirm(`Are you sure you want to delete this inquiry? This action cannot be undone.`)) {
      try {
        await axios.delete(`/api/inquiries/${inquiry._id}`);
        toast.success('Inquiry deleted successfully');
        
        // Emit event to notify other components (like screening dashboard)
        eventBus.emit('inquiryDeleted', { inquiryId: inquiry._id, propertyId: inquiry.property?._id });
        
        fetchInquiries();
      } catch (error) {
        console.error('Failed to delete inquiry:', error);
        toast.error('Failed to delete inquiry');
      }
    }
  };

  const handleView = (inquiry) => {
    // Navigate to detail page
    window.location.href = `/inquiries/${inquiry._id}`;
  };

  const handleAccept = async (inquiry) => {
    if (window.confirm(`Are you sure you want to accept ${inquiry.tenant?.firstName} ${inquiry.tenant?.lastName} as a prospect tenant?`)) {
      try {
        const response = await axios.post(`/api/prospect-tenants/accept/${inquiry._id}`);
        toast.success('Tenant accepted as prospect successfully');
        fetchInquiries();
      } catch (error) {
        console.error('Failed to accept prospect tenant:', error);
        const message = error.response?.data?.message || 'Failed to accept prospect tenant';
        toast.error(message);
      }
    }
  };

  const handleReject = async (inquiry) => {
    if (window.confirm(`Are you sure you want to reject this inquiry from ${inquiry.tenant?.firstName} ${inquiry.tenant?.lastName}? This action cannot be undone and the inquiry will be removed from your list.`)) {
      try {
        const response = await axios.post(`/api/prospect-tenants/reject/${inquiry._id}`, {
          reason: 'Rejected by landlord'
        });
        toast.success('Inquiry rejected successfully. It has been removed from your inquiry list.');
        fetchInquiries();
      } catch (error) {
        console.error('Failed to reject inquiry:', error);
        const message = error.response?.data?.message || 'Failed to reject inquiry';
        toast.error(message);
      }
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
            <h1 className="text-3xl font-bold text-gray-900">My Inquiries</h1>
            <p className="text-gray-600 mt-2">
              {user?.role === 'tenant' 
                ? 'Manage your property inquiries and requests' 
                : 'Manage inquiries from tenants about your properties'
              }
            </p>
          </div>
          
          {user?.role === 'tenant' && (
            <Button 
              variant="primary" 
              className="mt-4 md:mt-0"
              onClick={() => navigate('/inquiries/create')}
            >
              <Plus className="h-5 w-5 mr-2" />
              Submit New Inquiry
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        {!statsLoading && stats && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
            <Card className="text-center">
              <div className="text-2xl font-bold text-gray-900">{stats.totalInquiries}</div>
              <div className="text-sm text-gray-600">Total</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pendingInquiries}</div>
              <div className="text-sm text-gray-600">Pending</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.inProgressInquiries}</div>
              <div className="text-sm text-gray-600">In Progress</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.respondedInquiries}</div>
              <div className="text-sm text-gray-600">Responded</div>
            </Card>
            <Card className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.urgentInquiries}</div>
              <div className="text-sm text-gray-600">Urgent</div>
            </Card>
          </div>
        )}

        {/* Filters */}
        <InquiryFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onSearch={handleSearch}
          onClearFilters={handleClearFilters}
        />

        {/* Results Summary */}
        {!loading && (
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-gray-600">
              Showing {inquiries.length} of {pagination.total} inquiries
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

        {/* Inquiries Grid */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <InquiryGrid
              inquiries={inquiries}
              loading={loading}
              showActions={true}
              onDelete={handleDelete}
              onView={handleView}
              onAccept={handleAccept}
              onReject={handleReject}
              emptyMessage={
                user?.role === 'tenant' 
                  ? "You haven't submitted any inquiries yet. Start by submitting an inquiry about a property you're interested in."
                  : "No inquiries have been submitted for your properties yet."
              }
            />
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

export default MyInquiries;
