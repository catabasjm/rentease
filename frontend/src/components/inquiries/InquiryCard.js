import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  MessageSquare, 
  Calendar, 
  User, 
  Home,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Trash2,
  Paperclip,
  Phone,
  Mail,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';

const InquiryCard = ({ inquiry, showActions = false, onDelete, onView, onAccept, onReject }) => {
  const { user } = useAuth();

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', text: 'Pending', icon: <Clock className="h-4 w-4" /> },
      in_progress: { color: 'bg-blue-100 text-blue-800', text: 'In Progress', icon: <MessageSquare className="h-4 w-4" /> },
      responded: { color: 'bg-green-100 text-green-800', text: 'Responded', icon: <CheckCircle className="h-4 w-4" /> },
      rejected: { color: 'bg-red-100 text-red-800', text: 'Rejected', icon: <XCircle className="h-4 w-4" /> },
      closed: { color: 'bg-gray-100 text-gray-800', text: 'Closed', icon: <XCircle className="h-4 w-4" /> },
      cancelled: { color: 'bg-red-100 text-red-800', text: 'Cancelled', icon: <XCircle className="h-4 w-4" /> }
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
      urgent: { color: 'bg-red-100 text-red-800', text: 'Urgent' }
    };

    const config = priorityConfig[priority] || priorityConfig.medium;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.text}
      </span>
    );
  };

  const getInquiryTypeLabel = (type) => {
    const types = {
      general: 'General Inquiry',
      viewing_request: 'Viewing Request',
      rental_application: 'Rental Application',
      pricing: 'Pricing Question',
      availability: 'Availability Check',
      property_details: 'Property Details',
      other: 'Other'
    };
    return types[type] || type;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString();
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const diffTime = Math.abs(now - new Date(date));
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return new Date(date).toLocaleDateString();
  };

  const isOverdue = () => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    return new Date(inquiry.createdAt) < threeDaysAgo && ['pending', 'in_progress'].includes(inquiry.status);
  };

  const isUrgent = () => {
    return inquiry.priority === 'urgent' || inquiry.isUrgent;
  };

  const hasUnreadMessages = () => {
    if (user?.role === 'tenant') {
      return !inquiry.isReadByTenant;
    } else if (user?.role === 'landlord') {
      return !inquiry.isReadByLandlord;
    }
    return false;
  };


  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) {
      onDelete(inquiry);
    }
  };

  const handleView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onView) {
      onView(inquiry);
    }
  };

  const handleAccept = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onAccept) {
      onAccept(inquiry);
    }
  };

  const handleReject = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onReject) {
      onReject(inquiry);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200">
      <Link to={`/inquiries/${inquiry._id}`} className="block">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
                  {inquiry.subject}
                </h3>
                {hasUnreadMessages() && (
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                )}
              </div>
              <div className="flex items-center text-sm text-gray-600 mb-2">
                <Home className="h-4 w-4 mr-1 flex-shrink-0" />
                <span className="truncate">{inquiry.property?.title}</span>
              </div>
            </div>
            <div className="ml-4 flex flex-col items-end space-y-2">
              {getStatusBadge(inquiry.status)}
              {getPriorityBadge(inquiry.priority)}
            </div>
          </div>

          {/* Message Preview */}
          <div className="mb-4">
            <p className="text-sm text-gray-700 line-clamp-2">
              {inquiry.message}
            </p>
          </div>

          {/* Inquiry Type */}
          <div className="mb-4">
            <div className="text-sm text-gray-600">
              <span className="font-medium">Type:</span> {getInquiryTypeLabel(inquiry.inquiryType)}
            </div>
          </div>

          {/* Parties */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <User className="h-4 w-4 mr-1" />
                <span className="font-medium">Tenant</span>
              </div>
              <div className="text-sm text-gray-500">
                {inquiry.tenant?.firstName} {inquiry.tenant?.lastName}
              </div>
            </div>
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <User className="h-4 w-4 mr-1" />
                <span className="font-medium">Landlord</span>
              </div>
              <div className="text-sm text-gray-500">
                {inquiry.landlord?.firstName} {inquiry.landlord?.lastName}
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <Calendar className="h-4 w-4 mr-1" />
                <span className="font-medium">Created</span>
              </div>
              <div className="text-sm text-gray-500">
                {formatDate(inquiry.createdAt)}
              </div>
            </div>
            {inquiry.lastResponseAt && (
              <div>
                <div className="flex items-center text-sm text-gray-600 mb-1">
                  <MessageSquare className="h-4 w-4 mr-1" />
                  <span className="font-medium">Last Response</span>
                </div>
                <div className="text-sm text-gray-500">
                  {formatTimeAgo(inquiry.lastResponseAt)}
                </div>
              </div>
            )}
          </div>

          {/* Alerts */}
          {isUrgent() && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center">
                <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                <span className="text-sm text-red-800">Urgent Inquiry</span>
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

          {/* Attachments and Responses */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              {inquiry.attachments && inquiry.attachments.length > 0 && (
                <div className="flex items-center text-gray-500">
                  <Paperclip className="h-4 w-4 mr-1" />
                  <span>{inquiry.attachments.length} attachment{inquiry.attachments.length > 1 ? 's' : ''}</span>
                </div>
              )}
              
              {inquiry.responses && inquiry.responses.length > 0 && (
                <div className="flex items-center text-gray-500">
                  <MessageSquare className="h-4 w-4 mr-1" />
                  <span>{inquiry.responses.length} response{inquiry.responses.length > 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              {inquiry.preferredContactMethod && (
                <div className="flex items-center text-gray-500">
                  {inquiry.preferredContactMethod === 'phone' ? (
                    <Phone className="h-4 w-4 mr-1" />
                  ) : (
                    <Mail className="h-4 w-4 mr-1" />
                  )}
                  <span className="text-xs">{inquiry.preferredContactMethod}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </Link>

      {/* Action Buttons */}
      {showActions && (
        <div className="px-6 pb-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleView}
              className="flex-1 min-w-[80px] bg-blue-600 text-white px-2 py-2 rounded-md text-xs font-medium hover:bg-blue-700 transition-colors flex items-center justify-center"
            >
              <Eye className="h-3 w-3 mr-1" />
              View
            </button>
            
            {/* Landlord Accept/Reject buttons */}
            {user?.role === 'landlord' && user?.id?.toString() === inquiry.landlord?._id?.toString() && 
             (inquiry.status === 'pending' || inquiry.status === 'responded') && (
              <>
                <button
                  onClick={handleAccept}
                  className="flex-1 min-w-[120px] bg-green-600 text-white px-2 py-2 rounded-md text-xs font-medium hover:bg-green-700 transition-colors flex items-center justify-center"
                >
                  <ThumbsUp className="h-3 w-3 mr-1" />
                  Accept
                </button>
                <button
                  onClick={handleReject}
                  className="flex-1 min-w-[80px] bg-red-600 text-white px-2 py-2 rounded-md text-xs font-medium hover:bg-red-700 transition-colors flex items-center justify-center"
                >
                  <ThumbsDown className="h-3 w-3 mr-1" />
                  Reject
                </button>
              </>
            )}
            
            {/* Tenant Delete button */}
            
            {user?.role === 'tenant' && user?.id?.toString() === inquiry.tenant?._id?.toString() && (
              <button
                onClick={handleDelete}
                className="flex-1 min-w-[80px] bg-red-600 text-white px-2 py-2 rounded-md text-xs font-medium hover:bg-red-700 transition-colors flex items-center justify-center"
                title="Delete this inquiry"
              >
                <Trash2 className="h-3 w-3 mr-1" />
                Delete
              </button>
            )}

            {/* Landlord Delete button */}
            
            {user?.role === 'landlord' && user?.id?.toString() === inquiry.landlord?._id?.toString() && (
              <button
                onClick={handleDelete}
                className="flex-1 min-w-[80px] bg-red-600 text-white px-2 py-2 rounded-md text-xs font-medium hover:bg-red-700 transition-colors flex items-center justify-center"
                title="Delete this inquiry"
              >
                <Trash2 className="h-3 w-3 mr-1" />
                Delete
              </button>
            )}
            
          </div>
        </div>
      )}
    </div>
  );
};

export default InquiryCard;
