import React from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Home,
  Users,
  FileText,
  Wrench,
  MessageSquare,
  Calendar,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

const MetricCard = ({ 
  title, 
  value, 
  change, 
  changeType = 'neutral', 
  icon, 
  color = 'blue',
  format = 'number',
  subtitle,
  className = ''
}) => {
  const getIcon = () => {
    if (icon) return icon;
    
    // Default icons based on title
    const titleLower = title.toLowerCase();
    if (titleLower.includes('property') || titleLower.includes('home')) return <Home className="h-6 w-6" />;
    if (titleLower.includes('user') || titleLower.includes('tenant') || titleLower.includes('landlord')) return <Users className="h-6 w-6" />;
    if (titleLower.includes('lease') || titleLower.includes('agreement')) return <FileText className="h-6 w-6" />;
    if (titleLower.includes('maintenance') || titleLower.includes('repair')) return <Wrench className="h-6 w-6" />;
    if (titleLower.includes('inquiry') || titleLower.includes('message')) return <MessageSquare className="h-6 w-6" />;
    if (titleLower.includes('revenue') || titleLower.includes('rent') || titleLower.includes('income')) return <span className="text-2xl">₱</span>;
    if (titleLower.includes('date') || titleLower.includes('time') || titleLower.includes('schedule')) return <Calendar className="h-6 w-6" />;
    if (titleLower.includes('urgent') || titleLower.includes('alert')) return <AlertTriangle className="h-6 w-6" />;
    if (titleLower.includes('complete') || titleLower.includes('success')) return <CheckCircle className="h-6 w-6" />;
    
    return <TrendingUp className="h-6 w-6" />;
  };

  const getColorClasses = () => {
    const colorMap = {
      blue: {
        bg: 'bg-blue-50',
        icon: 'text-blue-600',
        text: 'text-blue-600',
        border: 'border-blue-200'
      },
      green: {
        bg: 'bg-green-50',
        icon: 'text-green-600',
        text: 'text-green-600',
        border: 'border-green-200'
      },
      yellow: {
        bg: 'bg-yellow-50',
        icon: 'text-yellow-600',
        text: 'text-yellow-600',
        border: 'border-yellow-200'
      },
      red: {
        bg: 'bg-red-50',
        icon: 'text-red-600',
        text: 'text-red-600',
        border: 'border-red-200'
      },
      purple: {
        bg: 'bg-purple-50',
        icon: 'text-purple-600',
        text: 'text-purple-600',
        border: 'border-purple-200'
      },
      gray: {
        bg: 'bg-gray-50',
        icon: 'text-gray-600',
        text: 'text-gray-600',
        border: 'border-gray-200'
      }
    };
    
    return colorMap[color] || colorMap.blue;
  };

  const formatValue = (val) => {
    if (val === null || val === undefined) return '0';
    
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'PHP',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }).format(val);
      case 'percentage':
        return `${val}%`;
      case 'decimal':
        return val.toFixed(2);
      case 'number':
      default:
        return new Intl.NumberFormat('en-US').format(val);
    }
  };

  const getChangeIcon = () => {
    switch (changeType) {
      case 'increase':
        return <TrendingUp className="h-4 w-4" />;
      case 'decrease':
        return <TrendingDown className="h-4 w-4" />;
      case 'neutral':
      default:
        return <Minus className="h-4 w-4" />;
    }
  };

  const getChangeColor = () => {
    switch (changeType) {
      case 'increase':
        return 'text-green-600';
      case 'decrease':
        return 'text-red-600';
      case 'neutral':
      default:
        return 'text-gray-600';
    }
  };

  const colors = getColorClasses();

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${colors.border} p-6 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className={`text-2xl font-bold ${colors.text}`}>
            {formatValue(value)}
          </p>
          {subtitle && (
            <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
          )}
        </div>
        
        <div className={`p-3 rounded-lg ${colors.bg}`}>
          <div className={colors.icon}>
            {getIcon()}
          </div>
        </div>
      </div>
      
      {change !== undefined && change !== null && (
        <div className="mt-4 flex items-center">
          <div className={`flex items-center ${getChangeColor()}`}>
            {getChangeIcon()}
            <span className="ml-1 text-sm font-medium">
              {Math.abs(change)}%
            </span>
          </div>
          <span className="ml-2 text-sm text-gray-500">vs last period</span>
        </div>
      )}
    </div>
  );
};

export default MetricCard;
