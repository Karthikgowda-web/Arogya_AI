import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Loader2, UploadCloud, Smartphone } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function ScanUploadZone({ isLoading, onFileSelect }) {
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const { t } = useTranslation();

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      // Reset input value so re-selecting the exact same file triggers onChange
      e.target.value = '';
      onFileSelect(selectedFile);
    }
  };

  /**
   * Launch Camera with seamless fallback to Gallery
   */
  const handleCameraClick = (e) => {
    e?.stopPropagation();
    if (isLoading) return;
    try {
      if (cameraInputRef.current) {
        cameraInputRef.current.value = '';
        cameraInputRef.current.click();
      } else {
        handleGalleryClick(e);
      }
    } catch (err) {
      console.warn('[Camera PWA] Direct camera trigger error, falling back to gallery:', err);
      handleGalleryClick(e);
    }
  };

  /**
   * Launch Native Photo Gallery / File Picker
   */
  const handleGalleryClick = (e) => {
    e?.stopPropagation();
    if (isLoading) return;
    try {
      if (galleryInputRef.current) {
        galleryInputRef.current.value = '';
        galleryInputRef.current.click();
      }
    } catch (err) {
      console.error('[Gallery PWA] Failed to open file picker:', err);
    }
  };

  /**
   * Card tap handler: Tries camera first on mobile with fallback
   */
  const handleCardClick = () => {
    if (isLoading) return;
    handleCameraClick();
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoading) setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (!isLoading && e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  return (
    <div 
      onClick={handleCardClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative w-full border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition-all p-6 sm:p-8
        ${isLoading 
          ? 'border-[#063D28] bg-[#063D28]/5 cursor-wait' 
          : isDragActive
          ? 'border-[#1D9E75] bg-[#E1F5EE]/40 scale-[0.99] cursor-copy'
          : 'border-[#D4ECE1] bg-white hover:border-[#1D9E75] hover:bg-[#F7FAF8] cursor-pointer shadow-sm'
        }
      `}
    >
      {/* ── Direct Hardware Camera Input (Environment Back Camera) ── */}
      <input 
        type="file" 
        id="prescription-camera-input"
        ref={cameraInputRef} 
        onChange={handleFileChange} 
        accept="image/*;capture=camera,image/*" 
        capture="environment"
        className="hidden" 
      />

      {/* ── Native Photo Gallery & Document Fallback Input (No Capture Constraint) ── */}
      <input 
        type="file" 
        id="prescription-gallery-input"
        ref={galleryInputRef} 
        onChange={handleFileChange} 
        accept="image/jpeg,image/png,image/webp,image/*,application/pdf"
        className="hidden" 
      />

      {isLoading ? (
        <div className="flex flex-col items-center gap-4 text-[#063D28] py-4 animate-pulse">
          <div className="relative">
            <Loader2 size={44} className="animate-spin text-[#0F6E56]" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Camera size={18} className="text-[#063D28]" />
            </div>
          </div>
          <div className="text-center">
            <p className="font-bold text-[16px] text-[#063D28]">
              {t('scan.reading', 'AI is decoding prescription...')}
            </p>
            <p className="text-xs text-gray-400 mt-1">Analyzing handwriting &amp; verifying medications</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center w-full">
          {/* Main Visual Icon */}
          <div className="w-16 h-16 rounded-2xl bg-[#063D28]/5 border border-[#063D28]/10 flex items-center justify-center text-[#063D28] mb-4 shadow-sm group-hover:scale-105 transition-transform">
            <Camera className="w-7 h-7 text-[#063D28]"/>
          </div>

          <h3 className="text-[16px] font-bold text-gray-900 tracking-tight">
            {t('scan.tap_camera', 'Scan Doctor Prescription')}
          </h3>
          <p className="text-[12px] text-gray-500 max-w-xs mt-1 mb-5 leading-relaxed">
            Take a clear photo with your camera or select an existing prescription from your device gallery.
          </p>

          {/* Dual Action Triggers: Camera & Gallery */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full max-w-xs">
            {/* Primary Action: Direct Camera */}
            <button
              type="button"
              onClick={handleCameraClick}
              className="w-full flex-1 py-2.5 px-4 bg-[#063D28] hover:bg-[#042B1C] active:scale-[0.98] text-white font-semibold text-[13px] rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Camera size={16} />
              <span>Take Photo</span>
            </button>

            {/* Secondary Action: Photo Gallery / File Picker Fallback */}
            <button
              type="button"
              onClick={handleGalleryClick}
              className="w-full flex-1 py-2.5 px-4 bg-gray-50 hover:bg-gray-100 active:scale-[0.98] text-gray-700 border border-gray-200 font-semibold text-[13px] rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <ImageIcon size={16} className="text-[#0F6E56]" />
              <span>Gallery / Files</span>
            </button>
          </div>

          <div className="flex items-center gap-3 mt-4 text-[11px] text-gray-400 font-medium">
            <span>Supports JPG, PNG, WEBP</span>
            <span>·</span>
            <span>Up to 10MB</span>
          </div>
        </div>
      )}
    </div>
  );
}
