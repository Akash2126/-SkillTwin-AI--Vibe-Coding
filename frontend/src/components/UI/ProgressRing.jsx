import React, { useEffect, useState } from 'react';

const ProgressRing = ({ score, size = 80, strokeWidth = 8, animate = true }) => {
  const [currentOffset, setCurrentOffset] = useState(0);
  
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const targetOffset = circumference - (score / 100) * circumference;

  useEffect(() => {
    if (animate) {
      const timer = setTimeout(() => {
        setCurrentOffset(targetOffset);
      }, 100);
      return () => clearTimeout(timer);
    } else {
      setCurrentOffset(targetOffset);
    }
  }, [score, targetOffset, animate]);

  // Determine color matching specific score thresholds
  let strokeColor = 'stroke-alert'; // Red-Orange (< 50)
  if (score >= 80) {
    strokeColor = 'stroke-accent'; // Teal (>= 80)
  } else if (score >= 50) {
    strokeColor = 'stroke-primary'; // Purple (50-79)
  }

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        {/* Track circle */}
        <circle
          className="stroke-white/5"
          fill="transparent"
          strokeWidth={strokeWidth}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        {/* Progress circle */}
        <circle
          className={`${strokeColor} transition-all duration-1000 ease-out`}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={animate ? currentOffset : targetOffset}
          strokeLinecap="round"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{ transitionProperty: 'stroke-dashoffset' }}
        />
      </svg>
      {/* Center text */}
      <div className="absolute flex flex-col items-center">
        <span className="text-sm font-bold text-white leading-none">{Math.round(score)}%</span>
        <span className="text-[8px] text-gray-400 font-semibold tracking-wide uppercase mt-0.5">Match</span>
      </div>
    </div>
  );
};

export default ProgressRing;
