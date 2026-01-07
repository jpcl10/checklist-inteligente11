import React from 'react';

export const Button = ({
  children,
  onClick,
  variant = 'primary',
  disabled = false,
  className = '',
  type = 'button',
}: {
  children?: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
}) => {
  // Map legacy variants to new classes
  const getBtnClass = () => {
    if (variant === 'primary') return 'btn-primary';
    if (variant === 'secondary') return 'btn-secondary';
    if (variant === 'outline') return 'btn-secondary'; // Outline maps to secondary in this design
    if (variant === 'ghost') return 'bg-transparent transition-colors rounded-xl';
    return 'btn-primary';
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      type={type}
      className={`${getBtnClass()} flex items-center justify-center gap-2 ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
};
