import React, { useState } from 'react';
import { 
  User, 
  Home, 
  Calendar, 
  CreditCard, 
  Briefcase, 
  CheckCircle,
  Clock,
  AlertCircle,
  Edit,
  Trophy,
  Award
} from 'lucide-react';
import Button from '../ui/Button';
import eventBus from '../../utils/eventBus';

const ProspectTenantCard = ({ prospect, onUpdateScreening, onProcessProspects }) => {
  const [showScreeningForm, setShowScreeningForm] = useState(false);
  const [screeningData, setScreeningData] = useState({
    creditScore: prospect.screeningResults?.creditScore || '',
    income: prospect.screeningResults?.income || '',
    employmentStatus: prospect.screeningResults?.employmentStatus || '',
    references: prospect.screeningResults?.references || [],
    backgroundCheck: {
      passed: prospect.screeningResults?.backgroundCheck?.passed || false,
      details: prospect.screeningResults?.backgroundCheck?.details || ''
    },
    overallScore: prospect.screeningResults?.overallScore || '',
    notes: prospect.notes || ''
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'prospect':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'screened':
        return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case 'approved':
        return <Award className="h-4 w-4 text-green-500" />;
      case 'rejected':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'prospect':
        return 'bg-yellow-100 text-yellow-800';
      case 'screened':
        return 'bg-blue-100 text-blue-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'prospect':
        return 'Needs Screening';
      case 'screened':
        return 'Screened';
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      default:
        return status;
    }
  };

  const handleScreeningSubmit = (e) => {
    e.preventDefault();
    onUpdateScreening(prospect._id, screeningData);
    
    // Emit event to notify screening dashboard of update
    eventBus.emit('screeningUpdated', { 
      prospectTenantId: prospect._id, 
      propertyId: prospect.property?._id 
    });
    
    setShowScreeningForm(false);
  };

  const calculateOverallScore = () => {
    let score = 0;
    let factors = 0;

    // Credit score (40% weight)
    if (screeningData.creditScore) {
      const creditScore = parseInt(screeningData.creditScore);
      if (creditScore >= 750) score += 40;
      else if (creditScore >= 700) score += 35;
      else if (creditScore >= 650) score += 30;
      else if (creditScore >= 600) score += 20;
      else if (creditScore >= 550) score += 10;
      factors++;
    }

    // Income (30% weight)
    if (screeningData.income) {
      const income = parseFloat(screeningData.income);
      const rentAmount = prospect.property?.rentAmount || 0;
      if (rentAmount > 0) {
        const incomeRatio = income / (rentAmount * 12);
        if (incomeRatio >= 3) score += 30;
        else if (incomeRatio >= 2.5) score += 25;
        else if (incomeRatio >= 2) score += 20;
        else if (incomeRatio >= 1.5) score += 15;
        else score += 10;
        factors++;
      }
    }

    // Employment status (20% weight)
    if (screeningData.employmentStatus) {
      switch (screeningData.employmentStatus) {
        case 'employed':
          score += 20;
          break;
        case 'self_employed':
          score += 15;
          break;
        case 'student':
          score += 10;
          break;
        case 'retired':
          score += 15;
          break;
        case 'unemployed':
          score += 5;
          break;
        default:
          score += 5; // Default score for unknown status
          break;
      }
      factors++;
    }

    // Background check (10% weight)
    if (screeningData.backgroundCheck.passed) {
      score += 10;
      factors++;
    }

    return factors > 0 ? Math.round(score) : 0;
  };

  return (
    <div className="bg-white rounded-lg shadow-soft border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-2">
              {getStatusIcon(prospect.status)}
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(prospect.status)}`}>
                {getStatusLabel(prospect.status)}
              </span>
            </div>
            
            <h3 className="text-lg font-semibold text-gray-900">
              {prospect.tenant?.firstName} {prospect.tenant?.lastName}
            </h3>
            
            <div className="flex items-center text-sm text-gray-600 mt-1">
              <Home className="h-4 w-4 mr-1" />
              <span>{prospect.property?.title}</span>
            </div>
          </div>

          {prospect.status === 'screened' && prospect.screeningResults?.overallScore && (
            <div className="text-right">
              <div className="text-2xl font-bold text-primary-600">
                {prospect.screeningResults.overallScore}
              </div>
              <div className="text-xs text-gray-500">Score</div>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Tenant Info */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center text-sm text-gray-600">
            <User className="h-4 w-4 mr-2" />
            <span>{prospect.tenant?.email}</span>
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="h-4 w-4 mr-2" />
            <span>{new Date(prospect.createdAt).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Screening Results */}
        {prospect.status === 'screened' && prospect.screeningResults && (
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-900">Screening Results</h4>
              {prospect.screeningResults.submittedBy === 'tenant' && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                  From Inquiry
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {prospect.screeningResults.creditScore && (
                <div className="flex items-center">
                  <CreditCard className="h-4 w-4 mr-2 text-gray-500" />
                  <span className="text-gray-600">Credit: </span>
                  <span className="font-medium ml-1">{prospect.screeningResults.creditScore}</span>
                </div>
              )}
              {prospect.screeningResults.income && (
                <div className="flex items-center">
                  <span className="text-gray-600">Income: ₱{prospect.screeningResults.income.toLocaleString()}</span>
                </div>
              )}
              {prospect.screeningResults.employmentStatus && (
                <div className="flex items-center">
                  <Briefcase className="h-4 w-4 mr-2 text-gray-500" />
                  <span className="text-gray-600 capitalize">{prospect.screeningResults.employmentStatus.replace('_', ' ')}</span>
                </div>
              )}
              {prospect.screeningResults.backgroundCheck && (
                <div className="flex items-center">
                  <CheckCircle className={`h-4 w-4 mr-2 ${prospect.screeningResults.backgroundCheck.passed ? 'text-green-500' : 'text-red-500'}`} />
                  <span className="text-gray-600">Background Check</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          {prospect.status === 'prospect' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowScreeningForm(true)}
            >
              <Edit className="h-4 w-4 mr-1" />
              Screen Tenant
            </Button>
          )}

          {prospect.status === 'screened' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowScreeningForm(true)}
            >
              <Edit className="h-4 w-4 mr-1" />
              Update Screening
            </Button>
          )}

          {prospect.status === 'screened' && (
            <Button
              variant="success"
              size="sm"
              onClick={() => onProcessProspects(prospect.property._id)}
            >
              <Trophy className="h-4 w-4 mr-1" />
              Process All Prospects
            </Button>
          )}
        </div>
      </div>

      {/* Screening Form Modal */}
      {showScreeningForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Screening Results</h3>
                <button
                  onClick={() => setShowScreeningForm(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleScreeningSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Credit Score
                    </label>
                    <input
                      type="number"
                      min="300"
                      max="850"
                      value={screeningData.creditScore}
                      onChange={(e) => setScreeningData(prev => ({
                        ...prev,
                        creditScore: e.target.value,
                        overallScore: calculateOverallScore()
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Annual Income (₱)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={screeningData.income}
                      onChange={(e) => setScreeningData(prev => ({
                        ...prev,
                        income: e.target.value,
                        overallScore: calculateOverallScore()
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Employment Status
                  </label>
                  <select
                    value={screeningData.employmentStatus}
                    onChange={(e) => setScreeningData(prev => ({
                      ...prev,
                      employmentStatus: e.target.value,
                      overallScore: calculateOverallScore()
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="">Select status</option>
                    <option value="employed">Employed</option>
                    <option value="self_employed">Self Employed</option>
                    <option value="student">Student</option>
                    <option value="retired">Retired</option>
                    <option value="unemployed">Unemployed</option>
                  </select>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="backgroundCheck"
                    checked={screeningData.backgroundCheck.passed}
                    onChange={(e) => setScreeningData(prev => ({
                      ...prev,
                      backgroundCheck: {
                        ...prev.backgroundCheck,
                        passed: e.target.checked
                      },
                      overallScore: calculateOverallScore()
                    }))}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor="backgroundCheck" className="ml-2 block text-sm text-gray-700">
                    Background check passed
                  </label>
                </div>

                {screeningData.backgroundCheck.passed && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Background Check Details
                    </label>
                    <textarea
                      value={screeningData.backgroundCheck.details}
                      onChange={(e) => setScreeningData(prev => ({
                        ...prev,
                        backgroundCheck: {
                          ...prev.backgroundCheck,
                          details: e.target.value
                        }
                      }))}
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={screeningData.notes}
                    onChange={(e) => setScreeningData(prev => ({
                      ...prev,
                      notes: e.target.value
                    }))}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>

                {calculateOverallScore() > 0 && (
                  <div className="bg-primary-50 p-3 rounded-md">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-primary-700">Overall Score:</span>
                      <span className="text-lg font-bold text-primary-600">
                        {calculateOverallScore()}/100
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowScreeningForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary">
                    Save Screening Results
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProspectTenantCard;
