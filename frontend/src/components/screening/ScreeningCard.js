import React from 'react';
import { Link } from 'react-router-dom';
import { 
  User, 
  Building, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  FileText,
  TrendingUp,
  Shield
} from 'lucide-react';

const ScreeningCard = ({ screening, onStatusUpdate }) => {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'in_progress':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRiskLevelColor = (riskLevel) => {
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

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6 hover:shadow-md transition-shadow duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
            <User className="h-6 w-6 text-primary-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {screening.tenant?.firstName} {screening.tenant?.lastName}
            </h3>
            <p className="text-sm text-gray-600">{screening.tenant?.email}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {getStatusIcon(screening.status)}
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(screening.status)}`}>
            {screening.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <Building className="h-4 w-4" />
          <span>{screening.property?.title}</span>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <Calendar className="h-4 w-4" />
          <span>Screened: {formatDate(screening.screeningDate)}</span>
        </div>
      </div>

      {screening.screeningResults && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Overall Score</span>
            <div className="flex items-center space-x-2">
              <span className="text-lg font-bold text-primary-600">
                {screening.screeningResults.overallScore}/100
              </span>
              {screening.screeningResults.riskLevel && (
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskLevelColor(screening.screeningResults.riskLevel)}`}>
                  {screening.screeningResults.riskLevel} risk
                </span>
              )}
            </div>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                screening.screeningResults.overallScore >= 80 ? 'bg-green-500' :
                screening.screeningResults.overallScore >= 60 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${screening.screeningResults.overallScore}%` }}
            ></div>
          </div>
        </div>
      )}

      {screening.aiAnalysis && (
        <div className="mb-4">
          <div className="flex items-center space-x-2 mb-2">
            <Shield className="h-4 w-4 text-blue-500" />
            <span className="text-sm font-medium text-gray-700">AI Analysis</span>
          </div>
          <div className="flex items-center space-x-4 text-xs text-gray-600">
            <span>Confidence: {screening.aiAnalysis.confidenceScore}%</span>
            <span className={`px-2 py-1 rounded-full ${
              screening.aiAnalysis.automatedRecommendation === 'approve' ? 'bg-green-100 text-green-800' :
              screening.aiAnalysis.automatedRecommendation === 'reject' ? 'bg-red-100 text-red-800' :
              'bg-yellow-100 text-yellow-800'
            }`}>
              {screening.aiAnalysis.automatedRecommendation.replace('_', ' ')}
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 text-sm text-gray-500">
          <div className="flex items-center space-x-1">
            <FileText className="h-4 w-4" />
            <span>{screening.documents?.length || 0} docs</span>
          </div>
          {screening.screeningResults && (
            <div className="flex items-center space-x-1">
              <TrendingUp className="h-4 w-4" />
              <span>Score: {screening.screeningResults.overallScore}</span>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <Link
            to={`/screening/${screening._id}`}
            className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors duration-200"
          >
            View Details
          </Link>
          
          {screening.status === 'completed' && (
            <div className="flex space-x-1">
              <button
                onClick={() => onStatusUpdate(screening._id, 'approved')}
                className="px-3 py-1 bg-green-600 text-white text-xs font-medium rounded hover:bg-green-700 transition-colors duration-200"
              >
                Approve
              </button>
              <button
                onClick={() => onStatusUpdate(screening._id, 'rejected')}
                className="px-3 py-1 bg-red-600 text-white text-xs font-medium rounded hover:bg-red-700 transition-colors duration-200"
              >
                Reject
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScreeningCard;

