import React from 'react';

const Card = ({ 
  children, 
  className = '', 
  variant = 'default',
  hover = false,
  padding = 'default',
  ...props 
}) => {
  const baseClasses = 'bg-white rounded-2xl border border-gray-100 transition-all duration-300 ease-in-out';
  
  const variants = {
    default: 'shadow-soft',
    elevated: 'shadow-medium',
    flat: 'shadow-none',
    glass: 'bg-white/80 backdrop-blur-sm border-white/20',
  };
  
  const hoverClasses = hover ? 'hover:shadow-medium hover:-translate-y-1 cursor-pointer' : '';
  
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    default: 'p-6',
    lg: 'p-8',
    xl: 'p-10',
  };
  
  const classes = `${baseClasses} ${variants[variant]} ${hoverClasses} ${paddingClasses[padding]} ${className}`;
  
  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
};

const CardHeader = ({ children, className = '', ...props }) => {
  return (
    <div className={`border-b border-gray-100 pb-6 mb-6 ${className}`} {...props}>
      {children}
    </div>
  );
};

const CardTitle = ({ children, className = '', size = 'lg', ...props }) => {
  const sizeClasses = {
    sm: 'text-lg',
    lg: 'text-xl',
    xl: 'text-2xl',
  };
  
  return (
    <h3 className={`${sizeClasses[size]} font-semibold text-secondary-900 ${className}`} {...props}>
      {children}
    </h3>
  );
};

const CardSubtitle = ({ children, className = '', ...props }) => {
  return (
    <p className={`text-sm text-secondary-600 mt-1 ${className}`} {...props}>
      {children}
    </p>
  );
};

const CardContent = ({ children, className = '', ...props }) => {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
};

const CardFooter = ({ children, className = '', ...props }) => {
  return (
    <div className={`border-t border-gray-100 pt-6 mt-6 ${className}`} {...props}>
      {children}
    </div>
  );
};

Card.Header = CardHeader;
Card.Title = CardTitle;
Card.Subtitle = CardSubtitle;
Card.Content = CardContent;
Card.Footer = CardFooter;

export default Card;