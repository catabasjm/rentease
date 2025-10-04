import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { Home as HomeIcon, Users, Shield, Smartphone } from 'lucide-react';

const Home = () => {
  const { user } = useAuth();

  const features = [
    {
      icon: <HomeIcon className="h-8 w-8 text-primary-600" />,
      title: 'Property Management',
      description: 'Easily manage your rental properties with our comprehensive dashboard.'
    },
    {
      icon: <Users className="h-8 w-8 text-primary-600" />,
      title: 'Tenant Communication',
      description: 'Stay connected with your tenants through our built-in messaging system.'
    },
    {
      icon: <Shield className="h-8 w-8 text-primary-600" />,
      title: 'Secure Platform',
      description: 'Your data is protected with enterprise-grade security measures.'
    },
    {
      icon: <Smartphone className="h-8 w-8 text-primary-600" />,
      title: 'Mobile Friendly',
      description: 'Access your account from any device with our responsive design.'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-500 via-primary-600 to-accent-600 text-white overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full">
            <div className="absolute top-20 left-10 w-72 h-72 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-20 right-10 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
          </div>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32">
          <div className="text-center animate-fade-in">
            <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-tight">
              Welcome to <span className="text-white/90">RentEase</span>
            </h1>
            <p className="text-xl md:text-2xl mb-12 text-white/80 max-w-4xl mx-auto leading-relaxed">
              The modern platform for property rental management. Connect landlords and tenants seamlessly with our intuitive, secure, and feature-rich solution.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center animate-slide-up">
              {user ? (
                <Link to="/dashboard">
                  <Button variant="secondary" size="lg" className="shadow-large">
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button variant="secondary" size="lg" className="shadow-large">
                      Get Started Free
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg" className="border-white/30 text-white hover:bg-white hover:text-primary-600">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-secondary-900 mb-6">
              Why Choose <span className="text-gradient">RentEase</span>?
            </h2>
            <p className="text-xl text-secondary-600 max-w-4xl mx-auto leading-relaxed">
              Our platform is designed to make property rental management simple, efficient, and secure for everyone involved.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className="text-center card-hover p-8 animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="flex justify-center mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-accent-100 rounded-2xl flex items-center justify-center">
                    {React.cloneElement(feature.icon, { className: "h-8 w-8 text-primary-600" })}
                  </div>
                </div>
                <h3 className="text-xl font-semibold text-secondary-900 mb-4">
                  {feature.title}
                </h3>
                <p className="text-secondary-600 leading-relaxed">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-br from-secondary-50 to-primary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="animate-fade-in">
            <h2 className="text-4xl md:text-5xl font-bold text-secondary-900 mb-6">
              Ready to Get Started?
            </h2>
            <p className="text-xl text-secondary-600 mb-12 max-w-3xl mx-auto leading-relaxed">
              Join thousands of landlords and tenants who trust RentEase for their rental management needs. Experience the future of property rental today.
            </p>
            {!user && (
              <div className="animate-slide-up">
                <Link to="/register">
                  <Button variant="primary" size="lg" className="shadow-large">
                    Create Your Account
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
