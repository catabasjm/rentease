import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Layout from './components/layout/Layout';
import LoadingSpinner from './components/ui/LoadingSpinner';

// Pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyEmail from './pages/auth/VerifyEmail';
import ResendVerification from './pages/auth/ResendVerification';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import PropertyListings from './pages/properties/PropertyListings';
import PropertyDetail from './pages/properties/PropertyDetail';
import MyProperties from './pages/properties/MyProperties';
import CreateProperty from './pages/properties/CreateProperty';
import EditProperty from './pages/properties/EditProperty';
import MyLeases from './pages/leases/MyLeases';
import LeaseDetail from './pages/leases/LeaseDetail';
import CreateLease from './pages/leases/CreateLease';
import MyMaintenance from './pages/maintenance/MyMaintenance';
import MaintenanceDetail from './pages/maintenance/MaintenanceDetail';
import CreateMaintenance from './pages/maintenance/CreateMaintenance';
import MyInquiries from './pages/inquiries/MyInquiries';
import InquiryDetail from './pages/inquiries/InquiryDetail';
import CreateInquiry from './pages/inquiries/CreateInquiry';
import AnalyticsDashboard from './pages/analytics/AnalyticsDashboard';
import ScreeningDashboard from './pages/screening/ScreeningDashboard';
import CreateScreening from './pages/screening/CreateScreening';
import ScreeningDetail from './pages/screening/ScreeningDetail';
import BehaviorAnalysis from './pages/screening/BehaviorAnalysis';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminStats from './pages/admin/AdminStats';
import AdminProperties from './pages/admin/AdminProperties';
import AdminLeases from './pages/admin/AdminLeases';
import AdminMaintenance from './pages/admin/AdminMaintenance';
import AdminInquiries from './pages/admin/AdminInquiries';
import UserDetail from './pages/admin/UserDetail';
import EditUser from './pages/admin/EditUser';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminRoute from './components/auth/AdminRoute';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <Router>
      <Layout>
        <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/properties" element={<PropertyListings />} />
            <Route path="/properties/:id" element={<PropertyDetail />} />
            <Route 
              path="/login" 
              element={user ? <Navigate to="/dashboard" replace /> : <Login />} 
            />
            <Route 
              path="/register" 
              element={user ? <Navigate to="/dashboard" replace /> : <Register />} 
            />
            <Route path="/verify-email/:token" element={<VerifyEmail />} />
            <Route path="/resend-verification" element={<ResendVerification />} />

            {/* Protected Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />
            <Route path="/properties/my" element={
              <ProtectedRoute>
                <MyProperties />
              </ProtectedRoute>
            } />
            <Route path="/properties/create" element={
              <ProtectedRoute>
                <CreateProperty />
              </ProtectedRoute>
            } />
            <Route path="/properties/:id/edit" element={
              <ProtectedRoute>
                <EditProperty />
              </ProtectedRoute>
            } />
            <Route path="/leases" element={
              <ProtectedRoute>
                <MyLeases />
              </ProtectedRoute>
            } />
            <Route path="/leases/:id" element={
              <ProtectedRoute>
                <LeaseDetail />
              </ProtectedRoute>
            } />
            <Route path="/leases/create" element={
              <ProtectedRoute>
                <CreateLease />
              </ProtectedRoute>
            } />
            <Route path="/maintenance" element={
              <ProtectedRoute>
                <MyMaintenance />
              </ProtectedRoute>
            } />
            <Route path="/maintenance/:id" element={
              <ProtectedRoute>
                <MaintenanceDetail />
              </ProtectedRoute>
            } />
            <Route path="/maintenance/create" element={
              <ProtectedRoute>
                <CreateMaintenance />
              </ProtectedRoute>
            } />
              <Route path="/inquiries" element={
                <ProtectedRoute>
                  <MyInquiries />
                </ProtectedRoute>
              } />
              <Route path="/inquiries/:id" element={
                <ProtectedRoute>
                  <InquiryDetail />
                </ProtectedRoute>
              } />
              <Route path="/inquiries/create" element={
                <ProtectedRoute>
                  <CreateInquiry />
                </ProtectedRoute>
              } />
              <Route path="/analytics" element={
                <ProtectedRoute>
                  <AnalyticsDashboard />
                </ProtectedRoute>
              } />
              <Route path="/screening" element={
                <ProtectedRoute>
                  <ScreeningDashboard />
                </ProtectedRoute>
              } />
              <Route path="/screening/create" element={
                <ProtectedRoute>
                  <CreateScreening />
                </ProtectedRoute>
              } />
              <Route path="/screening/:id" element={
                <ProtectedRoute>
                  <ScreeningDetail />
                </ProtectedRoute>
              } />
              <Route path="/screening/behavior-analysis" element={
                <ProtectedRoute>
                  <BehaviorAnalysis />
                </ProtectedRoute>
              } />

              {/* Admin Routes */}
            <Route path="/admin" element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            } />
            <Route path="/admin/users" element={
              <AdminRoute>
                <AdminUsers />
              </AdminRoute>
            } />
            <Route path="/admin/stats" element={
              <AdminRoute>
                <AdminStats />
              </AdminRoute>
            } />
            <Route path="/admin/properties" element={
              <AdminRoute>
                <AdminProperties />
              </AdminRoute>
            } />
            <Route path="/admin/leases" element={
              <AdminRoute>
                <AdminLeases />
              </AdminRoute>
            } />
            <Route path="/admin/maintenance" element={
              <AdminRoute>
                <AdminMaintenance />
              </AdminRoute>
            } />
            <Route path="/admin/inquiries" element={
              <AdminRoute>
                <AdminInquiries />
              </AdminRoute>
            } />
            <Route path="/admin/users/:id" element={
              <AdminRoute>
                <UserDetail />
              </AdminRoute>
            } />
            <Route path="/admin/users/:id/edit" element={
              <AdminRoute>
                <EditUser />
              </AdminRoute>
            } />

            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
