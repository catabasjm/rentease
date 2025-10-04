import React from 'react';

const Input = ({
  label,
  type = 'text',
  name,
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  required = false,
  disabled = false,
  size = 'default',
  icon,
  iconPosition = 'left',
  className = '',
  ...props
}) => {
  const sizeClasses = {
    sm: 'px-3 py-2 text-sm',
    default: 'px-4 py-3 text-base',
    lg: 'px-5 py-4 text-lg',
  };
  
  const iconSizeClasses = {
    sm: 'h-4 w-4',
    default: 'h-5 w-5',
    lg: 'h-6 w-6',
  };
  
  const baseInputClasses = `w-full rounded-xl border bg-white text-secondary-800 placeholder-secondary-400 focus:outline-none focus:ring-4 focus:border-primary-500 transition-all duration-200 ${sizeClasses[size]}`;
  
  const stateClasses = error 
    ? 'border-error-300 focus:ring-error-200 focus:border-error-500' 
    : 'border-secondary-200 focus:ring-primary-200';
  
  const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed bg-gray-50' : '';
  
  const inputClasses = `${baseInputClasses} ${stateClasses} ${disabledClasses}`;
  
  const renderIcon = () => {
    if (!icon) return null;
    
    const iconClasses = `${iconSizeClasses[size]} ${iconPosition === 'left' ? 'ml-3' : 'mr-3'} text-secondary-400`;
    
    return (
      <div className={`absolute inset-y-0 ${iconPosition === 'left' ? 'left-0' : 'right-0'} flex items-center pointer-events-none`}>
        {React.cloneElement(icon, { className: iconClasses })}
      </div>
    );
  };
  
  const hasIcon = icon ? (iconPosition === 'left' ? 'pl-10' : 'pr-10') : '';
  
  return (
    <div className={`form-group ${className}`}>
      {label && (
        <label htmlFor={name} className="form-label">
          {label}
          {required && <span className="text-error-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          type={type}
          id={name}
          name={name}
          value={value || ''}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          className={`${inputClasses} ${hasIcon}`}
          {...props}
        />
        {renderIcon()}
      </div>
      {error && <p className="error-message">{error}</p>}
    </div>
  );
};

export default Input;