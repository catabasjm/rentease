import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Play, 
  CheckCircle, 
  XCircle, 
  Download, 
  FileText,
  User,
  Building,
  Calendar,
  DollarSign,
  CreditCard,
  Shield,
  TrendingUp,
  AlertTriangle,
  Clock
} from 'lucide-react';

const ScreeningDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [screening, setScreening] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningScreening, setRunningScreening] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    fetchScreening();
  }, [id]);

  const fetchScreening = async () => {
    try {
      const response = await fetch(`/api/screening/${id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setScreening(data);
      } else {
        navigate('/screening');
      }
    } catch (error) {
      console.error('Error fetching screening:', error);
      navigate('/screening');
    } finally {
      setLoading(false);
    }
  };

  const runScreening = async () => {
    setRunningScreening(true);
    try {
      const response = await fetch(`/api/screening/${id}/run-screening`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setScreening(data.screening);
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to run screening');
      }
    } catch (error) {
      console.error('Error running screening:', error);
      alert('Failed to run screening');
    } finally {
      setRunningScreening(false);
    }
  };

  const updateStatus = async (status) => {
    setUpdatingStatus(true);
    try {
      const response = await fetch(`/api/screening/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        const data = await response.json();
        setScreening(data.screening);
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    } finally {
      setUpdatingStatus(false);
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

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!screening) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Screening not found</h3>
        <p className="text-gray-600">The screening you're looking for doesn't exist.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Screening Details</h1>
            <p className="text-gray-600">
              {screening.tenant?.firstName} {screening.tenant?.lastName} - {screening.property?.title}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(screening.status)}`}>
            {screening.status.replace('_', ' ')}
          </span>
          
          {screening.status === 'pending' && (
            <button
              onClick={runScreening}
              disabled={runningScreening}
              className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-200 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              <span>{runningScreening ? 'Running...' : 'Run Screening'}</span>
            </button>
          )}
          
          {screening.status === 'completed' && (
            <div className="flex space-x-2">
              <button
                onClick={() => updateStatus('approved')}
                disabled={updatingStatus}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200 disabled:opacity-50"
              >
                <CheckCircle className="h-4 w-4" />
                <span>Approve</span>
              </button>
              <button
                onClick={() => updateStatus('rejected')}
                disabled={updatingStatus}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200 disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" />
                <span>Reject</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Personal Information */}
          <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
            <div className="flex items-center space-x-2 mb-4">
              <User className="h-5 w-5 text-primary-600" />
              <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Full Name</label>
                <p className="text-gray-900">{screening.screeningData?.personalInfo?.fullName}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <p className="text-gray-900">{screening.screeningData?.personalInfo?.email}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <p className="text-gray-900">{screening.screeningData?.personalInfo?.phone}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                <p className="text-gray-900">
                  {screening.screeningData?.personalInfo?.dateOfBirth ? 
                    formatDate(screening.screeningData.personalInfo.dateOfBirth) : 'N/A'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">SSN</label>
                <p className="text-gray-900">
                  {screening.screeningData?.personalInfo?.ssn ? 
                    `***-**-${screening.screeningData.personalInfo.ssn.slice(-4)}` : 'N/A'}
                </p>
              </div>
            </div>

            {screening.screeningData?.personalInfo?.address && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                <p className="text-gray-900">
                  {screening.screeningData.personalInfo.address.street}<br />
                  {screening.screeningData.personalInfo.address.city}, {screening.screeningData.personalInfo.address.state} {screening.screeningData.personalInfo.address.zipCode}
                </p>
              </div>
            )}
          </div>

          {/* Employment Information */}
          {screening.screeningData?.employmentInfo && (
            <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Building className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-gray-900">Employment Information</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Employer</label>
                  <p className="text-gray-900">{screening.screeningData.employmentInfo.employer || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Position</label>
                  <p className="text-gray-900">{screening.screeningData.employmentInfo.position || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Salary</label>
                  <p className="text-gray-900">
                    {screening.screeningData.employmentInfo.salary ? 
                      `$${screening.screeningData.employmentInfo.salary.toLocaleString()}` : 'N/A'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Employment Start Date</label>
                  <p className="text-gray-900">
                    {screening.screeningData.employmentInfo.employmentStartDate ? 
                      formatDate(screening.screeningData.employmentInfo.employmentStartDate) : 'N/A'}
                  </p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Employer Contact</label>
                  <p className="text-gray-900">{screening.screeningData.employmentInfo.employerContact || 'N/A'}</p>
                </div>
              </div>
            </div>
          )}

          {/* Financial Information */}
          {screening.screeningData?.financialInfo && (
            <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
              <div className="flex items-center space-x-2 mb-4">
                <CreditCard className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-gray-900">Financial Information</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Annual Income</label>
                  <p className="text-gray-900">
                    {screening.screeningData.financialInfo.annualIncome ? 
                      `$${screening.screeningData.financialInfo.annualIncome.toLocaleString()}` : 'N/A'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Credit Score</label>
                  <p className="text-gray-900">{screening.screeningData.financialInfo.creditScore || 'N/A'}</p>
                </div>
              </div>

              {/* Bank References */}
              {screening.screeningData.financialInfo.bankReferences?.length > 0 && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Bank References</label>
                  <ul className="space-y-1">
                    {screening.screeningData.financialInfo.bankReferences.map((ref, index) => (
                      <li key={index} className="text-gray-900">{ref}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Previous Landlord References */}
              {screening.screeningData.financialInfo.previousLandlordReferences?.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Previous Landlord References</label>
                  <div className="space-y-4">
                    {screening.screeningData.financialInfo.previousLandlordReferences.map((ref, index) => (
                      <div key={index} className="bg-gray-50 rounded-lg p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Landlord</label>
                            <p className="text-gray-900">{ref.name}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Property</label>
                            <p className="text-gray-900">{ref.property}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Rent Amount</label>
                            <p className="text-gray-900">
                              {ref.rentAmount ? `$${ref.rentAmount.toLocaleString()}` : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Contact</label>
                            <p className="text-gray-900">{ref.phone} • {ref.email}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Documents */}
          {screening.documents?.length > 0 && (
            <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
              <div className="flex items-center space-x-2 mb-4">
                <FileText className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-gray-900">Documents</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {screening.documents.map((doc, index) => (
                  <div key={index} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                    <FileText className="h-8 w-8 text-gray-500" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(doc.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button className="p-1 hover:bg-gray-100 rounded">
                      <Download className="h-4 w-4 text-gray-500" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Screening Results */}
          {screening.screeningResults && (
            <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Screening Results</h3>
              
              <div className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary-600 mb-2">
                    {screening.screeningResults.overallScore}/100
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                    <div 
                      className={`h-3 rounded-full transition-all duration-300 ${
                        screening.screeningResults.overallScore >= 80 ? 'bg-green-500' :
                        screening.screeningResults.overallScore >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${screening.screeningResults.overallScore}%` }}
                    ></div>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskColor(screening.screeningResults.riskLevel)}`}>
                    {screening.screeningResults.riskLevel} risk
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Credit Score</span>
                    <span className="font-medium">{screening.screeningResults.creditScore}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Income to Rent Ratio</span>
                    <span className="font-medium">{screening.screeningResults.incomeToRentRatio?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Employment Stability</span>
                    <span className="font-medium">{screening.screeningResults.employmentStability?.toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Reference Score</span>
                    <span className="font-medium">{screening.screeningResults.referenceScore}%</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm font-medium text-gray-700">Verification Status</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Identity Verified</span>
                      {screening.screeningResults.identityVerified ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Background Check</span>
                      {screening.screeningResults.backgroundCheckPassed ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Analysis */}
          {screening.aiAnalysis && (
            <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Shield className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-gray-900">AI Analysis</h3>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Confidence Score</span>
                  <span className="font-medium">{screening.aiAnalysis.confidenceScore}%</span>
                </div>
                
                <div>
                  <span className="text-sm font-medium text-gray-700 block mb-2">Recommendation</span>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    screening.aiAnalysis.automatedRecommendation === 'approve' ? 'bg-green-100 text-green-800' :
                    screening.aiAnalysis.automatedRecommendation === 'reject' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {screening.aiAnalysis.automatedRecommendation.replace('_', ' ')}
                  </span>
                </div>

                {screening.aiAnalysis.behaviorPatterns?.length > 0 && (
                  <div>
                    <span className="text-sm font-medium text-gray-700 block mb-2">Behavior Patterns</span>
                    <ul className="space-y-1">
                      {screening.aiAnalysis.behaviorPatterns.map((pattern, index) => (
                        <li key={index} className="text-sm text-gray-600">• {pattern}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {screening.aiAnalysis.riskFactors?.length > 0 && (
                  <div>
                    <span className="text-sm font-medium text-gray-700 block mb-2">Risk Factors</span>
                    <ul className="space-y-1">
                      {screening.aiAnalysis.riskFactors.map((factor, index) => (
                        <li key={index} className="text-sm text-red-600">• {factor}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {screening.aiAnalysis.positiveIndicators?.length > 0 && (
                  <div>
                    <span className="text-sm font-medium text-gray-700 block mb-2">Positive Indicators</span>
                    <ul className="space-y-1">
                      {screening.aiAnalysis.positiveIndicators.map((indicator, index) => (
                        <li key={index} className="text-sm text-green-600">• {indicator}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {screening.screeningResults?.recommendations?.length > 0 && (
            <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
              <div className="flex items-center space-x-2 mb-4">
                <AlertTriangle className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-gray-900">Recommendations</h3>
              </div>
              
              <div className="space-y-3">
                {screening.screeningResults.recommendations.map((recommendation, index) => (
                  <div key={index} className="flex items-start space-x-2 p-3 bg-yellow-50 rounded-lg">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-700">{recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Screening Information */}
          <div className="bg-white rounded-lg shadow-soft border border-gray-100 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Screening Information</h3>
            
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-sm">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-gray-600">Created:</span>
                <span className="text-gray-900">{formatDate(screening.createdAt)}</span>
              </div>
              
              {screening.completedAt && (
                <div className="flex items-center space-x-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-gray-500" />
                  <span className="text-gray-600">Completed:</span>
                  <span className="text-gray-900">{formatDate(screening.completedAt)}</span>
                </div>
              )}
              
              <div className="flex items-center space-x-2 text-sm">
                <Building className="h-4 w-4 text-gray-500" />
                <span className="text-gray-600">Property:</span>
                <span className="text-gray-900">{screening.property?.title}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScreeningDetail;

