import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import axios from 'axios';
import { 
  Users, 
  Home, 
  TrendingUp, 
  UserCheck, 
  UserX,
  Calendar,
  BarChart3,
  PieChart
} from 'lucide-react';

const AdminStats = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get('/api/admin/stats');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const mainStats = [
    {
      title: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: <Users className="h-8 w-8" />,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      change: '+12%',
      changeType: 'positive'
    },
    {
      title: 'Landlords',
      value: stats?.totalLandlords || 0,
      icon: <Home className="h-8 w-8" />,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      change: '+8%',
      changeType: 'positive'
    },
    {
      title: 'Tenants',
      value: stats?.totalTenants || 0,
      icon: <Users className="h-8 w-8" />,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      change: '+15%',
      changeType: 'positive'
    },
    {
      title: 'Verified Users',
      value: stats?.verifiedUsers || 0,
      icon: <UserCheck className="h-8 w-8" />,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
      change: '+5%',
      changeType: 'positive'
    }
  ];

  const verificationRate = stats?.verificationRate || 0;
  const activeUsers = stats?.activeUsers || 0;
  const totalUsers = stats?.totalUsers || 1;
  const recentUsers = stats?.recentUsers || 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Analytics & Statistics</h1>
          <p className="text-gray-600 mt-2">Comprehensive insights into your platform's performance</p>
        </div>

        {/* Main Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {mainStats.map((stat, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value.toLocaleString()}</p>
                  <p className={`text-sm ${stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'}`}>
                    {stat.change} from last month
                  </p>
                </div>
                <div className={`${stat.bgColor} ${stat.color} p-4 rounded-lg`}>
                  {stat.icon}
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Charts and Detailed Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* User Distribution */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">User Distribution</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-blue-500 rounded mr-3"></div>
                  <span className="text-sm text-gray-600">Landlords</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">{stats?.totalLandlords || 0}</div>
                  <div className="text-xs text-gray-500">
                    {totalUsers > 0 ? ((stats?.totalLandlords / totalUsers) * 100).toFixed(1) : 0}%
                  </div>
                </div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${totalUsers > 0 ? (stats?.totalLandlords / totalUsers) * 100 : 0}%` }}
                ></div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-green-500 rounded mr-3"></div>
                  <span className="text-sm text-gray-600">Tenants</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">{stats?.totalTenants || 0}</div>
                  <div className="text-xs text-gray-500">
                    {totalUsers > 0 ? ((stats?.totalTenants / totalUsers) * 100).toFixed(1) : 0}%
                  </div>
                </div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${totalUsers > 0 ? (stats?.totalTenants / totalUsers) * 100 : 0}%` }}
                ></div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-red-500 rounded mr-3"></div>
                  <span className="text-sm text-gray-600">Admins</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">1</div>
                  <div className="text-xs text-gray-500">
                    {totalUsers > 0 ? (1 / totalUsers * 100).toFixed(1) : 0}%
                  </div>
                </div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-red-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${totalUsers > 0 ? (1 / totalUsers) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          </Card>

          {/* Verification Status */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Verification Status</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-green-500 rounded mr-3"></div>
                  <span className="text-sm text-gray-600">Verified Users</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">{stats?.verifiedUsers || 0}</div>
                  <div className="text-xs text-gray-500">{verificationRate}%</div>
                </div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${verificationRate}%` }}
                ></div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-yellow-500 rounded mr-3"></div>
                  <span className="text-sm text-gray-600">Unverified Users</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">{(stats?.totalUsers || 0) - (stats?.verifiedUsers || 0)}</div>
                  <div className="text-xs text-gray-500">{(100 - verificationRate).toFixed(1)}%</div>
                </div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${100 - verificationRate}%` }}
                ></div>
              </div>
            </div>
          </Card>
        </div>

        {/* Additional Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">User Activity</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Active Users</span>
                <span className="text-lg font-semibold text-gray-900">{activeUsers}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Inactive Users</span>
                <span className="text-lg font-semibold text-gray-900">{(stats?.totalUsers || 0) - activeUsers}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">New Users (30d)</span>
                <span className="text-lg font-semibold text-gray-900">{recentUsers}</span>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Growth Metrics</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Monthly Growth</span>
                <span className="text-lg font-semibold text-green-600">+12.5%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">User Retention</span>
                <span className="text-lg font-semibold text-blue-600">87.3%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Avg. Session</span>
                <span className="text-lg font-semibold text-purple-600">4.2m</span>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Platform Health</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Uptime</span>
                <span className="text-lg font-semibold text-green-600">99.9%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Response Time</span>
                <span className="text-lg font-semibold text-blue-600">120ms</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Error Rate</span>
                <span className="text-lg font-semibold text-green-600">0.01%</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminStats;
