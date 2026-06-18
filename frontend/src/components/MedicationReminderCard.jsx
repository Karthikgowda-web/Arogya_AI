import React from 'react';
import { Check, X } from 'lucide-react';

export default function MedicationReminderCard({ 
  name, 
  dosage, 
  time, 
  status, // 'taken', 'pending', 'active', 'missed'
  onMarkTaken,
  onClick
}) {
  const getStatusConfig = () => {
    switch (status) {
      case 'taken':
        return { color: 'bg-[var(--primary)]', text: 'Taken', dot: 'bg-white' };
      case 'missed':
        return { color: 'bg-[var(--danger)]', text: 'Missed', dot: 'bg-white' };
      default:
        return { color: 'bg-[var(--warning)]', text: 'Pending', dot: 'bg-white' };
    }
  };

  const config = getStatusConfig();

  return (
    <div 
      onClick={onClick}
      className="card flex items-center justify-between p-4 mb-3 cursor-pointer hover:bg-slate-50 transition-colors"
    >
      <div className="flex items-center gap-4 pointer-events-none">
        {/* Status Dot */}
        <div className={`w-3 h-3 rounded-full ${status === 'taken' ? 'bg-[var(--primary)]' : status === 'missed' ? 'bg-[var(--danger)]' : 'bg-[var(--warning)]'}`}></div>
        
        {/* Med Info */}
        <div>
          <h4 className="font-semibold text-[var(--text-primary)] text-sm">{name}</h4>
          <p className="text-[var(--text-secondary)] text-xs mt-0.5">{dosage} • {time}</p>
        </div>
      </div>

      {/* Action Button or Status Badge */}
      <div className="flex items-center gap-3">
        {status === 'pending' || status === 'active' ? (
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onMarkTaken();
            }}
            className="w-8 h-8 rounded-full border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors z-10"
          >
            <Check size={16} />
          </button>
        ) : (
          <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold text-white flex items-center gap-1 ${config.color}`}>
            {status === 'taken' ? <Check size={12} /> : <X size={12} />}
            {config.text}
          </div>
        )}
      </div>
    </div>
  );
}
