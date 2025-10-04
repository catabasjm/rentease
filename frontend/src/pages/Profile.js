import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import axios from 'axios';
import toast from 'react-hot-toast';
import { User, Mail, Phone, MapPin, Calendar, Camera } from 'lucide-react';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    address: {
      street: '',
      city: '',
      barangay: '',
      zipCode: '',
      country: ''
    }
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        dateOfBirth: user.dateOfBirth ? user.dateOfBirth.split('T')[0] : '',
        address: {
          street: user.address?.street || '',
          city: user.address?.city || '',
          barangay: user.address?.barangay || '',
          zipCode: user.address?.zipCode || '6000',
          country: user.address?.country || 'Philippines'
        }
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('address.')) {
      const addressField = name.split('.')[1];
      setProfileData(prev => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value
        }
      }));
    } else {
      setProfileData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!profileData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!profileData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    // Only validate phone for non-admin users
    if (user.role !== 'admin') {
      if (!profileData.phone) {
        newErrors.phone = 'Phone number is required';
      } else if (!/^\+?[\d\s-()]+$/.test(profileData.phone)) {
        newErrors.phone = 'Phone number is invalid';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      // Filter out empty strings before sending
      const dataToSend = {
        firstName: profileData.firstName.trim(),
        lastName: profileData.lastName.trim(),
        ...(user.role !== 'admin' && {
          phone: profileData.phone.trim(),
          dateOfBirth: profileData.dateOfBirth || null,
          address: profileData.address
        })
      };

      const response = await axios.put('/api/users/profile', dataToSend);
      updateUser(response.data.data.user);
      toast.success('Profile updated successfully!');
    } catch (error) {
      console.error('Profile update error:', error);
      const message = error.response?.data?.message || 'Failed to update profile';
      toast.error(message);
      
      // Handle validation errors
      if (error.response?.data?.errors) {
        const validationErrors = {};
        error.response.data.errors.forEach(err => {
          validationErrors[err.path] = err.msg;
        });
        setErrors(validationErrors);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    const formData = new FormData();
    formData.append('profileImage', file);

    try {
      setLoading(true);
      const response = await axios.post('/api/users/profile-image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      updateUser({ profileImage: response.data.data.profileImage });
      toast.success('Profile image updated successfully!');
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update profile image';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
          <p className="text-gray-600 mt-2">Manage your account information and preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Image */}
          <div className="lg:col-span-1">
            <Card>
              <div className="text-center">
                <div className="relative inline-block">
                  <div className="w-32 h-32 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    {user.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt="Profile"
                        className="w-32 h-32 rounded-full object-cover"
                      />
                    ) : (
                      <User className="h-16 w-16 text-gray-400" />
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 bg-primary-600 text-white p-2 rounded-full cursor-pointer hover:bg-primary-700 transition-colors">
                    <Camera className="h-4 w-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {user.firstName} {user.lastName}
                </h2>
                <p className="text-gray-600 capitalize">{user.role}</p>
                <div className="mt-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    user.isVerified 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {user.isVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Profile Form */}
          <div className="lg:col-span-2">
            <Card>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="First name"
                    type="text"
                    name="firstName"
                    value={profileData.firstName}
                    onChange={handleChange}
                    error={errors.firstName}
                    required
                    icon={<User className="h-5 w-5 text-gray-400" />}
                  />

                  <Input
                    label="Last name"
                    type="text"
                    name="lastName"
                    value={profileData.lastName}
                    onChange={handleChange}
                    error={errors.lastName}
                    required
                    icon={<User className="h-5 w-5 text-gray-400" />}
                  />
                </div>

                <Input
                  label="Email address"
                  type="email"
                  name="email"
                  value={profileData.email}
                  disabled
                  icon={<Mail className="h-5 w-5 text-gray-400" />}
                />

                {user.role !== 'admin' && (
                  <>
                    <Input
                      label="Phone number"
                      type="tel"
                      name="phone"
                      value={profileData.phone}
                      onChange={handleChange}
                      error={errors.phone}
                      required
                      icon={<Phone className="h-5 w-5 text-gray-400" />}
                    />

                    <Input
                      label="Date of birth"
                      type="date"
                      name="dateOfBirth"
                      value={profileData.dateOfBirth}
                      onChange={handleChange}
                      icon={<Calendar className="h-5 w-5 text-gray-400" />}
                    />

                    <div>
                      <h3 className="text-lg font-medium text-gray-900 mb-4">Address</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <Input
                            label="Street address"
                            type="text"
                            name="address.street"
                            value={profileData.address.street}
                            onChange={handleChange}
                            icon={<MapPin className="h-5 w-5 text-gray-400" />}
                          />
                        </div>

                        <Input
                          label="Barangay"
                          type="text"
                          name="address.barangay"
                          value={profileData.address.barangay}
                          onChange={handleChange}
                        />

                        <Input
                          label="City"
                          type="text"
                          name="address.city"
                          value={profileData.address.city}
                          onChange={handleChange}
                        />

                        <Input
                          label="ZIP code"
                          type="text"
                          name="address.zipCode"
                          value={profileData.address.zipCode}
                          onChange={handleChange}
                        />

                        <Input
                          label="Country"
                          type="text"
                          name="address.country"
                          value={profileData.address.country}
                          onChange={handleChange}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={loading}
                  >
                    {loading ? 'Updating...' : 'Update Profile'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
