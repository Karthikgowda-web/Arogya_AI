import React, { useRef } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function ScanUploadZone({ isLoading, onFileSelect }) {
  const fileInputRef = useRef(null);
  const { t } = useTranslation();

  const handleClick = () => {
    if (!isLoading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (!isLoading && e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  return (
    <div 
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`
        relative w-full border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all p-8
        ${isLoading 
          ? 'border-[#063D28] bg-[#063D28]/5' 
          : 'border-[#E2EDE7] bg-[#F7FAF8] hover:bg-[#E2EDE7]/50 cursor-pointer'
        }
      `}
    >
      <input 
        type="file" 
        id="prescription-upload-input"
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        capture="environment"
        className="hidden" 
      />

      {isLoading ? (
        <div className="flex flex-col items-center gap-4 text-[#063D28] animate-pulse">
          <Loader2 size={40} className="animate-spin" />
          <p className="font-semibold text-[15px]">{t('scan.reading', 'AI is reading your prescription...')}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-full bg-[#063D28]/5 flex items-center justify-center text-[#063D28] mb-3">
            <Camera className="w-6 h-6"/>
          </div>
          <p className="text-[15px] font-semibold text-gray-800">
            {t('scan.tap_camera', 'Tap to open camera')}
          </p>
          <span className="text-[13px] text-gray-400 mt-1">
            {t('scan.upload_subtext', 'or choose from photo gallery')}
          </span>
        </div>
      )}
    </div>
  );
}
