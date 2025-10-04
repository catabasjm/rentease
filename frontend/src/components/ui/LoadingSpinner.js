import React from 'react';

const LoadingSpinner = ({ 
  size = 'md', 
  className = '', 
  color = 'primary',
  text = '',
  fullScreen = false 
}) => {
  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12',
    '2xl': 'w-16 h-16',
  };
  
  const colorClasses = {
    primary: 'border-primary-200 border-t-primary-500',
    white: 'border-white/30 border-t-white',
    gray: 'border-gray-200 border-t-gray-500',
  };
  
  const spinner = (
    <div className={`animate-spin rounded-full border-4 ${sizeClasses[size]} ${colorClasses[color]}`}></div>
  );
  
  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="flex flex-col items-center space-y-4">
          {spinner}
          {text && (
            <p className="text-secondary-600 font-medium animate-pulse">{text}</p>
          )}
        </div>
      </div>
    );
  }
  
  return (
    <div className={`flex justify-center items-center ${className}`}>
      <div className="flex flex-col items-center space-y-3">
        {spinner}
        {text && (
          <p className="text-secondary-600 text-sm font-medium animate-pulse">{text}</p>
        )}
      </div>
    </div>
  );
};

export default LoadingSpinner;