import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Shield, 
  CheckCircle, 
  XCircle,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  Clock,
  AlertTriangle
} from 'lucide-react';

const UserCard = ({ user, showActions = false, onEdit, onDelete, onView }) => {
  const { user: currentUser } = useAuth();

  const getRoleBadge = (role) => {
    const roleConfig = {
      admin: { color: 'bg-red-100 text-red-800', text: 'Admin', icon: <Shield className="h-4 w-4" /> },
      landlord: { color: 'bg-blue-100 text-blue-800', text: 'Landlord', icon: <User className="h-4 w-4" /> },
      tenant: { color: 'bg-green-100 text-green-800', text: 'Tenant', icon: <User className="h-4 w-4" /> }
    };

    const config = roleConfig[role] || roleConfig.tenant;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.icon}
        <span className="ml-1">{config.text}</span>
      </span>
    );
  };

  const getStatusBadge = (isActive, isVerified) => {
    if (!isActive) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          <XCircle className="h-4 w-4 mr-1" />
          Inactive
        </span>
      );
    }

    if (!isVerified) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <AlertTriangle className="h-4 w-4 mr-1" />
          Unverified
        </span>
      );
    }

    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <CheckCircle className="h-4 w-4 mr-1" />
        Active
      </span>
    );
  };

  const formatDate = (date) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleDateString();
  };

  const formatLastLogin = (date) => {
    if (!date) return 'Never';
    const now = new Date();
    const lastLogin = new Date(date);
    const diffTime = Math.abs(now - lastLogin);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return lastLogin.toLocaleDateString();
  };

  const handleEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onEdit) {
      onEdit(user);
    }
  };

  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) {
      onDelete(user);
    }
  };

  const handleView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onView) {
      onView(user);
    }
  };

  const isCurrentUser = currentUser?.id === user._id;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200">
      <Link to={`/admin/users/${user._id}`} className="block">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={`${user.firstName} ${user.lastName}`}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-6 w-6 text-gray-400" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {user.firstName} {user.lastName}
                </h3>
                <p className="text-sm text-gray-600">{user.email}</p>
              </div>
            </div>
            
            <div className="flex flex-col items-end space-y-2">
              {getRoleBadge(user.role)}
              {getStatusBadge(user.isActive, user.isVerified)}
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-2 mb-4">
            {user.phone && (
              <div className="flex items-center text-sm text-gray-600">
                <Phone className="h-4 w-4 mr-2" />
                <span>{user.phone}</span>
              </div>
            )}
            
            <div className="flex items-center text-sm text-gray-600">
              <Mail className="h-4 w-4 mr-2" />
              <span>{user.email}</span>
            </div>
          </div>

          {/* Account Information */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <Calendar className="h-4 w-4 mr-1" />
                <span className="font-medium">Joined</span>
              </div>
              <div className="text-sm text-gray-500">
                {formatDate(user.createdAt)}
              </div>
            </div>
            
            <div>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <Clock className="h-4 w-4 mr-1" />
                <span className="font-medium">Last Login</span>
              </div>
              <div className="text-sm text-gray-500">
                {formatLastLogin(user.lastLogin)}
              </div>
            </div>
          </div>

          {/* Additional Info */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                user.isVerified 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {user.isVerified ? 'Verified' : 'Unverified'}
              </span>
              
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                user.isActive 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {user.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            
            {isCurrentUser && (
              <span className="text-xs text-blue-600 font-medium">You</span>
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
            
            {!isCurrentUser && (
              <button
                onClick={handleEdit}
                className="flex-1 bg-primary-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </button>
            )}
            
            {!isCurrentUser && (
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

export default UserCard;
