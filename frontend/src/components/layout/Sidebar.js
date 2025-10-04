import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  User, 
  Settings, 
  LogOut, 
  Home, 
  Building2,
  FileText,
  Wrench,
  MessageSquare,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Shield,
  UserCheck,
  Building,
  Users,
  CreditCard,
  TrendingUp
} from 'lucide-react';

const Sidebar = ({ onCollapseChange }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setIsProfileMenuOpen(false);
  };

  const toggleCollapse = () => {
    const newCollapsedState = !isCollapsed;
    setIsCollapsed(newCollapsedState);
    if (onCollapseChange) {
      onCollapseChange(newCollapsedState);
    }
  };

  const toggleProfileMenu = () => {
    setIsProfileMenuOpen(!isProfileMenuOpen);
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const getNavItemClasses = (path) => {
    const baseClasses = isCollapsed 
      ? "flex items-center justify-center p-3 text-sm font-medium rounded-lg transition-all duration-200 group"
      : "flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 group";
    const activeClasses = isActive(path) 
      ? "bg-primary-100 text-primary-700 border-r-2 border-primary-500" 
      : "text-secondary-700 hover:text-primary-600 hover:bg-primary-50";
    
    return `${baseClasses} ${activeClasses}`;
  };

  const getIconClasses = (path) => {
    const baseClasses = isCollapsed 
      ? "h-6 w-6 transition-colors duration-200 flex-shrink-0" 
      : "h-5 w-5 transition-colors duration-200 flex-shrink-0";
    const activeClasses = isActive(path) ? "text-primary-600" : "text-secondary-500 group-hover:text-primary-600";
    
    return `${baseClasses} ${activeClasses}`;
  };

  const navigationItems = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: Home,
      roles: ['landlord', 'tenant', 'admin']
    },
    {
      name: 'Properties',
      href: '/properties',
      icon: Building2,
      roles: ['tenant']
    },
    {
      name: 'My Properties',
      href: '/properties/my',
      icon: Building,
      roles: ['landlord']
    },
    {
      name: 'Maintenance',
      href: '/maintenance',
      icon: Wrench,
      roles: ['landlord', 'tenant']
    },
    {
      name: 'Leases',
      href: '/leases',
      icon: FileText,
      roles: ['landlord', 'tenant']
    },
    {
      name: 'Inquiries',
      href: '/inquiries',
      icon: MessageSquare,
      roles: ['landlord', 'tenant']
    },
    {
      name: 'Payments',
      href: '/payments',
      icon: CreditCard,
      roles: ['tenant']
    }
  ];

  const renterItems = [
    {
      name: 'Screening',
      href: '/screening',
      icon: FileText,
      roles: ['landlord']
    },
    {
      name: 'Tenants',
      href: '/tenants',
      icon: Users,
      roles: ['landlord']
    }
  ];

  const financialItems = [
    {
      name: 'Payments',
      href: '/payments',
      icon: CreditCard,
      roles: ['landlord']
    },
    {
      name: 'Reports',
      href: '/analytics',
      icon: TrendingUp,
      roles: ['landlord']
    }
  ];

  const adminItems = [
    {
      name: 'User Management',
      href: '/admin/users',
      icon: UserCheck,
      roles: ['admin']
    },
    {
      name: 'Property Management',
      href: '/admin/properties',
      icon: Building,
      roles: ['admin']
    },
    {
      name: 'Lease Management',
      href: '/admin/leases',
      icon: FileText,
      roles: ['admin']
    },
    {
      name: 'Maintenance Management',
      href: '/admin/maintenance',
      icon: Wrench,
      roles: ['admin']
    },
    {
      name: 'Rental Inquiry Management',
      href: '/admin/inquiries',
      icon: MessageSquare,
      roles: ['admin']
    },
    {
      name: 'Analytics',
      href: '/analytics',
      icon: BarChart3,
      roles: ['admin']
    }
  ];

  const filteredNavItems = navigationItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  const filteredRenterItems = renterItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  const filteredFinancialItems = financialItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  const filteredAdminItems = adminItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  if (!user) {
    return null;
  }

  return (
    <div className={`fixed left-0 top-0 h-screen bg-white shadow-soft border-r border-gray-100 transition-all duration-300 z-40 ${
      isCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        {isCollapsed ? (
          <button
            onClick={toggleCollapse}
            className="flex items-center justify-center w-full group"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center shadow-soft group-hover:shadow-glow transition-all duration-300">
              <span className="text-white font-bold text-lg">R</span>
            </div>
          </button>
        ) : (
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center shadow-soft group-hover:shadow-glow transition-all duration-300">
                <span className="text-white font-bold text-sm">R</span>
              </div>
              <h1 className="text-lg font-bold text-gradient">RentEase</h1>
            </Link>
            <button
              onClick={toggleCollapse}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
            >
              <ChevronLeft className="h-4 w-4 text-gray-600" />
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-2">
        {/* Main Navigation */}
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={getNavItemClasses(item.href)}
              title={isCollapsed ? item.name : ''}
            >
              {Icon && <Icon className={getIconClasses(item.href)} />}
              {!isCollapsed && (
                <span className="ml-3">{item.name}</span>
              )}
            </Link>
          );
        })}

        {/* RENTERS Section */}
        {filteredRenterItems.length > 0 && (
          <>
            {!isCollapsed && (
              <div className="pt-4 mt-4 border-t border-gray-100">
                <h3 className="px-4 text-xs font-semibold text-primary-600 uppercase tracking-wider">
                  RENTERS
                </h3>
              </div>
            )}
            
            {filteredRenterItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={getNavItemClasses(item.href)}
                  title={isCollapsed ? item.name : ''}
                >
                  {Icon && <Icon className={getIconClasses(item.href)} />}
                  {!isCollapsed && (
                    <span className="ml-3">{item.name}</span>
                  )}
                </Link>
              );
            })}
          </>
        )}

        {/* FINANCIAL Section */}
        {filteredFinancialItems.length > 0 && (
          <>
            {!isCollapsed && (
              <div className="pt-4 mt-4 border-t border-gray-100">
                <h3 className="px-4 text-xs font-semibold text-primary-600 uppercase tracking-wider">
                  FINANCIAL
                </h3>
              </div>
            )}
            
            {filteredFinancialItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={getNavItemClasses(item.href)}
                  title={isCollapsed ? item.name : ''}
                >
                  {Icon && <Icon className={getIconClasses(item.href)} />}
                  {!isCollapsed && (
                    <span className="ml-3">{item.name}</span>
                  )}
                </Link>
              );
            })}
          </>
        )}

        {/* Admin Section */}
        {filteredAdminItems.length > 0 && (
          <>
            {filteredAdminItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={getNavItemClasses(item.href)}
                  title={isCollapsed ? item.name : ''}
                >
                  {Icon && <Icon className={getIconClasses(item.href)} />}
                  {!isCollapsed && (
                    <span className="ml-3">{item.name}</span>
                  )}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* User Profile Section */}
      <div className={`border-t border-gray-100 ${isCollapsed ? 'p-3' : 'p-4'}`}>
        <div className="relative">
          <button
            onClick={toggleProfileMenu}
            className={`flex items-center w-full rounded-lg hover:bg-gray-100 transition-colors duration-200 ${
              isCollapsed ? 'justify-center p-1.5' : 'p-2'
            }`}
            title={isCollapsed ? `${user.firstName} ${user.lastName}` : ''}
          >
            <div className={`bg-primary-100 rounded-lg flex items-center justify-center overflow-hidden ${
              isCollapsed ? 'w-8 h-8' : 'w-8 h-8'
            }`}>
              {user.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={`${user.firstName} ${user.lastName}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className={`text-primary-600 ${
                  isCollapsed ? 'h-4 w-4' : 'h-4 w-4'
                }`} />
              )}
            </div>
            {!isCollapsed && (
              <div className="ml-3 text-left">
                <p className="text-sm font-medium text-gray-900">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-gray-500 capitalize">
                  {user.role}
                </p>
              </div>
            )}
          </button>

          {/* Profile Dropdown */}
          {isProfileMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
              <Link
                to="/profile"
                className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <User className="h-4 w-4 mr-3" />
                Profile
              </Link>
              <Link
                to="/settings"
                className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                onClick={() => setIsProfileMenuOpen(false)}
              >
                <Settings className="h-4 w-4 mr-3" />
                Settings
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 mr-3" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
