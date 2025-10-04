import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  MapPin, 
  Bed, 
  Bath, 
  Square, 
  Heart, 
  Eye,
  Calendar,
  AlertCircle
} from 'lucide-react';

const PropertyCard = ({ property, onFavorite, showActions = false, onEdit, onDelete, onUnlist, onApprove, onReject, isAdmin = false }) => {
  const { user } = useAuth();
  const isFavorited = user && property.favorites?.includes(user.id);

  const handleFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onFavorite) {
      onFavorite(property._id);
    }
  };

  const handleEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onEdit) {
      onEdit(property);
    }
  };

  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) {
      onDelete(property);
    }
  };

  const handleUnlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onUnlist) {
      onUnlist(property);
    }
  };

  const handleApprove = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onApprove) {
      onApprove(property);
    }
  };

  const handleReject = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onReject) {
      onReject(property);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', text: 'Draft' },
      pending_approval: { color: 'bg-yellow-100 text-yellow-800', text: 'Pending' },
      approved: { color: 'bg-green-100 text-green-800', text: 'Approved' },
      rejected: { color: 'bg-red-100 text-red-800', text: 'Rejected' },
      unlisted: { color: 'bg-gray-100 text-gray-800', text: 'Unlisted' },
      rented: { color: 'bg-blue-100 text-blue-800', text: 'Rented' },
      sold: { color: 'bg-purple-100 text-purple-800', text: 'Sold' }
    };

    const config = statusConfig[status] || statusConfig.draft;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.text}
      </span>
    );
  };

  const primaryImage = property.images?.find(img => img.isPrimary) || property.images?.[0];

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200">
      <Link to={`/properties/${property._id}`} className="block">
        {/* Image */}
        <div className="relative h-48 bg-gray-200">
          {primaryImage ? (
            <>
              <img
                src={primaryImage.url}
                alt={property.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  console.error('Failed to load image:', primaryImage.url);
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
              <div className="w-full h-full flex items-center justify-center text-gray-400 absolute inset-0" style={{ display: 'none' }}>
                <span>Image Failed to Load</span>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <span>No Image</span>
            </div>
          )}
          
          {/* Status Badge */}
          {showActions && (
            <div className="absolute top-2 left-2">
              {getStatusBadge(property.status)}
            </div>
          )}

          {/* Favorite Button */}
          {user && (
            <button
              onClick={handleFavorite}
              className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-sm hover:bg-gray-50 transition-colors"
            >
              <Heart 
                className={`h-4 w-4 ${isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} 
              />
            </button>
          )}

          {/* Featured Badge */}
          {property.featured && (
            <div className="absolute bottom-2 left-2">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                Featured
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Price */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center text-lg font-bold text-gray-900">
              <span className="mr-1">₱</span>
              {property.rentAmount?.toLocaleString()}
              <span className="text-sm font-normal text-gray-500 ml-1">
                /{property.rentPeriod || 'month'}
              </span>
            </div>
            {property.views > 0 && (
              <div className="flex items-center text-sm text-gray-500">
                <Eye className="h-4 w-4 mr-1" />
                {property.views}
              </div>
            )}
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
            {property.title}
          </h3>

          {/* Location */}
          <div className="flex items-center text-sm text-gray-600 mb-3">
            <MapPin className="h-4 w-4 mr-1 flex-shrink-0" />
            <span className="truncate">
              {property.address?.street}, {property.address?.barangay}, {property.address?.city}
            </span>
          </div>

          {/* Property Details */}
          <div className="flex items-center justify-between text-sm text-gray-600 mb-3">
            <div className="flex items-center space-x-4">
              {property.propertyDetails?.bedrooms > 0 && (
                <div className="flex items-center">
                  <Bed className="h-4 w-4 mr-1" />
                  <span>{property.propertyDetails.bedrooms}</span>
                </div>
              )}
              {property.propertyDetails?.bathrooms > 0 && (
                <div className="flex items-center">
                  <Bath className="h-4 w-4 mr-1" />
                  <span>{property.propertyDetails.bathrooms}</span>
                </div>
              )}
              {property.propertyDetails?.squareFeet && (
                <div className="flex items-center">
                  <Square className="h-4 w-4 mr-1" />
                  <span>{property.propertyDetails.squareFeet.toLocaleString()} sq ft</span>
                </div>
              )}
            </div>
          </div>

          {/* Property Type */}
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 capitalize">
              {property.propertyType?.replace('_', ' ')}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
              {property.listingType}
            </span>
          </div>

          {/* Listing Date */}
          <div className="flex items-center text-xs text-gray-500">
            <Calendar className="h-3 w-3 mr-1" />
            <span>Listed {new Date(property.listingDate).toLocaleDateString()}</span>
          </div>

          {/* Rejection Reason */}
          {showActions && property.status === 'rejected' && property.rejectionReason && (
            <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-md">
              <div className="flex items-start">
                <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 mr-2 flex-shrink-0" />
                <div>
                  <p className="text-xs font-medium text-red-800">Rejection Reason:</p>
                  <p className="text-xs text-red-700 mt-1">{property.rejectionReason}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </Link>

      {/* Action Buttons */}
      {showActions && (
        <div className="px-4 pb-4">
          <div className="flex space-x-2">
            {/* Admin approve/reject buttons */}
            {isAdmin && property.status === 'pending_approval' && (
              <>
                <button
                  onClick={handleApprove}
                  className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-green-700 transition-colors"
                >
                  Approve
                </button>
                <button
                  onClick={handleReject}
                  className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-red-700 transition-colors"
                >
                  Reject
                </button>
              </>
            )}
            
            {/* Admin unlist button for approved properties */}
            {isAdmin && property.status === 'approved' && (
              <button
                onClick={handleUnlist}
                className="flex-1 bg-yellow-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-yellow-700 transition-colors"
              >
                Unlist
              </button>
            )}
            
            {/* Admin delete button for unlisted, draft, and rejected properties */}
            {isAdmin && ['draft', 'unlisted', 'rejected'].includes(property.status) && (
              <button
                onClick={handleDelete}
                className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            )}
            
            {/* Regular user buttons */}
            {!isAdmin && (
              <>
                {/* Only allow editing for draft and rejected properties */}
                {(property.status === 'draft' || property.status === 'rejected') && (
                  <button
                    onClick={handleEdit}
                    className="flex-1 bg-primary-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition-colors"
                  >
                    {property.status === 'rejected' ? 'Edit & Resubmit' : 'Edit'}
                  </button>
                )}
                {property.status === 'approved' && (
                  <button
                    onClick={handleUnlist}
                    className="flex-1 bg-yellow-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-yellow-700 transition-colors"
                  >
                    Unlist
                  </button>
                )}
                {/* Only allow deletion for draft, unlisted, and rejected properties */}
                {['draft', 'unlisted', 'rejected'].includes(property.status) && (
                  <button
                    onClick={handleDelete}
                    className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-red-700 transition-colors"
                  >
                    Delete
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyCard;
