import React from 'react';

const LANGUAGES = [
  { id: 'English', label: 'English', script: 'English' },
  { id: 'Hindi', label: 'Hindi', script: 'हिंदी' },
  { id: 'Tamil', label: 'Tamil', script: 'தமிழ்' },
  { id: 'Telugu', label: 'Telugu', script: 'తెలుగు' },
  { id: 'Kannada', label: 'Kannada', script: 'ಕನ್ನಡ' },
  { id: 'Bengali', label: 'Bengali', script: 'বাংলা' },
  { id: 'Marathi', label: 'Marathi', script: 'मराठी' },
  { id: 'Gujarati', label: 'Gujarati', script: 'ગુજરાતી' },
  { id: 'Malayalam', label: 'Malayalam', script: 'മലയാളം' },
];

export default function LanguageSelectorGrid({ selectedLanguage, onSelectLanguage }) {
  return (
    <div className="mb-6">
      <h3 className="font-semibold text-[var(--text-primary)] text-sm mb-3">Select Output Language</h3>
      <div className="grid grid-cols-3 gap-2">
        {LANGUAGES.map(lang => {
          const isSelected = selectedLanguage === lang.id;
          return (
            <button
              key={lang.id}
              onClick={() => onSelectLanguage(lang.id)}
              className={`
              flex flex-col items-center justify-center p-2 rounded-xl transition-colors border
              ${isSelected 
                ? 'bg-[#1D9E75] border-[#1D9E75] text-white shadow-md' 
                : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
              }
            `}
            >
              <span className={`text-xs font-medium ${isSelected ? 'font-bold' : ''}`}>
                {lang.script}
              </span>
              {lang.label !== lang.script && (
                <span className="text-[9px] opacity-70 mt-0.5">{lang.label}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
