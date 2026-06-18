import React from 'react';
import { Pill } from 'lucide-react';

export default function HealthTimelineItem({ date, doctorName, diagnosis, medicationCount, onClick }) {
  // Format date if needed, assuming ISO string or timestamp
  const formattedDate = new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="relative flex gap-4 w-full">
      {/* Vertical Line Connector & Date */}
      <div className="flex flex-col items-center min-w-[60px] shrink-0 pt-2">
        <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-tight text-center">
          {formattedDate.split(',')[0]} {/* e.g. "Oct 24" */}
          <br/>
          {formattedDate.split(',')[1]} {/* e.g. "2023" */}
        </span>
        <div className="w-[2px] h-full bg-[var(--border-color)] mt-2 rounded-full flex-grow"></div>
        {/* Timeline dot */}
        <div className="absolute top-[10px] left-[70px] w-3 h-3 rounded-full bg-[var(--primary)] border-2 border-[var(--surface)] z-10 transform -translate-x-1/2"></div>
      </div>

      {/* Card Content */}
      <div 
        onClick={onClick}
        className="card w-full mb-6 p-4 ml-2 hover:bg-[var(--bg-main)] transition-colors cursor-pointer border-l-2 border-l-[var(--primary)]"
      >
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-bold text-[var(--text-primary)] text-sm line-clamp-1">{diagnosis || 'General Checkup'}</h4>
        </div>
        
        <p className="text-[var(--text-secondary)] text-xs mb-3 font-medium">
          Dr. {doctorName || 'Unknown'}
        </p>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--primary-light)] text-[var(--primary-dark)] rounded-full text-[10px] font-bold">
          <Pill size={12} />
          {medicationCount} {medicationCount === 1 ? 'Medication' : 'Medications'}
        </div>
      </div>
    </div>
  );
}
