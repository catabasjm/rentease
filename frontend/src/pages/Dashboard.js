import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import { 
  User, 
  Home, 
  FileText, 
  MessageSquare, 
  Calendar,
  TrendingUp,
  Bell,
  Wrench
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const getRoleSpecificContent = () => {
    switch (user?.role) {
      case 'landlord':
        return {
          title: 'Property Management Dashboard',
          stats: [
            { label: 'Total Properties', value: '12', icon: <Home className="h-6 w-6" />, color: 'text-blue-600' },
            { label: 'Active Tenants', value: '8', icon: <User className="h-6 w-6" />, color: 'text-green-600' },
            { label: 'Monthly Revenue', value: '₱625,000', icon: <span className="text-2xl">₱</span>, color: 'text-purple-600' },
            { label: 'Maintenance Requests', value: '3', icon: <Wrench className="h-6 w-6" />, color: 'text-orange-600' }
          ],
          quickActions: [
            { label: 'Add Property', icon: <Home className="h-5 w-5" />, color: 'bg-blue-500', action: () => navigate('/properties/create') },
            { label: 'View Tenants', icon: <User className="h-5 w-5" />, color: 'bg-green-500', action: () => navigate('/admin/users') },
            { label: 'Maintenance', icon: <Wrench className="h-5 w-5" />, color: 'bg-orange-500', action: () => navigate('/maintenance') }
          ]
        };
      case 'tenant':
        return {
          title: 'Tenant Dashboard',
          stats: [
            { label: 'Current Lease', value: 'Active', icon: <FileText className="h-6 w-6" />, color: 'text-green-600' },
            { label: 'Rent Due', value: '₱60,000', icon: <span className="text-2xl">₱</span>, color: 'text-blue-600' },
            { label: 'Maintenance Requests', value: '2', icon: <Wrench className="h-6 w-6" />, color: 'text-orange-600' }
          ],
          quickActions: [
            { label: 'Pay Rent', icon: <span className="text-lg">₱</span>, color: 'bg-green-500', action: () => navigate('/payments') },
            { label: 'Request Maintenance', icon: <FileText className="h-5 w-5" />, color: 'bg-orange-500', action: () => navigate('/maintenance') },
            { label: 'View Lease', icon: <FileText className="h-5 w-5" />, color: 'bg-blue-500', action: () => navigate('/leases') }
          ]
        };
      case 'admin':
        return {
          title: 'Admin Dashboard',
          stats: [
            { label: 'Total Users', value: '1,234', icon: <User className="h-6 w-6" />, color: 'text-blue-600' },
            { label: 'Active Properties', value: '456', icon: <Home className="h-6 w-6" />, color: 'text-green-600' },
            { label: 'Monthly Revenue', value: '₱2,250,000', icon: <span className="text-2xl">₱</span>, color: 'text-purple-600' },
            { label: 'Support Tickets', value: '12', icon: <MessageSquare className="h-6 w-6" />, color: 'text-orange-600' }
          ],
          quickActions: [
            { label: 'Manage Users', icon: <User className="h-5 w-5" />, color: 'bg-blue-500', action: () => navigate('/admin/users') },
            { label: 'View Analytics', icon: <TrendingUp className="h-5 w-5" />, color: 'bg-green-500', action: () => navigate('/analytics') },
            { label: 'Support Center', icon: <MessageSquare className="h-5 w-5" />, color: 'bg-orange-500', action: () => navigate('/admin') },
            { label: 'System Settings', icon: <Bell className="h-5 w-5" />, color: 'bg-purple-500', action: () => navigate('/settings') }
          ]
        };
      default:
        return {
          title: 'Dashboard',
          stats: [],
          quickActions: []
        };
    }
  };

  const content = getRoleSpecificContent();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {getGreeting()}, {user?.firstName}!
          </h1>
          <p className="text-gray-600 mt-2">
            Welcome to your {content.title.toLowerCase()}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {content.stats.map((stat, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`${stat.color} bg-gray-100 p-3 rounded-lg`}>
                  {stat.icon}
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-4">
              {content.quickActions.map((action, index) => (
                <button
                  key={index}
                  onClick={action.action || (() => {})}
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className={`${action.color} text-white p-2 rounded-lg mr-3`}>
                    {action.icon}
                  </div>
                  <span className="text-sm font-medium text-gray-900">{action.label}</span>
                </button>
              ))}
            </div>
          </Card>

          {/* Recent Activity */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Activity</h2>
            <div className="space-y-4">
              <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                <div className="bg-green-100 p-2 rounded-lg mr-3">
                  <Calendar className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Account created</p>
                  <p className="text-xs text-gray-500">2 days ago</p>
                </div>
              </div>
              
              <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                <div className="bg-blue-100 p-2 rounded-lg mr-3">
                  <User className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Profile updated</p>
                  <p className="text-xs text-gray-500">1 week ago</p>
                </div>
              </div>
              
              <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                <div className="bg-purple-100 p-2 rounded-lg mr-3">
                  <Bell className="h-4 w-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Email verified</p>
                  <p className="text-xs text-gray-500">1 week ago</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Account Status */}
        {!user?.isVerified && (
          <Card className="mt-8 border-yellow-200 bg-yellow-50">
            <div className="flex items-center">
              <div className="bg-yellow-100 p-2 rounded-lg mr-4">
                <Bell className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-yellow-800">Email Verification Required</h3>
                <p className="text-yellow-700">
                  Please verify your email address to access all features. Check your inbox for a verification link.
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
