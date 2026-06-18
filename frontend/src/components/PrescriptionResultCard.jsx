import React from 'react';
import { User, Activity, FileText, Pill } from 'lucide-react';
import LiveClock from './LiveClock';

export default function PrescriptionResultCard({ data }) {
  if (!data) return null;

  const { doctorName, doctorDetails, diagnosis, summarySentence, medications = [], medicines = [] } = data;
  const docName = doctorName || doctorDetails || 'Unknown Doctor';
  const medsList = medications.length > 0 ? medications : medicines;

  return (
    <div className="space-y-4">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card p-3 flex flex-col justify-center bg-[var(--primary-light)]/20 border-transparent">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5 mb-1">
            <User size={12} /> Doctor
          </span>
          <span className="text-sm font-semibold text-[var(--primary-dark)] truncate" title={docName}>
            {docName}
          </span>
        </div>
        <div className="card p-3 flex flex-col justify-center bg-[var(--primary-light)]/20 border-transparent">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5 mb-1">
            <Activity size={12} /> Diagnosis
          </span>
          <span className="text-sm font-semibold text-[var(--primary-dark)] truncate" title={diagnosis || 'Not specified'}>
            {diagnosis || 'Not specified'}
          </span>
        </div>
      </div>

      {/* AI Summary */}
      {summarySentence && (
        <div className="card p-4 bg-[var(--bg-main)] border-[var(--primary-light)]">
          <div className="flex items-center gap-2 font-bold text-[10px] uppercase tracking-wider text-[var(--primary)] mb-2">
            <FileText size={14} />
            AI Smart Summary
          </div>
          <p className="text-sm text-[var(--text-primary)] leading-relaxed">
            {summarySentence}
          </p>
        </div>
      )}

      {/* Medication Table */}
      <div className="card p-0 overflow-hidden">
        <div 
          className="p-3 border-b border-[var(--border-color)] bg-[var(--bg-main)]"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}
        >
          <h4 className="font-semibold text-xs uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
            <Pill size={14} /> Prescribed Medications
          </h4>
          <LiveClock fontSize="12px" />
        </div>
        
        {medsList.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
            No medications found.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {medsList.map((med, index) => (
              <div key={index} className="p-3">
                <div className="flex justify-between items-start mb-1">
                  <span className="font-bold text-sm text-[var(--text-primary)]">{med.name}</span>
                  <span className="text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-main)] px-2 py-0.5 rounded-full">
                    {med.duration || '-'}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <span className="text-[10px] text-[var(--text-secondary)] block">Dosage</span>
                    <span className="text-xs font-medium">{med.dosage || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-secondary)] block">Frequency</span>
                    <span className="text-xs font-medium">{med.frequency || '-'}</span>
                  </div>
                </div>
                
                {med.instruction && (
                  <div className="mt-2 pt-2 border-t border-[var(--border-color)]/50">
                    <span className="text-[10px] text-[var(--text-secondary)] block">Instructions</span>
                    <span className="text-xs text-[var(--primary-dark)] font-medium">{med.instruction}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
