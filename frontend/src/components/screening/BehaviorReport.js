import React, { useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  BarChart3, 
  Download, 
  Calendar,
  DollarSign,
  MessageSquare,
  Wrench,
  Shield,
  Users
} from 'lucide-react';

const BehaviorReport = ({ analysis, onGenerateReport }) => {
  const [selectedPeriod, setSelectedPeriod] = useState('monthly');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      await onGenerateReport(selectedPeriod);
    } finally {
      setIsGenerating(false);
    }
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'declining':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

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

  return (
    <div className="space-y-6">
      {/* Report Generation Controls */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <BarChart3 className="h-5 w-5 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900">Generate Behavior Report</h3>
          </div>
          <button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-200 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>{isGenerating ? 'Generating...' : 'Generate Report'}</span>
          </button>
        </div>
        
        <div className="flex items-center space-x-4">
          <label className="text-sm font-medium text-gray-700">Report Period:</label>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
            <option value="custom">Custom Period</option>
          </select>
        </div>
      </div>

      {/* Overall Behavior Score */}
      <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Overall Behavior Score</h3>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRiskColor(analysis.aiInsights?.riskLevel)}`}>
            {analysis.aiInsights?.riskLevel || 'medium'} risk
          </span>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="text-4xl font-bold text-primary-600">
            {analysis.aiInsights?.overallBehaviorScore || 0}
          </div>
          <div className="flex-1">
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className={`h-3 rounded-full transition-all duration-300 ${
                  (analysis.aiInsights?.overallBehaviorScore || 0) >= 80 ? 'bg-green-500' :
                  (analysis.aiInsights?.overallBehaviorScore || 0) >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
                style={{ width: `${analysis.aiInsights?.overallBehaviorScore || 0}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-600 mt-1">Based on comprehensive behavior analysis</p>
          </div>
        </div>
      </div>

      {/* Behavior Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Payment Timeliness */}
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center space-x-2 mb-4">
            <DollarSign className="h-5 w-5 text-green-600" />
            <h4 className="font-semibold text-gray-900">Payment Timeliness</h4>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Score</span>
              <span className={`font-bold ${getScoreColor(analysis.behaviorMetrics?.paymentTimeliness?.score)}`}>
                {analysis.behaviorMetrics?.paymentTimeliness?.score || 0}/100
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-green-50 p-2 rounded">
                <div className="font-medium text-green-800">On Time</div>
                <div className="text-green-600">{analysis.behaviorMetrics?.paymentTimeliness?.onTimePayments || 0}</div>
              </div>
              <div className="bg-red-50 p-2 rounded">
                <div className="font-medium text-red-800">Late</div>
                <div className="text-red-600">{analysis.behaviorMetrics?.paymentTimeliness?.latePayments || 0}</div>
              </div>
            </div>
            
            <div className="text-xs text-gray-600">
              Avg Delay: {analysis.behaviorMetrics?.paymentTimeliness?.averageDelayDays || 0} days
            </div>
          </div>
        </div>

        {/* Communication */}
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center space-x-2 mb-4">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            <h4 className="font-semibold text-gray-900">Communication</h4>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Score</span>
              <span className={`font-bold ${getScoreColor(analysis.behaviorMetrics?.communication?.score)}`}>
                {analysis.behaviorMetrics?.communication?.score || 0}/100
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-blue-50 p-2 rounded">
                <div className="font-medium text-blue-800">Response Time</div>
                <div className="text-blue-600">{analysis.behaviorMetrics?.communication?.responseTime || 0}h</div>
              </div>
              <div className="bg-green-50 p-2 rounded">
                <div className="font-medium text-green-800">Quality</div>
                <div className="text-green-600">{analysis.behaviorMetrics?.communication?.responseQuality || 0}/5</div>
              </div>
            </div>
            
            <div className="text-xs text-gray-600">
              Complaints: {analysis.behaviorMetrics?.communication?.complaintCount || 0}
            </div>
          </div>
        </div>

        {/* Property Maintenance */}
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Wrench className="h-5 w-5 text-orange-600" />
            <h4 className="font-semibold text-gray-900">Property Care</h4>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Score</span>
              <span className={`font-bold ${getScoreColor(analysis.behaviorMetrics?.propertyMaintenance?.score)}`}>
                {analysis.behaviorMetrics?.propertyMaintenance?.score || 0}/100
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-orange-50 p-2 rounded">
                <div className="font-medium text-orange-800">Requests</div>
                <div className="text-orange-600">{analysis.behaviorMetrics?.propertyMaintenance?.maintenanceRequests || 0}</div>
              </div>
              <div className="bg-red-50 p-2 rounded">
                <div className="font-medium text-red-800">Emergencies</div>
                <div className="text-red-600">{analysis.behaviorMetrics?.propertyMaintenance?.emergencyRequests || 0}</div>
              </div>
            </div>
            
            <div className="text-xs text-gray-600">
              Care Score: {analysis.behaviorMetrics?.propertyMaintenance?.propertyCareScore || 0}/5
            </div>
          </div>
        </div>

        {/* Compliance */}
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Shield className="h-5 w-5 text-purple-600" />
            <h4 className="font-semibold text-gray-900">Compliance</h4>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Score</span>
              <span className={`font-bold ${getScoreColor(analysis.behaviorMetrics?.compliance?.score)}`}>
                {analysis.behaviorMetrics?.compliance?.score || 0}/100
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-purple-50 p-2 rounded">
                <div className="font-medium text-purple-800">Violations</div>
                <div className="text-purple-600">{analysis.behaviorMetrics?.compliance?.leaseViolations || 0}</div>
              </div>
              <div className="bg-yellow-50 p-2 rounded">
                <div className="font-medium text-yellow-800">Noise</div>
                <div className="text-yellow-600">{analysis.behaviorMetrics?.compliance?.noiseComplaints || 0}</div>
              </div>
            </div>
            
            <div className="text-xs text-gray-600">
              Parking: {analysis.behaviorMetrics?.compliance?.parkingViolations || 0} violations
            </div>
          </div>
        </div>

        {/* Community Interaction */}
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Users className="h-5 w-5 text-indigo-600" />
            <h4 className="font-semibold text-gray-900">Community</h4>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Score</span>
              <span className={`font-bold ${getScoreColor(analysis.behaviorMetrics?.communityInteraction?.score)}`}>
                {analysis.behaviorMetrics?.communityInteraction?.score || 0}/100
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-indigo-50 p-2 rounded">
                <div className="font-medium text-indigo-800">Events</div>
                <div className="text-indigo-600">{analysis.behaviorMetrics?.communityInteraction?.communityEventParticipation || 0}</div>
              </div>
              <div className="bg-green-50 p-2 rounded">
                <div className="font-medium text-green-800">Helpful</div>
                <div className="text-green-600">{analysis.behaviorMetrics?.communityInteraction?.helpfulnessRating || 0}/5</div>
              </div>
            </div>
            
            <div className="text-xs text-gray-600">
              Complaints: {analysis.behaviorMetrics?.communityInteraction?.neighborComplaints || 0}
            </div>
          </div>
        </div>
      </div>

      {/* AI Insights */}
      {analysis.aiInsights && (
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Insights & Trends</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Behavior Trends */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Behavior Trends</h4>
              <div className="space-y-2">
                {analysis.aiInsights.behaviorTrends?.map((trend, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-700 capitalize">{trend.metric}</span>
                    <div className="flex items-center space-x-2">
                      {getTrendIcon(trend.trend)}
                      <span className="text-sm font-medium capitalize">{trend.trend}</span>
                      <span className="text-xs text-gray-500">({trend.confidence}%)</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Predictive Alerts */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Predictive Alerts</h4>
              <div className="space-y-2">
                {analysis.aiInsights.predictiveAlerts?.map((alert, index) => (
                  <div key={index} className={`p-3 rounded-lg border-l-4 ${
                    alert.severity === 'high' ? 'bg-red-50 border-red-500' :
                    alert.severity === 'medium' ? 'bg-yellow-50 border-yellow-500' :
                    'bg-blue-50 border-blue-500'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900">{alert.type}</span>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        alert.severity === 'high' ? 'bg-red-100 text-red-800' :
                        alert.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {alert.severity}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                    {alert.predictedDate && (
                      <p className="text-xs text-gray-500 mt-1">
                        Predicted: {new Date(alert.predictedDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recommendations */}
          {analysis.aiInsights.recommendations?.length > 0 && (
            <div className="mt-6">
              <h4 className="font-medium text-gray-900 mb-3">AI Recommendations</h4>
              <div className="space-y-2">
                {analysis.aiInsights.recommendations.map((recommendation, index) => (
                  <div key={index} className="flex items-start space-x-2 p-3 bg-primary-50 rounded-lg">
                    <div className="w-2 h-2 bg-primary-500 rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-sm text-gray-700">{recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Recent Reports */}
      {analysis.reports?.length > 0 && (
        <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Reports</h3>
          
          <div className="space-y-3">
            {analysis.reports.slice(0, 5).map((report, index) => (
              <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 capitalize">{report.reportType} Report</p>
                    <p className="text-xs text-gray-500">
                      Generated: {new Date(report.generatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <button className="px-3 py-1 bg-primary-600 text-white text-xs rounded hover:bg-primary-700">
                  View
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BehaviorReport;

