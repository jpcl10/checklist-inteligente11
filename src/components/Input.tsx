import React, { useId } from 'react';

export const Input = ({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  rightElement,
  inputType = 'text',
  leftIcon,
  className = '',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rightElement?: React.ReactNode;
  inputType?: 'text' | 'password';
  variant?: 'light' | 'dark'; // Kept for compatibility but ignored
  leftIcon?: React.ReactNode;
  rounded?: 'sm' | 'md' | 'lg' | 'full'; // Kept for compatibility
  className?: string;
}) => {
  const inputId = useId();
  
  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-1.5">
        <label htmlFor={inputId} className="block text-sm text-app-muted">
          {label}
        </label>
        {rightElement}
      </div>
      
      <div className="relative">
        {leftIcon && (
          <span className={`absolute left-4 text-app-muted ${multiline ? 'top-4' : 'top-1/2 -translate-y-1/2'}`}>
            {leftIcon}
          </span>
        )}
        
        {multiline ? (
          <textarea
            id={inputId}
            className={`input-glass min-h-[100px] ${leftIcon ? 'pl-10' : ''} ${className}`}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
          />
        ) : (
          <input
            id={inputId}
            type={inputType}
            className={`input-glass ${leftIcon ? 'pl-10' : ''} ${className}`}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
          />
        )}
      </div>
    </div>
  );
};
