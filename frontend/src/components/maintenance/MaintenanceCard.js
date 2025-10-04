import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Wrench, 
  Calendar, 
  MapPin, 
  User, 
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Edit,
  Trash2,
  Star,
  Camera,
  FileText
} from 'lucide-react';

const MaintenanceCard = ({ request, showActions = false, onEdit, onDelete, onView }) => {
  const { user } = useAuth();

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', text: 'Pending', icon: <Clock className="h-4 w-4" /> },
      in_progress: { color: 'bg-blue-100 text-blue-800', text: 'In Progress', icon: <Wrench className="h-4 w-4" /> },
      completed: { color: 'bg-green-100 text-green-800', text: 'Completed', icon: <CheckCircle className="h-4 w-4" /> },
      cancelled: { color: 'bg-gray-100 text-gray-800', text: 'Cancelled', icon: <XCircle className="h-4 w-4" /> },
      rejected: { color: 'bg-red-100 text-red-800', text: 'Rejected', icon: <XCircle className="h-4 w-4" /> }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.icon}
        <span className="ml-1">{config.text}</span>
      </span>
    );
  };

  const getPriorityBadge = (priority) => {
    const priorityConfig = {
      low: { color: 'bg-green-100 text-green-800', text: 'Low' },
      medium: { color: 'bg-yellow-100 text-yellow-800', text: 'Medium' },
      high: { color: 'bg-orange-100 text-orange-800', text: 'High' },
      emergency: { color: 'bg-red-100 text-red-800', text: 'Emergency' }
    };

    const config = priorityConfig[priority] || priorityConfig.medium;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.text}
      </span>
    );
  };

  const getCategoryLabel = (category) => {
    const categories = {
      plumbing: 'Plumbing',
      electrical: 'Electrical',
      hvac: 'HVAC',
      appliance: 'Appliance',
      structural: 'Structural',
      pest_control: 'Pest Control',
      cleaning: 'Cleaning',
      security: 'Security',
      other: 'Other'
    };
    return categories[category] || category;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString();
  };

  const formatCurrency = (amount, currency = 'PHP') => {
    if (!amount) return 'Not specified';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP'  // Always use PHP currency for consistency
    }).format(amount);
  };

  const isOverdue = () => {
    if (!request.scheduledDate) return false;
    return new Date() > new Date(request.scheduledDate) && ['pending', 'in_progress'].includes(request.status);
  };

  const isUrgent = () => {
    return request.priority === 'emergency' || request.isUrgent;
  };

  const handleEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onEdit) {
      onEdit(request);
    }
  };

  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) {
      onDelete(request);
    }
  };

  const handleView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onView) {
      onView(request);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200">
      <Link to={`/maintenance/${request._id}`} className="block">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2">
                {request.title}
              </h3>
              <div className="flex items-center text-sm text-gray-600 mb-2">
                <MapPin className="h-4 w-4 mr-1 flex-shrink-0" />
                <span className="truncate">{request.location}</span>
              </div>
            </div>
            <div className="ml-4 flex flex-col items-end space-y-2">
              {getStatusBadge(request.status)}
              {getPriorityBadge(request.priority)}
            </div>
          </div>

          {/* Property Info */}
          <div className="mb-4">
            <div className="flex items-center text-sm text-gray-600 mb-1">
              <Wrench className="h-4 w-4 mr-1" />
              <span className="font-medium">{request.property?.title}</span>
            </div>
            <div className="text-sm text-gray-500">
              {getCategoryLabel(request.category)}
            </div>
          </div>

          {/* Description */}
          <div className="mb-4">
            <p className="text-sm text-gray-700 line-clamp-2">
              {request.description}
            </p>
          </div>

          {/* Parties */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <User className="h-4 w-4 mr-1" />
                <span className="font-medium">Tenant</span>
              </div>
              <div className="text-sm text-gray-500">
                {request.tenant?.firstName} {request.tenant?.lastName}
              </div>
            </div>
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <User className="h-4 w-4 mr-1" />
                <span className="font-medium">Landlord</span>
              </div>
              <div className="text-sm text-gray-500">
                {request.landlord?.firstName} {request.landlord?.lastName}
              </div>
            </div>
          </div>

          {/* Dates and Costs */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <Calendar className="h-4 w-4 mr-1" />
                <span className="font-medium">Created</span>
              </div>
              <div className="text-sm text-gray-500">
                {formatDate(request.createdAt)}
              </div>
            </div>
            {request.scheduledDate && (
              <div>
                <div className="flex items-center text-sm text-gray-600 mb-1">
                  <Calendar className="h-4 w-4 mr-1" />
                  <span className="font-medium">Scheduled</span>
                </div>
                <div className="text-sm text-gray-500">
                  {formatDate(request.scheduledDate)}
                </div>
              </div>
            )}
          </div>

          {/* Cost Information */}
          {(request.estimatedCost?.amount || request.actualCost?.amount) && (
            <div className="mb-4">
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <span className="mr-1">₱</span>
                <span className="font-medium">Cost</span>
              </div>
              <div className="text-sm text-gray-500">
                {request.actualCost?.amount ? (
                  <span>Actual: {formatCurrency(request.actualCost.amount, request.actualCost.currency)}</span>
                ) : (
                  <span>Estimated: {formatCurrency(request.estimatedCost?.amount, request.estimatedCost?.currency)}</span>
                )}
              </div>
            </div>
          )}

          {/* Alerts */}
          {isUrgent() && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center">
                <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                <span className="text-sm text-red-800">Urgent Request</span>
              </div>
            </div>
          )}

          {isOverdue() && (
            <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-center">
                <Clock className="h-4 w-4 text-orange-600 mr-2" />
                <span className="text-sm text-orange-800">Overdue</span>
              </div>
            </div>
          )}

          {/* Media and Documents */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              {request.images && request.images.length > 0 && (
                <div className="flex items-center text-gray-500">
                  <Camera className="h-4 w-4 mr-1" />
                  <span>{request.images.length} image{request.images.length > 1 ? 's' : ''}</span>
                </div>
              )}
              
              {request.documents && request.documents.length > 0 && (
                <div className="flex items-center text-gray-500">
                  <FileText className="h-4 w-4 mr-1" />
                  <span>{request.documents.length} document{request.documents.length > 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
            
            {request.tenantSatisfaction?.rating && (
              <div className="flex items-center text-yellow-500">
                <Star className="h-4 w-4 mr-1 fill-current" />
                <span>{request.tenantSatisfaction.rating}/5</span>
              </div>
            )}
          </div>
        </div>
      </Link>

      {/* Action Buttons */}
      {showActions && (
        <div className="px-6 pb-6">
          <div className="flex space-x-2">
            <button
              onClick={handleView}
              className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center"
            >
              <Eye className="h-4 w-4 mr-1" />
              View
            </button>
            
            {request.status === 'pending' && (
              <button
                onClick={handleEdit}
                className="flex-1 bg-primary-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </button>
            )}
            
            {['pending', 'cancelled'].includes(request.status) && (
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

export default MaintenanceCard;
