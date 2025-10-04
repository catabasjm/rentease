import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { CheckCircle, XCircle, Mail, ArrowLeft } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const VerifyEmail = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      verifyEmail();
    } else {
      setLoading(false);
      setError('No verification token provided');
    }
  }, [token]);

  const verifyEmail = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/auth/verify/${token}`);
      
      if (response.data.status === 'success') {
        setVerified(true);
        toast.success('Email verified successfully!');
      }
    } catch (error) {
      console.error('Verification error:', error);
      setError(error.response?.data?.message || 'Verification failed');
      toast.error(error.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoToLogin = () => {
    navigate('/login');
  };

  const handleGoToDashboard = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="p-8 text-center max-w-md w-full mx-4">
          <LoadingSpinner size="lg" className="mb-4" />
          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            Verifying your email...
          </h2>
          <p className="text-gray-600">
            Please wait while we verify your email address.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Card className="p-8 text-center max-w-md w-full mx-4">
        {verified ? (
          <>
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
            
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Email Verified!
            </h1>
            
            <p className="text-gray-600 mb-8">
              Your email address has been successfully verified. You can now access all features of RentEase.
            </p>
            
            <div className="space-y-3">
              <Button 
                onClick={handleGoToDashboard}
                className="w-full"
                size="lg"
              >
                Go to Dashboard
              </Button>
              
              <Button 
                onClick={handleGoToLogin}
                variant="secondary"
                className="w-full"
                size="lg"
              >
                Sign In
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
            </div>
            
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Verification Failed
            </h1>
            
            <p className="text-gray-600 mb-8">
              {error || 'The verification link is invalid or has expired. Please request a new verification email.'}
            </p>
            
            <div className="space-y-3">
              <Link to="/resend-verification">
                <Button className="w-full" size="lg">
                  <Mail className="h-4 w-4 mr-2" />
                  Resend Verification Email
                </Button>
              </Link>
              
              <Link to="/login">
                <Button variant="secondary" className="w-full" size="lg">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Login
                </Button>
              </Link>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default VerifyEmail;
