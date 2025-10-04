import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  MessageSquare, 
  User, 
  Home,
  Clock,
  CheckCircle,
  XCircle,
  ChevronLeft,
  Trash2,
  Paperclip,
  Send,
  Eye,
  Shield,
  EyeOff,
  Download
} from 'lucide-react';

const InquiryDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [inquiry, setInquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [responseLoading, setResponseLoading] = useState(false);
  const [newResponse, setNewResponse] = useState('');
  const [showSensitiveData, setShowSensitiveData] = useState(false);

  useEffect(() => {
    fetchInquiry();
  }, [id]);

  const fetchInquiry = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/inquiries/${id}`);
      setInquiry(response.data.data.inquiry);
    } catch (error) {
      console.error('Failed to fetch inquiry:', error);
      const errorMessage = error.response?.data?.message || 'Failed to load inquiry details';
      
      // Check if it's a rejected inquiry message
      if (errorMessage.includes('rejected and is no longer available')) {
        toast.error('This inquiry has been rejected and is no longer available');
      } else {
        toast.error(errorMessage);
      }
      
      navigate('/inquiries');
    } finally {
      setLoading(false);
    }
  };

  const handleAddResponse = async (e) => {
    e.preventDefault();
    if (!newResponse.trim()) return;

    try {
      setResponseLoading(true);
      await axios.post(`/api/inquiries/${id}/responses`, {
        message: newResponse
      });
      
      toast.success('Response added successfully');
      setNewResponse('');
      fetchInquiry(); // Refresh the inquiry
    } catch (error) {
      console.error('Failed to add response:', error);
      toast.error('Failed to add response');
    } finally {
      setResponseLoading(false);
    }
  };

  const handleDownloadAttachment = async (attachment) => {
    try {
      // Create a direct link to the file
      const fileUrl = `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/${attachment.path}`;
      
      // Create a temporary anchor element to trigger download
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = attachment.originalName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Download started');
    } catch (error) {
      console.error('Failed to download attachment:', error);
      toast.error('Failed to download attachment');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this inquiry? This action cannot be undone.')) {
      try {
        await axios.delete(`/api/inquiries/${id}`);
        toast.success('Inquiry deleted successfully');
        navigate('/inquiries');
      } catch (error) {
        console.error('Failed to delete inquiry:', error);
        toast.error('Failed to delete inquiry');
      }
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', text: 'Pending', icon: <Clock className="h-4 w-4" /> },
      in_progress: { color: 'bg-blue-100 text-blue-800', text: 'In Progress', icon: <MessageSquare className="h-4 w-4" /> },
      responded: { color: 'bg-green-100 text-green-800', text: 'Responded', icon: <CheckCircle className="h-4 w-4" /> },
      closed: { color: 'bg-gray-100 text-gray-800', text: 'Closed', icon: <XCircle className="h-4 w-4" /> },
      cancelled: { color: 'bg-red-100 text-red-800', text: 'Cancelled', icon: <XCircle className="h-4 w-4" /> }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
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
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!inquiry) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Inquiry Not Found</h1>
          <p className="text-gray-600 mb-4">The inquiry you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/inquiries')}>
            Back to Inquiries
          </Button>
        </div>
      </div>
    );
  }

  const isTenant = user?.role === 'tenant' && user?.id?.toString() === inquiry.tenant._id?.toString();
  const isLandlord = user?.role === 'landlord' && user?.id?.toString() === inquiry.landlord._id?.toString();
  const isAdmin = user?.role === 'admin';

  const canDelete = isTenant || isAdmin;
  const canRespond = isLandlord || isAdmin;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/inquiries')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ChevronLeft className="h-5 w-5 mr-1" />
          Back to Inquiries
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Inquiry Header */}
            <Card>
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{inquiry.subject}</h1>
                  <div className="flex items-center space-x-2 mb-4">
                    {getStatusBadge(inquiry.status)}
                    {getPriorityBadge(inquiry.priority)}
                  </div>
                </div>
                
                {canDelete && (
                  <div className="flex space-x-2">
                    <Button variant="danger" onClick={handleDelete}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                )}
              </div>

              {/* Property Information */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center mb-2">
                  <Home className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="font-medium text-gray-900">Property</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{inquiry.property?.title}</h3>
                <p className="text-gray-600">
                  {inquiry.property?.address?.street}, {inquiry.property?.address?.barangay}, {inquiry.property?.address?.city}, {inquiry.property?.address?.zipCode}, {inquiry.property?.address?.country}
                </p>
              </div>

              {/* Message */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Message</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-700 whitespace-pre-wrap">{inquiry.message}</p>
                </div>
              </div>

              {/* Inquiry Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Inquiry Details</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="font-medium">{getInquiryTypeLabel(inquiry.inquiryType)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Created:</span>
                      <span className="font-medium">{formatDate(inquiry.createdAt)}</span>
                    </div>
                    {inquiry.lastResponseAt && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Last Response:</span>
                        <span className="font-medium">{formatTimeAgo(inquiry.lastResponseAt)}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Contact Preferences</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Method:</span>
                      <span className="font-medium capitalize">{inquiry.preferredContactMethod}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Time:</span>
                      <span className="font-medium capitalize">{inquiry.preferredContactTime}</span>
                    </div>
                    {inquiry.requestedViewingDate && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Viewing Date:</span>
                        <span className="font-medium">{formatDate(inquiry.requestedViewingDate)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {/* Responses */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Responses</h2>
              
              {inquiry.responses && inquiry.responses.length > 0 ? (
                <div className="space-y-4">
                  {inquiry.responses.map((response, index) => (
                    <div key={index} className="border-l-4 border-primary-500 pl-4 py-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center">
                          <User className="h-5 w-5 text-gray-400 mr-2" />
                          <span className="font-medium text-gray-900">
                            {response.responder?.firstName} {response.responder?.lastName}
                          </span>
                          {response.isInternal && (
                            <span className="ml-2 px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                              Internal
                            </span>
                          )}
                        </div>
                        <span className="text-sm text-gray-500">
                          {formatDate(response.createdAt)}
                        </span>
                      </div>
                      <p className="text-gray-700 whitespace-pre-wrap">{response.message}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No responses yet
                </div>
              )}

              {/* Screening Information Display - Only show if not rejected */}
              {user?.role === 'tenant' && user?.id?.toString() === inquiry.tenant._id?.toString() && inquiry.status !== 'rejected' && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  {inquiry.screeningData && Object.keys(inquiry.screeningData).length > 0 ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-green-900 mb-2 flex items-center">
                        <Shield className="h-5 w-5 mr-2" />
                        Screening Information Submitted
                      </h3>
                      <p className="text-green-800 mb-4">
                        Your screening information has been included with this inquiry and will help the landlord make an informed decision.
                      </p>
                      {inquiry.screeningData.overallScore && (
                        <div className="bg-white border border-green-200 rounded-lg p-4">
                          <h4 className="font-semibold text-green-900 mb-2">Overall Screening Score</h4>
                          <div className="text-2xl font-bold text-green-600">
                            {inquiry.screeningData.overallScore}/100
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-yellow-900 mb-2 flex items-center">
                        <Shield className="h-5 w-5 mr-2" />
                        No Screening Information
                      </h3>
                      <p className="text-yellow-800">
                        This inquiry was submitted without screening information. The landlord may request additional information during the review process.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Rejection Message for Tenants */}
              {user?.role === 'tenant' && user?.id?.toString() === inquiry.tenant._id?.toString() && inquiry.status === 'rejected' && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-red-900 mb-2">Inquiry Rejected</h3>
                    <p className="text-red-800 mb-4">
                      Unfortunately, your inquiry for this property has been rejected by the landlord. 
                      {inquiry.rejectionReason && (
                        <span> Reason: {inquiry.rejectionReason}</span>
                      )}
                    </p>
                    <p className="text-red-700 text-sm">
                      You can explore other available properties or contact the landlord directly if you have questions.
                    </p>
                  </div>
                </div>
              )}

              {/* Add Response Form */}
              {canRespond && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Response</h3>
                  <form onSubmit={handleAddResponse} className="space-y-6">
                    {/* Response Message */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Response Message
                      </label>
                      <textarea
                        value={newResponse}
                        onChange={(e) => setNewResponse(e.target.value)}
                        rows="4"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="Type your response here..."
                        required
                      />
                    </div>

                    {/* Button aligned to the right */}
                    <div className="flex justify-end">
                      <Button type="submit" variant="primary" loading={responseLoading}>
                        <Send className="h-4 w-4 mr-2" />
                        Send Response
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Parties */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Parties</h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex items-center mb-2">
                    <User className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="font-medium text-gray-900">Tenant</span>
                  </div>
                  <div className="pl-7">
                    <p className="font-medium text-gray-900">
                      {inquiry.tenant?.firstName} {inquiry.tenant?.lastName}
                    </p>
                    <p className="text-sm text-gray-600">{inquiry.tenant?.email}</p>
                    {inquiry.tenant?.phone && (
                      <p className="text-sm text-gray-600">{inquiry.tenant?.phone}</p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center mb-2">
                    <User className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="font-medium text-gray-900">Landlord</span>
                  </div>
                  <div className="pl-7">
                    <p className="font-medium text-gray-900">
                      {inquiry.landlord?.firstName} {inquiry.landlord?.lastName}
                    </p>
                    <p className="text-sm text-gray-600">{inquiry.landlord?.email}</p>
                    {inquiry.landlord?.phone && (
                      <p className="text-sm text-gray-600">{inquiry.landlord?.phone}</p>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {/* Attachments */}
            {inquiry.attachments && inquiry.attachments.length > 0 && (
              <Card>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Attachments</h3>
                <div className="space-y-2">
                  {inquiry.attachments.map((attachment, index) => (
                    <div key={index} className="flex items-center p-2 bg-gray-50 rounded-lg">
                      <Paperclip className="h-4 w-4 text-gray-400 mr-2" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{attachment.originalName}</p>
                        <p className="text-xs text-gray-500">
                          {(attachment.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <Button 
                        variant="secondary" 
                        size="sm"
                        onClick={() => handleDownloadAttachment(attachment)}
                        title="Download attachment"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            )}


            {/* Sensitive Data */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">System Data</h3>
                <button
                  onClick={() => setShowSensitiveData(!showSensitiveData)}
                  className="text-sm text-primary-600 hover:text-primary-700"
                >
                  {showSensitiveData ? (
                    <>
                      <EyeOff className="h-4 w-4 inline mr-1" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 inline mr-1" />
                      Show
                    </>
                  )}
                </button>
              </div>
              
              {showSensitiveData ? (
                <div className="space-y-3">
                  <div>
                    <div className="text-sm text-gray-600">Inquiry ID</div>
                    <div className="font-mono text-sm text-gray-900">{inquiry._id}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-600">Created At</div>
                    <div className="font-mono text-sm text-gray-900">{inquiry.createdAt}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-600">Updated At</div>
                    <div className="font-mono text-sm text-gray-900">{inquiry.updatedAt}</div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500">
                  Click "Show" to view system data
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InquiryDetail;
