import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Building, 
  Calendar,
  Download,
  Filter,
  Search
} from 'lucide-react';
import BehaviorReport from '../../components/screening/BehaviorReport';

const BehaviorAnalysis = () => {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProperty, setFilterProperty] = useState('all');

  useEffect(() => {
    fetchAnalyses();
  }, []);

  const fetchAnalyses = async () => {
    try {
      // For now, we'll create some mock data since we don't have a specific endpoint
      // In a real implementation, you'd fetch from /api/screening/behavior-analysis
      const mockAnalyses = [
        {
          _id: '1',
          tenant: { firstName: 'John', lastName: 'Doe', email: 'john@example.com' },
          property: { title: 'Sunset Apartments Unit 101', address: '123 Main St' },
          lease: { startDate: '2023-01-01', endDate: '2024-01-01', rentAmount: 2500 },
          behaviorMetrics: {
            paymentTimeliness: { score: 85, onTimePayments: 11, latePayments: 1, averageDelayDays: 2 },
            communication: { score: 92, responseTime: 4, responseQuality: 4.5, complaintCount: 0 },
            propertyMaintenance: { score: 88, maintenanceRequests: 3, emergencyRequests: 0, propertyCareScore: 4.2 },
            compliance: { score: 95, leaseViolations: 0, noiseComplaints: 0, parkingViolations: 1 },
            communityInteraction: { score: 78, neighborComplaints: 0, communityEventParticipation: 2, helpfulnessRating: 4 }
          },
          aiInsights: {
            overallBehaviorScore: 88,
            riskLevel: 'low',
            behaviorTrends: [
              { metric: 'payment timeliness', trend: 'improving', confidence: 85 },
              { metric: 'communication', trend: 'stable', confidence: 92 },
              { metric: 'property maintenance', trend: 'stable', confidence: 88 }
            ],
            predictiveAlerts: [
              { type: 'Payment Reminder', message: 'Next payment due in 3 days', severity: 'low', predictedDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) }
            ],
            recommendations: [
              'Continue current lease agreement',
              'Consider offering lease renewal',
              'Maintain current communication standards'
            ]
          },
          status: 'active',
          analysisPeriod: { startDate: '2023-01-01', endDate: '2023-12-31' }
        },
        {
          _id: '2',
          tenant: { firstName: 'Jane', lastName: 'Smith', email: 'jane@example.com' },
          property: { title: 'Garden Villa Unit 205', address: '456 Oak Ave' },
          lease: { startDate: '2023-03-01', endDate: '2024-03-01', rentAmount: 3200 },
          behaviorMetrics: {
            paymentTimeliness: { score: 72, onTimePayments: 8, latePayments: 3, averageDelayDays: 5 },
            communication: { score: 78, responseTime: 8, responseQuality: 3.8, complaintCount: 2 },
            propertyMaintenance: { score: 65, maintenanceRequests: 7, emergencyRequests: 1, propertyCareScore: 3.5 },
            compliance: { score: 82, leaseViolations: 1, noiseComplaints: 2, parkingViolations: 0 },
            communityInteraction: { score: 68, neighborComplaints: 1, communityEventParticipation: 1, helpfulnessRating: 3.2 }
          },
          aiInsights: {
            overallBehaviorScore: 73,
            riskLevel: 'medium',
            behaviorTrends: [
              { metric: 'payment timeliness', trend: 'declining', confidence: 72 },
              { metric: 'communication', trend: 'declining', confidence: 78 },
              { metric: 'property maintenance', trend: 'stable', confidence: 65 }
            ],
            predictiveAlerts: [
              { type: 'Payment Risk', message: 'High risk of late payment based on recent pattern', severity: 'medium', predictedDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
              { type: 'Communication Issue', message: 'Response time increasing, may need intervention', severity: 'low', predictedDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) }
            ],
            recommendations: [
              'Schedule check-in meeting to address payment concerns',
              'Provide communication guidelines and expectations',
              'Monitor noise complaints and consider mediation'
            ]
          },
          status: 'active',
          analysisPeriod: { startDate: '2023-03-01', endDate: '2024-02-29' }
        }
      ];
      
      setAnalyses(mockAnalyses);
    } catch (error) {
      console.error('Error fetching behavior analyses:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async (reportType) => {
    try {
      // Mock report generation
      console.log(`Generating ${reportType} report for analysis ${selectedAnalysis?._id}`);
      
      // In a real implementation, you'd call the API
      // const response = await fetch(`/api/screening/behavior-analysis/${selectedAnalysis._id}/report`, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${localStorage.getItem('token')}`
      //   },
      //   body: JSON.stringify({ reportType })
      // });
      
      alert(`${reportType} report generated successfully!`);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report');
    }
  };

  const filteredAnalyses = analyses.filter(analysis => {
    const matchesSearch = analysis.tenant?.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         analysis.tenant?.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         analysis.tenant?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         analysis.property?.title?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesProperty = filterProperty === 'all' || analysis.property?._id === filterProperty;
    
    return matchesSearch && matchesProperty;
  });

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'high':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Behavior Analysis</h1>
          <p className="text-gray-600">Monitor and analyze tenant behavior patterns</p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-200">
          <Download className="h-4 w-4" />
          <span>Export Data</span>
        </button>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search tenants or properties..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={filterProperty}
                onChange={(e) => setFilterProperty(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">All Properties</option>
                {/* In a real app, you'd populate this from properties data */}
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <span>{filteredAnalyses.length} active analyses</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Analyses List */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Tenant Analyses</h3>
            
            <div className="space-y-3">
              {filteredAnalyses.map((analysis) => (
                <div
                  key={analysis._id}
                  onClick={() => setSelectedAnalysis(analysis)}
                  className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 ${
                    selectedAnalysis?._id === analysis._id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      <Users className="h-5 w-5 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">
                        {analysis.tenant?.firstName} {analysis.tenant?.lastName}
                      </h4>
                      <p className="text-sm text-gray-600">{analysis.property?.title}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold text-primary-600">
                      {analysis.aiInsights?.overallBehaviorScore}
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskColor(analysis.aiInsights?.riskLevel)}`}>
                      {analysis.aiInsights?.riskLevel} risk
                    </span>
                  </div>
                  
                  <div className="mt-2 text-xs text-gray-500">
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {new Date(analysis.analysisPeriod?.startDate).toLocaleDateString()} - 
                        {new Date(analysis.analysisPeriod?.endDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {filteredAnalyses.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <BarChart3 className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p>No behavior analyses found</p>
              </div>
            )}
          </div>
        </div>

        {/* Analysis Details */}
        <div className="lg:col-span-3">
          {selectedAnalysis ? (
            <BehaviorReport
              analysis={selectedAnalysis}
              onGenerateReport={generateReport}
            />
          ) : (
            <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-12 text-center">
              <BarChart3 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Tenant Analysis</h3>
              <p className="text-gray-600">Choose a tenant from the list to view their behavior analysis and reports.</p>
            </div>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Analyses</p>
              <p className="text-2xl font-bold text-gray-900">{analyses.length}</p>
            </div>
            <div className="p-3 bg-blue-500 rounded-lg">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Low Risk</p>
              <p className="text-2xl font-bold text-green-600">
                {analyses.filter(a => a.aiInsights?.riskLevel === 'low').length}
              </p>
            </div>
            <div className="p-3 bg-green-500 rounded-lg">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Medium Risk</p>
              <p className="text-2xl font-bold text-yellow-600">
                {analyses.filter(a => a.aiInsights?.riskLevel === 'medium').length}
              </p>
            </div>
            <div className="p-3 bg-yellow-500 rounded-lg">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">High Risk</p>
              <p className="text-2xl font-bold text-red-600">
                {analyses.filter(a => a.aiInsights?.riskLevel === 'high').length}
              </p>
            </div>
            <div className="p-3 bg-red-500 rounded-lg">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BehaviorAnalysis;

