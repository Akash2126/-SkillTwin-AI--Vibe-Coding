import React from 'react';

const GlassCard = ({ children, className = '', onClick, hover = true }) => {
  return (
    <div
      onClick={onClick}
      className={`glass-card p-6 rounded-2xl ${hover ? 'hover:cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

export default GlassCard;
