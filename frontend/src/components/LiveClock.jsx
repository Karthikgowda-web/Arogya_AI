import React, { useState, useEffect } from 'react';

export default function LiveClock({ fontSize = '14px', className = '' }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Format explicitly to: "DD MMMM YYYY • hh:mm:ss A"
  // e.g., "22 May 2026 • 06:50:45 PM"
  const formattedDate = time.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  
  const formattedTime = time.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  return (
    <div 
      className={className}
      style={{
        fontFamily: "var(--font-display), 'Fraunces', serif",
        fontStyle: 'italic',
        fontWeight: 400,
        color: 'var(--g1)',
        fontSize: fontSize,
      }}
    >
      {`${formattedDate} • ${formattedTime}`}
    </div>
  );
}
