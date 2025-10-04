import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Wrench, 
  Calendar, 
  MapPin, 
  User, 
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ChevronLeft,
  Phone,
  Mail,
  Home,
  Star,
  Camera,
  FileText,
  Download,
  Edit,
  Trash2
} from 'lucide-react';

const MaintenanceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  useEffect(() => {
    fetchRequest();
  }, [id]);

  const fetchRequest = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/maintenance/${id}`);
      setRequest(response.data.data.request);
    } catch (error) {
      console.error('Failed to fetch maintenance request:', error);
      toast.error('Failed to load maintenance request details');
      navigate('/maintenance');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadDocument = async (document) => {
    try {
      const response = await axios.get(`/api/maintenance/${id}/documents/${document._id}/download`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', document.originalName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download document:', error);
      toast.error('Failed to download document');
    }
  };

  const handleSubmitRating = async () => {
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    try {
      setSubmittingRating(true);
      await axios.post(`/api/maintenance/${id}/rating`, {
        rating,
        feedback
      });
      toast.success('Rating submitted successfully');
      fetchRequest();
      setRating(0);
      setFeedback('');
    } catch (error) {
      console.error('Failed to submit rating:', error);
      toast.error('Failed to submit rating');
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleEdit = () => {
    navigate(`/maintenance/${id}/edit`);
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this maintenance request? This action cannot be undone.')) {
      try {
        await axios.delete(`/api/maintenance/${id}`);
        toast.success('Maintenance request deleted successfully');
        navigate('/maintenance');
      } catch (error) {
        console.error('Failed to delete maintenance request:', error);
        toast.error('Failed to delete maintenance request');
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
    if (!amount) return 'Not specified';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'PHP'  // Always use PHP currency for consistency
    }).format(amount);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', text: 'Pending' },
      in_progress: { color: 'bg-blue-100 text-blue-800', text: 'In Progress' },
      completed: { color: 'bg-green-100 text-green-800', text: 'Completed' },
      cancelled: { color: 'bg-gray-100 text-gray-800', text: 'Cancelled' },
      rejected: { color: 'bg-red-100 text-red-800', text: 'Rejected' }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        {config.text}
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
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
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

  const canEdit = () => {
    if (!request || !user) return false;
    return (user.role === 'tenant' && request.tenant._id === user.id && request.status === 'pending') ||
           (user.role === 'landlord' && request.landlord._id === user.id) ||
           user.role === 'admin';
  };

  const canDelete = () => {
    if (!request || !user) return false;
    return (user.role === 'tenant' && request.tenant._id === user.id && ['pending', 'cancelled'].includes(request.status)) ||
           user.role === 'admin';
  };

  const canRate = () => {
    if (!request || !user) return false;
    return user.role === 'tenant' && 
           request.tenant._id === user.id && 
           request.status === 'completed' && 
           !request.tenantSatisfaction?.rating;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Maintenance Request Not Found</h1>
          <p className="text-gray-600 mb-4">The maintenance request you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/maintenance')}>
            Back to Maintenance Requests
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
          onClick={() => navigate('/maintenance')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ChevronLeft className="h-5 w-5 mr-1" />
          Back to Maintenance Requests
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <Card>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{request.title}</h1>
                  <div className="flex items-center text-gray-600 mb-2">
                    <MapPin className="h-5 w-5 mr-1" />
                    <span>{request.location}</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    {getStatusBadge(request.status)}
                    {getPriorityBadge(request.priority)}
                  </div>
                </div>
                
                <div className="flex space-x-2">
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

              <div className="prose max-w-none">
                <p className="text-gray-700 leading-relaxed">{request.description}</p>
              </div>
            </Card>

            {/* Request Details */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Request Details</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Category:</span>
                      <span className="font-medium">{getCategoryLabel(request.category)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Priority:</span>
                      <span className="font-medium">{getPriorityBadge(request.priority)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <span className="font-medium">{getStatusBadge(request.status)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Created:</span>
                      <span className="font-medium">{formatDate(request.createdAt)}</span>
                    </div>
                    {request.scheduledDate && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Scheduled:</span>
                        <span className="font-medium">{formatDate(request.scheduledDate)}</span>
                      </div>
                    )}
                    {request.completedDate && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Completed:</span>
                        <span className="font-medium">{formatDate(request.completedDate)}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Cost Information</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Estimated Cost:</span>
                      <span className="font-medium">
                        {formatCurrency(request.estimatedCost?.amount, request.estimatedCost?.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Actual Cost:</span>
                      <span className="font-medium">
                        {formatCurrency(request.actualCost?.amount, request.actualCost?.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Images */}
            {request.images && request.images.length > 0 && (
              <Card>
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Images</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {request.images.map((image, index) => (
                    <div key={index} className="relative">
                      <img
                        src={image.url}
                        alt={`Maintenance ${index + 1}`}
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      {image.caption && (
                        <p className="text-sm text-gray-600 mt-2">{image.caption}</p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Documents */}
            {request.documents && request.documents.length > 0 && (
              <Card>
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Documents</h2>
                <div className="space-y-3">
                  {request.documents.map((document, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <FileText className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <p className="font-medium text-gray-900">{document.originalName}</p>
                          <p className="text-sm text-gray-600">
                            {(document.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleDownloadDocument(document)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Notes */}
            {(request.tenantNotes || request.landlordNotes || request.contractorNotes) && (
              <Card>
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Notes</h2>
                <div className="space-y-4">
                  {request.tenantNotes && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-600 mb-2">Tenant Notes</h3>
                      <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{request.tenantNotes}</p>
                    </div>
                  )}
                  {request.landlordNotes && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-600 mb-2">Landlord Notes</h3>
                      <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{request.landlordNotes}</p>
                    </div>
                  )}
                  {request.contractorNotes && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-600 mb-2">Contractor Notes</h3>
                      <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{request.contractorNotes}</p>
                    </div>
                  )}
                </div>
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
                    <div className="font-medium text-gray-900">{request.property?.title}</div>
                    <div className="text-sm text-gray-600">
                      {request.property?.address?.street}, {request.property?.address?.barangay}, {request.property?.address?.city}, {request.property?.address?.zipCode}, {request.property?.address?.country}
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
                    <span className="text-sm font-medium text-gray-600">Tenant</span>
                  </div>
                  <div className="pl-6">
                    <div className="font-medium text-gray-900">
                      {request.tenant?.firstName} {request.tenant?.lastName}
                    </div>
                    <div className="text-sm text-gray-600">{request.tenant?.email}</div>
                    {request.tenant?.phone && (
                      <div className="text-sm text-gray-600">{request.tenant.phone}</div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center mb-2">
                    <User className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm font-medium text-gray-600">Landlord</span>
                  </div>
                  <div className="pl-6">
                    <div className="font-medium text-gray-900">
                      {request.landlord?.firstName} {request.landlord?.lastName}
                    </div>
                    <div className="text-sm text-gray-600">{request.landlord?.email}</div>
                    {request.landlord?.phone && (
                      <div className="text-sm text-gray-600">{request.landlord.phone}</div>
                    )}
                  </div>
                </div>

                {request.assignedTo && (
                  <div>
                    <div className="flex items-center mb-2">
                      <User className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm font-medium text-gray-600">Assigned To</span>
                    </div>
                    <div className="pl-6">
                      <div className="font-medium text-gray-900">
                        {request.assignedTo.firstName} {request.assignedTo.lastName}
                      </div>
                      <div className="text-sm text-gray-600">{request.assignedTo.email}</div>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Rating Section */}
            {canRate() && (
              <Card>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Rate This Service</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Rating
                    </label>
                    <div className="flex space-x-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className={`p-1 ${
                            star <= rating ? 'text-yellow-400' : 'text-gray-300'
                          }`}
                        >
                          <Star className={`h-6 w-6 ${star <= rating ? 'fill-current' : ''}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Feedback (Optional)
                    </label>
                    <textarea
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Share your experience..."
                    />
                  </div>
                  
                  <Button
                    onClick={handleSubmitRating}
                    loading={submittingRating}
                    className="w-full"
                  >
                    Submit Rating
                  </Button>
                </div>
              </Card>
            )}

            {/* Existing Rating */}
            {request.tenantSatisfaction?.rating && (
              <Card>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Service Rating</h3>
                <div className="space-y-3">
                  <div className="flex items-center">
                    <span className="text-sm text-gray-600 mr-2">Rating:</span>
                    <div className="flex space-x-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= request.tenantSatisfaction.rating
                              ? 'text-yellow-400 fill-current'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="ml-2 text-sm text-gray-600">
                      {request.tenantSatisfaction.rating}/5
                    </span>
                  </div>
                  {request.tenantSatisfaction.feedback && (
                    <div>
                      <span className="text-sm text-gray-600">Feedback:</span>
                      <p className="text-sm text-gray-700 mt-1">
                        {request.tenantSatisfaction.feedback}
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Contact Actions */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact</h3>
              <div className="space-y-2">
                {user?.id === request.landlord._id ? (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => window.open(`mailto:${request.tenant.email}`)}
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Email Tenant
                    </Button>
                    {request.tenant.phone && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => window.open(`tel:${request.tenant.phone}`)}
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
                      onClick={() => window.open(`mailto:${request.landlord.email}`)}
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Email Landlord
                    </Button>
                    {request.landlord.phone && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => window.open(`tel:${request.landlord.phone}`)}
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

export default MaintenanceDetail;
