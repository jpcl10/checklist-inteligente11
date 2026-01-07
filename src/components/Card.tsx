import React from 'react';

export const Card = ({
  children,
  title,
  className = '',
}: {
  children?: React.ReactNode;
  title?: React.ReactNode;
  className?: string;
}) => (
  <div className={`card-glass mb-6 animate-fade-in ${className}`}>
    {title && (
      <h2 className="text-[1.4rem] font-semibold mb-4 text-app-text border-b border-app-border pb-2">
        {title}
      </h2>
    )}
    <div className="text-app-text">{children}</div>
  </div>
);
