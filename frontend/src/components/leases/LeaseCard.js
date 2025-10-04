import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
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
  AlertTriangle
} from 'lucide-react';

const LeaseCard = ({ lease, showActions = false, onEdit, onDelete, onDownload }) => {
  const { user } = useAuth();

  const getStatusBadge = (status) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', text: 'Draft', icon: <FileText className="h-4 w-4" /> },
      pending_tenant_approval: { color: 'bg-yellow-100 text-yellow-800', text: 'Pending Tenant', icon: <Clock className="h-4 w-4" /> },
      pending_landlord_approval: { color: 'bg-blue-100 text-blue-800', text: 'Pending Landlord', icon: <Clock className="h-4 w-4" /> },
      active: { color: 'bg-green-100 text-green-800', text: 'Active', icon: <CheckCircle className="h-4 w-4" /> },
      expired: { color: 'bg-red-100 text-red-800', text: 'Expired', icon: <XCircle className="h-4 w-4" /> },
      terminated: { color: 'bg-gray-100 text-gray-800', text: 'Terminated', icon: <XCircle className="h-4 w-4" /> },
      cancelled: { color: 'bg-red-100 text-red-800', text: 'Cancelled', icon: <XCircle className="h-4 w-4" /> }
    };

    const config = statusConfig[status] || statusConfig.draft;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.icon}
        <span className="ml-1">{config.text}</span>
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

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString();
  };

  const formatCurrency = (amount, currency = 'PHP') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP'  // Always use PHP currency for consistency
    }).format(amount);
  };

  const isExpiringSoon = () => {
    if (lease.status !== 'active') return false;
    const daysRemaining = lease.daysRemaining;
    return daysRemaining <= 30 && daysRemaining > 0;
  };

  const isExpired = () => {
    return lease.daysRemaining < 0;
  };

  const handleEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onEdit) {
      onEdit(lease);
    }
  };

  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) {
      onDelete(lease);
    }
  };

  const handleDownload = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDownload) {
      onDownload(lease);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200">
      <Link to={`/leases/${lease._id}`} className="block">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2">
                {lease.title}
              </h3>
              <div className="flex items-center text-sm text-gray-600 mb-2">
                <MapPin className="h-4 w-4 mr-1 flex-shrink-0" />
                <span className="truncate">
                  {lease.property?.address?.street}, {lease.property?.address?.barangay}, {lease.property?.address?.city}
                </span>
              </div>
            </div>
            <div className="ml-4">
              {getStatusBadge(lease.status)}
            </div>
          </div>

          {/* Property Info */}
          <div className="mb-4">
            <div className="flex items-center text-sm text-gray-600 mb-1">
              <FileText className="h-4 w-4 mr-1" />
              <span className="font-medium">{lease.property?.title}</span>
            </div>
            <div className="text-sm text-gray-500">
              {getLeaseTypeLabel(lease.leaseType)}
            </div>
          </div>

          {/* Parties */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <User className="h-4 w-4 mr-1" />
                <span className="font-medium">Landlord</span>
              </div>
              <div className="text-sm text-gray-500">
                {lease.landlord?.firstName} {lease.landlord?.lastName}
              </div>
            </div>
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <User className="h-4 w-4 mr-1" />
                <span className="font-medium">Tenant</span>
              </div>
              <div className="text-sm text-gray-500">
                {lease.tenant?.firstName} {lease.tenant?.lastName}
              </div>
            </div>
          </div>

          {/* Lease Details */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <Calendar className="h-4 w-4 mr-1" />
                <span className="font-medium">Start Date</span>
              </div>
              <div className="text-sm text-gray-500">
                {formatDate(lease.startDate)}
              </div>
            </div>
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <Calendar className="h-4 w-4 mr-1" />
                <span className="font-medium">End Date</span>
              </div>
              <div className="text-sm text-gray-500">
                {formatDate(lease.endDate)}
              </div>
            </div>
          </div>

          {/* Rent Amount */}
          <div className="mb-4">
            <div className="flex items-center text-sm text-gray-600 mb-1">
              <span className="mr-1">₱</span>
              <span className="font-medium">Rent</span>
            </div>
            <div className="text-lg font-semibold text-gray-900">
              {formatCurrency(lease.rentAmount, lease.rentCurrency)}
              <span className="text-sm font-normal text-gray-500 ml-1">
                /{lease.rentPeriod}
              </span>
            </div>
          </div>

          {/* Alerts */}
          {isExpiringSoon() && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center">
                <AlertTriangle className="h-4 w-4 text-yellow-600 mr-2" />
                <span className="text-sm text-yellow-800">
                  Expires in {lease.daysRemaining} days
                </span>
              </div>
            </div>
          )}

          {isExpired() && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center">
                <XCircle className="h-4 w-4 text-red-600 mr-2" />
                <span className="text-sm text-red-800">
                  Expired {Math.abs(lease.daysRemaining)} days ago
                </span>
              </div>
            </div>
          )}

          {/* Signatures Status */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <span className="text-gray-600 mr-1">Landlord:</span>
                {lease.signedBy?.landlord?.signed ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-gray-400" />
                )}
              </div>
              <div className="flex items-center">
                <span className="text-gray-600 mr-1">Tenant:</span>
                {lease.signedBy?.tenant?.signed ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-gray-400" />
                )}
              </div>
            </div>
            
            {lease.leaseFile && (
              <div className="flex items-center text-gray-500">
                <FileText className="h-4 w-4 mr-1" />
                <span>PDF Available</span>
              </div>
            )}
          </div>
        </div>
      </Link>

      {/* Action Buttons */}
      {showActions && (
        <div className="px-6 pb-6">
          <div className="flex space-x-2">
            {lease.leaseFile && (
              <button
                onClick={handleDownload}
                className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center"
              >
                <Download className="h-4 w-4 mr-1" />
                Download
              </button>
            )}
            
            {lease.status === 'draft' && (
              <button
                onClick={handleEdit}
                className="flex-1 bg-primary-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </button>
            )}
            
            {lease.status !== 'active' && (
              <button
                onClick={handleDelete}
                className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-red-700 transition-colors"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Delete
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaseCard;
