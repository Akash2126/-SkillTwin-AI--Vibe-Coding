import React from 'react';
import { motion } from 'framer-motion';

const EmptyState = ({ 
  title, 
  message, 
  actionText, 
  onAction,
  icon: Icon
}) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 240, damping: 20 }}
      className="w-full flex flex-col items-center justify-center p-8 text-center glass-card border border-white/5 rounded-3xl max-w-lg mx-auto my-6 space-y-5 bg-black/20"
    >
      {/* Centered SVG Illustration / Icon */}
      <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary-light shadow-[0_0_20px_rgba(83,74,183,0.15)] animate-float">
        {Icon ? (
          <Icon className="w-8 h-8" />
        ) : (
          <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 2 12 22Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12 8V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12 16H12.01" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>

      <div className="space-y-1.5">
        <h3 className="text-md font-bold text-white leading-tight">{title}</h3>
        <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
          {message}
        </p>
      </div>

      {actionText && onAction && (
        <button
          onClick={onAction}
          className="px-5 py-2.5 rounded-xl bg-primary hover:brightness-110 text-white font-bold text-xs shadow-md transition-all active:scale-97 cursor-pointer"
        >
          {actionText}
        </button>
      )}
    </motion.div>
  );
};

export default EmptyState;
