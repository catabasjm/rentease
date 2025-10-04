import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  FileText, 
  Calendar, 
  MapPin, 
  User, 
  Download,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  ChevronLeft,
  Phone,
  Mail,
  Home,
  Shield,
  Car,
  Wifi
} from 'lucide-react';

const LeaseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lease, setLease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [signature, setSignature] = useState('');

  useEffect(() => {
    fetchLease();
  }, [id]);

  const fetchLease = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/leases/${id}`);
      setLease(response.data.data.lease);
    } catch (error) {
      console.error('Failed to fetch lease:', error);
      toast.error('Failed to load lease details');
      navigate('/leases');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const response = await axios.get(`/api/leases/${id}/download`, {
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

  const handleSign = async () => {
    if (!signature.trim()) {
      toast.error('Please provide your signature');
      return;
    }

    try {
      setSigning(true);
      await axios.post(`/api/leases/${id}/sign`, { signature });
      toast.success('Lease signed successfully');
      fetchLease();
      setSignature('');
    } catch (error) {
      console.error('Failed to sign lease:', error);
      toast.error('Failed to sign lease');
    } finally {
      setSigning(false);
    }
  };

  const handleEdit = () => {
    navigate(`/leases/${id}/edit`);
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this lease agreement? This action cannot be undone.')) {
      try {
        await axios.delete(`/api/leases/${id}`);
        toast.success('Lease agreement deleted successfully');
        navigate('/leases');
      } catch (error) {
        console.error('Failed to delete lease:', error);
        toast.error('Failed to delete lease agreement');
      }
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount, currency = 'PHP') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP'  // Always use PHP currency for consistency
    }).format(amount);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', text: 'Draft' },
      pending_tenant_approval: { color: 'bg-yellow-100 text-yellow-800', text: 'Pending Tenant Approval' },
      pending_landlord_approval: { color: 'bg-blue-100 text-blue-800', text: 'Pending Landlord Approval' },
      active: { color: 'bg-green-100 text-green-800', text: 'Active' },
      expired: { color: 'bg-red-100 text-red-800', text: 'Expired' },
      terminated: { color: 'bg-gray-100 text-gray-800', text: 'Terminated' },
      cancelled: { color: 'bg-red-100 text-red-800', text: 'Cancelled' }
    };

    const config = statusConfig[status] || statusConfig.draft;
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        {config.text}
      </span>
    );
  };

  const getLeaseTypeLabel = (type) => {
    const types = {
      fixed_term: 'Fixed Term',
      month_to_month: 'Month to Month',
      week_to_week: 'Week to Week',
      custom: 'Custom'
    };
    return types[type] || type;
  };

  const canSign = () => {
    if (!lease || !user) return false;
    
    const isLandlord = user.id === lease.landlord._id;
    const isTenant = user.id === lease.tenant._id;
    
    if (isLandlord) {
      return !lease.signedBy?.landlord?.signed;
    } else if (isTenant) {
      return !lease.signedBy?.tenant?.signed;
    }
    
    return false;
  };

  const canEdit = () => {
    if (!lease || !user) return false;
    return user.role === 'admin' || (user.role === 'landlord' && user.id === lease.landlord._id && lease.status === 'draft');
  };

  const canDelete = () => {
    if (!lease || !user) return false;
    return user.role === 'admin' || (user.role === 'landlord' && user.id === lease.landlord._id && lease.status !== 'active');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!lease) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Lease Not Found</h1>
          <p className="text-gray-600 mb-4">The lease agreement you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/leases')}>
            Back to Leases
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/leases')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ChevronLeft className="h-5 w-5 mr-1" />
          Back to Leases
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <Card>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{lease.title}</h1>
                  <div className="flex items-center text-gray-600 mb-2">
                    <MapPin className="h-5 w-5 mr-1" />
                    <span>{lease.property?.address?.street}, {lease.property?.address?.barangay}, {lease.property?.address?.city}</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    {getStatusBadge(lease.status)}
                    <span className="text-sm text-gray-500">
                      {getLeaseTypeLabel(lease.leaseType)}
                    </span>
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  {lease.leaseFile && (
                    <Button variant="secondary" onClick={handleDownload}>
                      <Download className="h-4 w-4 mr-2" />
                      Download PDF
                    </Button>
                  )}
                  {canEdit() && (
                    <Button variant="secondary" onClick={handleEdit}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  )}
                  {canDelete() && (
                    <Button variant="danger" onClick={handleDelete}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>

              {lease.description && (
                <div className="prose max-w-none">
                  <p className="text-gray-700 leading-relaxed">{lease.description}</p>
                </div>
              )}
            </Card>

            {/* Lease Terms */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Lease Terms</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Start Date:</span>
                      <span className="font-medium">{formatDate(lease.startDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">End Date:</span>
                      <span className="font-medium">{formatDate(lease.endDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Duration:</span>
                      <span className="font-medium">{lease.durationMonths} months</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Rent Amount:</span>
                      <span className="font-medium">
                        {formatCurrency(lease.rentAmount, lease.rentCurrency)} / {lease.rentPeriod}
                      </span>
                    </div>
                    {lease.securityDeposit?.amount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Security Deposit:</span>
                        <span className="font-medium">
                          {formatCurrency(lease.securityDeposit.amount, lease.securityDeposit.currency)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Policies</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Pet Policy:</span>
                      <span className="font-medium">
                        {lease.leaseTerms?.petPolicy?.allowed ? 'Allowed' : 'Not Allowed'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Smoking Policy:</span>
                      <span className="font-medium">
                        {lease.leaseTerms?.smokingPolicy?.allowed ? 'Allowed' : 'Not Allowed'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Late Fee:</span>
                      <span className="font-medium">
                        {formatCurrency(lease.leaseTerms?.lateFee?.amount || 0)} 
                        {lease.leaseTerms?.lateFee?.gracePeriod && 
                          ` (${lease.leaseTerms.lateFee.gracePeriod} days grace)`
                        }
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Notice Period:</span>
                      <span className="font-medium">
                        {lease.leaseTerms?.termination?.noticePeriod || 30} days
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Utilities & Amenities */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Utilities & Amenities</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Utilities Included</h3>
                  {lease.utilities?.included && lease.utilities.included.length > 0 ? (
                    <div className="space-y-2">
                      {lease.utilities.included.map((utility, index) => (
                        <div key={index} className="flex items-center">
                          <Shield className="h-4 w-4 text-green-500 mr-2" />
                          <span className="capitalize">{utility.replace('_', ' ')}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No utilities included</p>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Tenant Responsible</h3>
                  {lease.utilities?.tenantResponsible && lease.utilities.tenantResponsible.length > 0 ? (
                    <div className="space-y-2">
                      {lease.utilities.tenantResponsible.map((utility, index) => (
                        <div key={index} className="flex items-center">
                          <User className="h-4 w-4 text-blue-500 mr-2" />
                          <span className="capitalize">{utility.replace('_', ' ')}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No tenant responsibilities listed</p>
                  )}
                </div>
              </div>
            </Card>

            {/* Special Conditions */}
            {lease.specialConditions && lease.specialConditions.length > 0 && (
              <Card>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Special Conditions</h2>
                <ul className="space-y-2">
                  {lease.specialConditions.map((condition, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-primary-600 mr-2">•</span>
                      <span className="text-gray-700">{condition}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {/* Notes */}
            {lease.notes && (
              <Card>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Notes</h2>
                <p className="text-gray-700 leading-relaxed">{lease.notes}</p>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Property Info */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Property Information</h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <Home className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <div className="font-medium text-gray-900">{lease.property?.title}</div>
                    <div className="text-sm text-gray-600">
                      {lease.property?.address?.street}, {lease.property?.address?.barangay}, {lease.property?.address?.city}, {lease.property?.address?.zipCode}, {lease.property?.address?.country}
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Parties */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Parties</h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex items-center mb-2">
                    <User className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm font-medium text-gray-600">Landlord</span>
                  </div>
                  <div className="pl-6">
                    <div className="font-medium text-gray-900">
                      {lease.landlord?.firstName} {lease.landlord?.lastName}
                    </div>
                    <div className="text-sm text-gray-600">{lease.landlord?.email}</div>
                    {lease.landlord?.phone && (
                      <div className="text-sm text-gray-600">{lease.landlord.phone}</div>
                    )}
                    <div className="flex items-center mt-2">
                      {lease.signedBy?.landlord?.signed ? (
                        <CheckCircle className="h-4 w-4 text-green-500 mr-1" />
                      ) : (
                        <XCircle className="h-4 w-4 text-gray-400 mr-1" />
                      )}
                      <span className="text-xs text-gray-500">
                        {lease.signedBy?.landlord?.signed ? 'Signed' : 'Not Signed'}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center mb-2">
                    <User className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm font-medium text-gray-600">Tenant</span>
                  </div>
                  <div className="pl-6">
                    <div className="font-medium text-gray-900">
                      {lease.tenant?.firstName} {lease.tenant?.lastName}
                    </div>
                    <div className="text-sm text-gray-600">{lease.tenant?.email}</div>
                    {lease.tenant?.phone && (
                      <div className="text-sm text-gray-600">{lease.tenant.phone}</div>
                    )}
                    <div className="flex items-center mt-2">
                      {lease.signedBy?.tenant?.signed ? (
                        <CheckCircle className="h-4 w-4 text-green-500 mr-1" />
                      ) : (
                        <XCircle className="h-4 w-4 text-gray-400 mr-1" />
                      )}
                      <span className="text-xs text-gray-500">
                        {lease.signedBy?.tenant?.signed ? 'Signed' : 'Not Signed'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Sign Lease */}
            {canSign() && (
              <Card>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Sign Lease Agreement</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Your Signature
                    </label>
                    <input
                      type="text"
                      value={signature}
                      onChange={(e) => setSignature(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <Button
                    onClick={handleSign}
                    loading={signing}
                    className="w-full"
                  >
                    Sign Lease Agreement
                  </Button>
                </div>
              </Card>
            )}

            {/* Contact Actions */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact</h3>
              <div className="space-y-2">
                {user?.id === lease.landlord._id ? (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => window.open(`mailto:${lease.tenant.email}`)}
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Email Tenant
                    </Button>
                    {lease.tenant.phone && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => window.open(`tel:${lease.tenant.phone}`)}
                      >
                        <Phone className="h-4 w-4 mr-2" />
                        Call Tenant
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => window.open(`mailto:${lease.landlord.email}`)}
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Email Landlord
                    </Button>
                    {lease.landlord.phone && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => window.open(`tel:${lease.landlord.phone}`)}
                      >
                        <Phone className="h-4 w-4 mr-2" />
                        Call Landlord
                      </Button>
                    )}
                  </>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaseDetail;
