import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  Filter, 
  Users, 
  Building, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  TrendingUp,
  BarChart3,
  Home,
  UserCheck,
  Trophy
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import ProspectTenantCard from '../../components/screening/ProspectTenantCard';
import eventBus from '../../utils/eventBus';

const ScreeningDashboard = () => {
  const { user } = useAuth();
  const [prospectTenants, setProspectTenants] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    prospect: 0,
    screened: 0,
    approved: 0,
    rejected: 0
  });

  useEffect(() => {
    if (user?.role === 'landlord') {
      // Clean up orphaned prospect tenants first, then fetch data
      cleanupOrphanedProspectTenants().then(() => {
        fetchProspectTenants();
        fetchProperties();
      });
    }
  }, [user, propertyFilter]);

  // Listen for inquiry deletion and screening submission events to refresh screening data
  useEffect(() => {
    const handleInquiryDeleted = (data) => {
      // Refresh prospect tenants when an inquiry is deleted
      if (user?.role === 'landlord') {
        cleanupOrphanedProspectTenants().then(() => {
          fetchProspectTenants();
        });
      }
    };

    const handleScreeningSubmitted = (data) => {
      // Refresh prospect tenants when screening data is submitted
      if (user?.role === 'landlord') {
        fetchProspectTenants();
      }
    };

    const handleScreeningUpdated = (data) => {
      // Refresh prospect tenants when screening data is updated
      if (user?.role === 'landlord') {
        fetchProspectTenants();
      }
    };

    eventBus.on('inquiryDeleted', handleInquiryDeleted);
    eventBus.on('screeningSubmitted', handleScreeningSubmitted);
    eventBus.on('screeningUpdated', handleScreeningUpdated);

    // Cleanup event listeners on unmount
    return () => {
      eventBus.off('inquiryDeleted', handleInquiryDeleted);
      eventBus.off('screeningSubmitted', handleScreeningSubmitted);
      eventBus.off('screeningUpdated', handleScreeningUpdated);
    };
  }, [user]);

  const cleanupOrphanedProspectTenants = async () => {
    try {
      await axios.post('/api/prospect-tenants/cleanup');
    } catch (error) {
      console.error('Error cleaning up orphaned prospect tenants:', error);
      // Don't show error to user, just log it
    }
  };

  const fetchProspectTenants = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (propertyFilter) params.append('property', propertyFilter);
      
      const response = await axios.get(`/api/prospect-tenants?${params}`);
      setProspectTenants(response.data.data.prospectTenants || []);
      calculateStats(response.data.data.prospectTenants || []);
    } catch (error) {
      console.error('Error fetching prospect tenants:', error);
      toast.error('Failed to load prospect tenants');
    } finally {
      setLoading(false);
    }
  };

  const fetchProperties = async () => {
    try {
      const response = await axios.get('/api/properties/my');
      setProperties(response.data.data.properties || []);
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  };

  const calculateStats = (prospectData) => {
    const newStats = {
      total: prospectData.length,
      prospect: prospectData.filter(p => p.status === 'prospect').length,
      screened: prospectData.filter(p => p.status === 'screened').length,
      approved: prospectData.filter(p => p.status === 'approved').length,
      rejected: prospectData.filter(p => p.status === 'rejected').length
    };
    setStats(newStats);
  };

  const handleUpdateScreening = async (prospectId, screeningResults) => {
    try {
      await axios.put(`/api/prospect-tenants/${prospectId}/screening`, screeningResults);
      toast.success('Screening results updated successfully');
      fetchProspectTenants();
    } catch (error) {
      console.error('Error updating screening:', error);
      toast.error('Failed to update screening results');
    }
  };

  const handleProcessProspects = async (propertyId) => {
    if (window.confirm('This will automatically approve the highest-scored prospect and reject others. Continue?')) {
      try {
        await axios.post(`/api/prospect-tenants/process/${propertyId}`);
        toast.success('Prospects processed successfully');
        fetchProspectTenants();
      } catch (error) {
        console.error('Error processing prospects:', error);
        toast.error('Failed to process prospects');
      }
    }
  };

  const filteredProspects = prospectTenants.filter(prospect => {
    const matchesSearch = prospect.tenant?.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         prospect.tenant?.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         prospect.tenant?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         prospect.property?.title?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || prospect.status === statusFilter;
    const matchesProperty = !propertyFilter || prospect.property?._id === propertyFilter;
    
    return matchesSearch && matchesStatus && matchesProperty;
  });

  const StatCard = ({ title, value, icon: Icon, color, trend }) => (
    <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center text-sm">
          <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
          <span className="text-green-600">{trend}</span>
        </div>
      )}
    </div>
  );

  if (user?.role !== 'landlord') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only landlords can access tenant screening.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tenant Screening</h1>
          <p className="text-gray-600">Screen and manage prospect tenants for your properties</p>
        </div>
        <Link
          to="/inquiries"
          className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-200"
        >
          <Plus className="h-4 w-4" />
          <span>Manage Inquiries</span>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard
          title="Total Prospects"
          value={stats.total}
          icon={Users}
          color="bg-blue-500"
        />
        <StatCard
          title="Need Screening"
          value={stats.prospect}
          icon={Clock}
          color="bg-yellow-500"
        />
        <StatCard
          title="Screened"
          value={stats.screened}
          icon={UserCheck}
          color="bg-purple-500"
        />
        <StatCard
          title="Approved"
          value={stats.approved}
          icon={CheckCircle}
          color="bg-green-600"
        />
        <StatCard
          title="Rejected"
          value={stats.rejected}
          icon={AlertCircle}
          color="bg-red-500"
        />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search tenants or properties..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">All Status</option>
                <option value="prospect">Need Screening</option>
                <option value="screened">Screened</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <Home className="h-4 w-4 text-gray-400" />
              <select
                value={propertyFilter}
                onChange={(e) => setPropertyFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">All Properties</option>
                {properties.map(property => (
                  <option key={property._id} value={property._id}>
                    {property.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <span>{filteredProspects.length} of {prospectTenants.length} prospects</span>
          </div>
        </div>
      </div>

      {/* Prospects Grid */}
      {filteredProspects.length === 0 ? (
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-12 text-center">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No prospect tenants found</h3>
          <p className="text-gray-600 mb-6">
            {searchTerm || statusFilter !== 'all' || propertyFilter
              ? 'Try adjusting your search or filter criteria'
              : 'Accept some inquiries as prospects to start screening tenants'
            }
          </p>
          {!searchTerm && statusFilter === 'all' && !propertyFilter && (
            <Link
              to="/inquiries"
              className="inline-flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-200"
            >
              <Plus className="h-4 w-4" />
              <span>Manage Inquiries</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredProspects.map((prospect) => (
            <ProspectTenantCard
              key={prospect._id}
              prospect={prospect}
              onUpdateScreening={handleUpdateScreening}
              onProcessProspects={handleProcessProspects}
            />
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/inquiries"
            className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            <div className="p-2 bg-primary-100 rounded-lg">
              <Plus className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Manage Inquiries</p>
              <p className="text-sm text-gray-600">Accept inquiries as prospects</p>
            </div>
          </Link>
          
          <Link
            to="/screening/behavior-analysis"
            className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            <div className="p-2 bg-green-100 rounded-lg">
              <BarChart3 className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Behavior Analysis</p>
              <p className="text-sm text-gray-600">Monitor tenant behavior patterns</p>
            </div>
          </Link>
          
          <Link
            to="/properties/my"
            className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            <div className="p-2 bg-blue-100 rounded-lg">
              <Home className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">My Properties</p>
              <p className="text-sm text-gray-600">View and manage properties</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ScreeningDashboard;

