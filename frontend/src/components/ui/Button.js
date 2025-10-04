import React from 'react';

const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  disabled = false, 
  loading = false,
  type = 'button',
  className = '',
  icon,
  iconPosition = 'left',
  onClick,
  ...props 
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 ease-in-out transform focus:outline-none focus:ring-4 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none';
  
  const variantClasses = {
    primary: 'bg-primary-500 hover:bg-primary-600 text-white shadow-soft hover:shadow-medium hover:scale-105 focus:ring-primary-200',
    secondary: 'bg-white hover:bg-gray-50 text-secondary-700 border border-secondary-200 shadow-soft hover:shadow-medium hover:scale-105 focus:ring-secondary-200',
    danger: 'bg-error-500 hover:bg-error-600 text-white shadow-soft hover:shadow-medium hover:scale-105 focus:ring-error-200',
    success: 'bg-success-500 hover:bg-success-600 text-white shadow-soft hover:shadow-medium hover:scale-105 focus:ring-success-200',
    warning: 'bg-warning-500 hover:bg-warning-600 text-white shadow-soft hover:shadow-medium hover:scale-105 focus:ring-warning-200',
    ghost: 'bg-transparent hover:bg-primary-50 text-primary-600 hover:text-primary-700 focus:ring-primary-200',
    outline: 'bg-transparent border-2 border-primary-500 text-primary-600 hover:bg-primary-500 hover:text-white focus:ring-primary-200',
  };
  
  const sizeClasses = {
    xs: 'px-3 py-1.5 text-xs',
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
    xl: 'px-10 py-5 text-xl',
  };

  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;
  
  const renderIcon = () => {
    if (!icon) return null;
    
    const iconClasses = size === 'xs' ? 'h-3 w-3' : 
                       size === 'sm' ? 'h-4 w-4' : 
                       size === 'lg' ? 'h-6 w-6' : 
                       size === 'xl' ? 'h-7 w-7' : 'h-5 w-5';
    
    return (
      <span className={iconPosition === 'left' ? 'mr-2' : 'ml-2'}>
        {React.cloneElement(icon, { className: iconClasses })}
      </span>
    );
  };

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {loading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {!loading && icon && iconPosition === 'left' && renderIcon()}
      {children}
      {!loading && icon && iconPosition === 'right' && renderIcon()}
    </button>
  );
};

export default Button;