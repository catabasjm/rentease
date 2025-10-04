import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import MetricCard from '../../components/analytics/MetricCard';
import Chart from '../../components/analytics/Chart';
import DateRangePicker from '../../components/analytics/DateRangePicker';
import ReportGenerator from '../../components/analytics/ReportGenerator';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Card from '../../components/ui/Card';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  BarChart3, 
  TrendingUp, 
  Home, 
  Users, 
  FileText, 
  Wrench, 
  MessageSquare,
  Calendar,
  Download,
  RefreshCw
} from 'lucide-react';

const AnalyticsDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [period, setPeriod] = useState('month');
  const [metrics, setMetrics] = useState(null);
  const [propertyAnalytics, setPropertyAnalytics] = useState(null);
  const [leaseAnalytics, setLeaseAnalytics] = useState(null);
  const [maintenanceAnalytics, setMaintenanceAnalytics] = useState(null);
  const [inquiryAnalytics, setInquiryAnalytics] = useState(null);

  useEffect(() => {
    if (user?.role !== 'landlord' && user?.role !== 'admin') {
      toast.error('Access denied. Only landlords and admins can view analytics.');
      return;
    }
    fetchAllData();
  }, [user, period]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchMetrics(),
        fetchPropertyAnalytics(),
        fetchLeaseAnalytics(),
        fetchMaintenanceAnalytics(),
        fetchInquiryAnalytics()
      ]);
    } catch (error) {
      console.error('Failed to fetch analytics data:', error);
      toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      const response = await axios.get(`/api/analytics/metrics?period=${period}`);
      setMetrics(response.data.data);
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
    }
  };

  const fetchPropertyAnalytics = async () => {
    try {
      const response = await axios.get(`/api/analytics/properties?period=${period}`);
      setPropertyAnalytics(response.data.data);
    } catch (error) {
      console.error('Failed to fetch property analytics:', error);
    }
  };

  const fetchLeaseAnalytics = async () => {
    try {
      const response = await axios.get(`/api/analytics/leases?period=${period}`);
      setLeaseAnalytics(response.data.data);
    } catch (error) {
      console.error('Failed to fetch lease analytics:', error);
    }
  };

  const fetchMaintenanceAnalytics = async () => {
    try {
      const response = await axios.get(`/api/analytics/maintenance?period=${period}`);
      setMaintenanceAnalytics(response.data.data);
    } catch (error) {
      console.error('Failed to fetch maintenance analytics:', error);
    }
  };

  const fetchInquiryAnalytics = async () => {
    try {
      const response = await axios.get(`/api/analytics/inquiries?period=${period}`);
      setInquiryAnalytics(response.data.data);
    } catch (error) {
      console.error('Failed to fetch inquiry analytics:', error);
    }
  };

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
  };

  const handleGenerateReport = async (reportData) => {
    setReportLoading(true);
    try {
      const response = await axios.post('/api/analytics/reports', reportData, {
        responseType: reportData.format === 'csv' ? 'blob' : 'json'
      });

      if (reportData.format === 'csv') {
        // Handle CSV download
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${reportData.reportType}-report-${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        toast.success('Report downloaded successfully!');
      } else {
        // Handle JSON response
        const dataStr = JSON.stringify(response.data.data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${reportData.reportType}-report-${Date.now()}.json`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        toast.success('Report downloaded successfully!');
      }
    } catch (error) {
      console.error('Failed to generate report:', error);
      toast.error('Failed to generate report');
    } finally {
      setReportLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchAllData();
  };

  if (user?.role !== 'landlord' && user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only landlords and administrators can access analytics.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
            <p className="text-gray-600 mt-2">Comprehensive insights into your rental business</p>
          </div>
          
          <div className="flex items-center space-x-4 mt-4 md:mt-0">
            <DateRangePicker
              value={period}
              onChange={handlePeriodChange}
              className="w-48"
            />
            <button
              onClick={handleRefresh}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Key Metrics */}
        {metrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <MetricCard
              title="Total Properties"
              value={metrics.properties.total}
              icon={<Home className="h-6 w-6" />}
              color="blue"
            />
            <MetricCard
              title="Active Leases"
              value={metrics.leases.active}
              icon={<FileText className="h-6 w-6" />}
              color="green"
            />
            <MetricCard
              title="Monthly Revenue"
              value={metrics.revenue.totalMonthlyRevenue}
              format="currency"
              icon={<span className="text-2xl">₱</span>}
              color="green"
            />
            <MetricCard
              title="Pending Inquiries"
              value={metrics.inquiries.pending}
              icon={<MessageSquare className="h-6 w-6" />}
              color="yellow"
            />
          </div>
        )}

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Properties by Status */}
          {propertyAnalytics && (
            <Chart
              type="pie"
              data={propertyAnalytics.propertiesByStatus.map(item => ({
                label: item._id,
                value: item.count
              }))}
              title="Properties by Status"
              height={300}
            />
          )}

          {/* Leases by Status */}
          {leaseAnalytics && (
            <Chart
              type="bar"
              data={leaseAnalytics.leasesByStatus.map(item => ({
                label: item._id,
                value: item.count
              }))}
              title="Leases by Status"
              height={300}
            />
          )}
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Maintenance by Category */}
          {maintenanceAnalytics && (
            <Chart
              type="bar"
              data={maintenanceAnalytics.maintenanceByCategory.map(item => ({
                label: item._id,
                value: item.count
              }))}
              title="Maintenance by Category"
              height={300}
            />
          )}

          {/* Inquiries by Type */}
          {inquiryAnalytics && (
            <Chart
              type="pie"
              data={inquiryAnalytics.inquiriesByType.map(item => ({
                label: item._id,
                value: item.count
              }))}
              title="Inquiries by Type"
              height={300}
            />
          )}
        </div>

        {/* Time Series Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Properties Over Time */}
          {propertyAnalytics && propertyAnalytics.propertiesOverTime && (
            <Chart
              type="line"
              data={propertyAnalytics.propertiesOverTime.map(item => ({
                label: `${item._id.year}-${item._id.month}`,
                value: item.count
              }))}
              title="Properties Created Over Time"
              height={300}
            />
          )}

          {/* Revenue Over Time */}
          {leaseAnalytics && leaseAnalytics.revenueOverTime && (
            <Chart
              type="line"
              data={leaseAnalytics.revenueOverTime.map(item => ({
                label: `${item._id.year}-${item._id.month}`,
                value: item.totalRevenue
              }))}
              title="Revenue Over Time"
              height={300}
            />
          )}
        </div>

        {/* Additional Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Active Properties"
            value={metrics?.properties.active || 0}
            color="blue"
          />
          <MetricCard
            title="Pending Maintenance"
            value={metrics?.maintenance.pending || 0}
            color="yellow"
          />
          <MetricCard
            title="Completed Maintenance"
            value={metrics?.maintenance.completed || 0}
            color="green"
          />
          <MetricCard
            title="Urgent Maintenance"
            value={metrics?.maintenance.urgent || 0}
            color="red"
          />
        </div>

        {/* Report Generator */}
        <div className="mb-8">
          <ReportGenerator
            onGenerate={handleGenerateReport}
            loading={reportLoading}
          />
        </div>

        {/* Recent Activity */}
        {metrics && (
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Recent Activity (Last 7 Days)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{metrics.recentActivity.properties}</div>
                <div className="text-sm text-gray-600">New Properties</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{metrics.recentActivity.leases}</div>
                <div className="text-sm text-gray-600">New Leases</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{metrics.recentActivity.maintenance}</div>
                <div className="text-sm text-gray-600">Maintenance Requests</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{metrics.recentActivity.inquiries}</div>
                <div className="text-sm text-gray-600">New Inquiries</div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
