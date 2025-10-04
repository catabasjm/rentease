import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Shield, 
  CheckCircle, 
  XCircle,
  ChevronLeft,
  Edit,
  Trash2,
  Clock,
  AlertTriangle,
  Activity,
  Download,
  Eye,
  EyeOff
} from 'lucide-react';

const UserDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [user, setUser] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [showSensitiveData, setShowSensitiveData] = useState(false);

  useEffect(() => {
    fetchUser();
    fetchActivities();
  }, [id]);

  const fetchUser = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/admin/users/${id}`);
      setUser(response.data.data.user);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      toast.error('Failed to load user details');
      navigate('/admin/users');
    } finally {
      setLoading(false);
    }
  };

  const fetchActivities = async () => {
    try {
      setActivitiesLoading(true);
      const response = await axios.get(`/api/admin/users/${id}/activity`);
      setActivities(response.data.data.activities);
    } catch (error) {
      console.error('Failed to fetch user activities:', error);
    } finally {
      setActivitiesLoading(false);
    }
  };

  const handleStatusUpdate = async (field, value) => {
    try {
      await axios.put(`/api/admin/users/${id}/status`, {
        [field]: value
      });
      toast.success(`User ${field} updated successfully`);
      fetchUser();
    } catch (error) {
      console.error('Failed to update user status:', error);
      toast.error('Failed to update user status');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      try {
        await axios.delete(`/api/admin/users/${id}`);
        toast.success('User deleted successfully');
        navigate('/admin/users');
      } catch (error) {
        console.error('Failed to delete user:', error);
        toast.error('Failed to delete user');
      }
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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

  const getRoleBadge = (role) => {
    const roleConfig = {
      admin: { color: 'bg-red-100 text-red-800', text: 'Admin', icon: <Shield className="h-4 w-4" /> },
      landlord: { color: 'bg-blue-100 text-blue-800', text: 'Landlord', icon: <User className="h-4 w-4" /> },
      tenant: { color: 'bg-green-100 text-green-800', text: 'Tenant', icon: <User className="h-4 w-4" /> }
    };

    const config = roleConfig[role] || roleConfig.tenant;
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        {config.icon}
        <span className="ml-1">{config.text}</span>
      </span>
    );
  };

  const getStatusBadge = (isActive, isVerified) => {
    if (!isActive) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
          <XCircle className="h-4 w-4 mr-1" />
          Inactive
        </span>
      );
    }

    if (!isVerified) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
          <AlertTriangle className="h-4 w-4 mr-1" />
          Unverified
        </span>
      );
    }

    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
        <CheckCircle className="h-4 w-4 mr-1" />
        Active
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">User Not Found</h1>
          <p className="text-gray-600 mb-4">The user you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/admin/users')}>
            Back to Users
          </Button>
        </div>
      </div>
    );
  }

  const isCurrentUser = currentUser?.id === user._id;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/admin/users')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ChevronLeft className="h-5 w-5 mr-1" />
          Back to Users
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* User Profile */}
            <Card>
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center">
                    {user.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt={`${user.firstName} ${user.lastName}`}
                        className="w-20 h-20 rounded-full object-cover"
                      />
                    ) : (
                      <User className="h-10 w-10 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900">
                      {user.firstName} {user.lastName}
                    </h1>
                    <p className="text-gray-600">{user.email}</p>
                    <div className="flex items-center space-x-2 mt-2">
                      {getRoleBadge(user.role)}
                      {getStatusBadge(user.isActive, user.isVerified)}
                    </div>
                  </div>
                </div>
                
                {!isCurrentUser && (
                  <div className="flex space-x-2">
                    <Button variant="secondary" onClick={() => navigate(`/admin/users/${id}/edit`)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                    <Button variant="danger" onClick={handleDelete}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                )}
              </div>

              {/* Contact Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <Mail className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm text-gray-600">Email</div>
                        <div className="font-medium text-gray-900">{user.email}</div>
                      </div>
                    </div>
                    
                    {user.phone && (
                      <div className="flex items-center">
                        <Phone className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm text-gray-600">Phone</div>
                          <div className="font-medium text-gray-900">{user.phone}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h3>
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <Calendar className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm text-gray-600">Joined</div>
                        <div className="font-medium text-gray-900">{formatDate(user.createdAt)}</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <Clock className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm text-gray-600">Last Login</div>
                        <div className="font-medium text-gray-900">{formatLastLogin(user.lastLogin)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Account Status */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Account Status</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Verification Status</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-gray-600">Email Verified</div>
                      <div className="font-medium text-gray-900">
                        {user.isVerified ? 'Yes' : 'No'}
                      </div>
                    </div>
                    {!isCurrentUser && (
                      <Button
                        variant={user.isVerified ? "secondary" : "primary"}
                        size="sm"
                        onClick={() => handleStatusUpdate('isVerified', !user.isVerified)}
                      >
                        {user.isVerified ? 'Unverify' : 'Verify'}
                      </Button>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Account Status</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-gray-600">Account Active</div>
                      <div className="font-medium text-gray-900">
                        {user.isActive ? 'Yes' : 'No'}
                      </div>
                    </div>
                    {!isCurrentUser && (
                      <Button
                        variant={user.isActive ? "secondary" : "primary"}
                        size="sm"
                        onClick={() => handleStatusUpdate('isActive', !user.isActive)}
                      >
                        {user.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {/* Activity Log */}
            <Card>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Recent Activity</h2>
                <Button variant="secondary" size="sm" onClick={fetchActivities}>
                  <Activity className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
              
              {activitiesLoading ? (
                <div className="flex justify-center py-8">
                  <LoadingSpinner />
                </div>
              ) : (
                <div className="space-y-4">
                  {activities.length > 0 ? (
                    activities.map((activity, index) => (
                      <div key={index} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <Activity className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{activity.description}</div>
                          <div className="text-sm text-gray-600">
                            {formatDate(activity.timestamp)}
                          </div>
                        </div>
                        <div className="text-sm text-gray-500">
                          {activity.ipAddress}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No recent activity found
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                {!isCurrentUser && (
                  <>
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => handleStatusUpdate('isActive', !user.isActive)}
                    >
                      {user.isActive ? 'Deactivate Account' : 'Activate Account'}
                    </Button>
                    
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => handleStatusUpdate('isVerified', !user.isVerified)}
                    >
                      {user.isVerified ? 'Unverify Email' : 'Verify Email'}
                    </Button>
                  </>
                )}
                
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => window.open(`mailto:${user.email}`)}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Send Email
                </Button>
                
                {user.phone && (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => window.open(`tel:${user.phone}`)}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Call User
                  </Button>
                )}
              </div>
            </Card>

            {/* Account Statistics */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Statistics</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Member Since</span>
                  <span className="font-medium">{formatDate(user.createdAt)}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">Last Login</span>
                  <span className="font-medium">{formatLastLogin(user.lastLogin)}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">Account Status</span>
                  <span className={`font-medium ${user.isActive ? 'text-green-600' : 'text-red-600'}`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">Verification</span>
                  <span className={`font-medium ${user.isVerified ? 'text-green-600' : 'text-yellow-600'}`}>
                    {user.isVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              </div>
            </Card>

            {/* Sensitive Data */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Sensitive Data</h3>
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
                    <div className="text-sm text-gray-600">User ID</div>
                    <div className="font-mono text-sm text-gray-900">{user._id}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-600">Created At</div>
                    <div className="font-mono text-sm text-gray-900">{user.createdAt}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-600">Updated At</div>
                    <div className="font-mono text-sm text-gray-900">{user.updatedAt}</div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500">
                  Click "Show" to view sensitive data
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDetail;
