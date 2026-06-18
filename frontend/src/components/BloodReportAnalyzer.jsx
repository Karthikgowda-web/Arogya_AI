import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, FileText, Loader2, AlertCircle, Activity, CheckCircle, AlertTriangle, ShieldAlert } from 'lucide-react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from '../config';

export default function BloodReportAnalyzer() {
  const { i18n } = useTranslation();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const analyzeReport = async () => {
    if (!file) return;
    
    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('report', file);

    try {
      const currentLang = i18n.language || 'en';
      const response = await axios.post(`${API_BASE_URL}/blood-report/analyze`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Accept-Language': currentLang
        }
      });
      setResult(response.data.data);
    } catch (err) {
      console.error("Blood Report API Error:", err);
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to analyze the report. Please try uploading a clearer image.');
      }
    } finally {
      setLoading(false);
    }
  };

  const resetAnalyzer = () => {
    setFile(null);
    setResult(null);
    setError(null);
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'normal':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-teal-50 text-teal-700 rounded-full font-medium text-xs border border-teal-100 shadow-sm">
            <CheckCircle size={14} /> Normal
          </div>
        );
      case 'warning':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 rounded-full font-medium text-xs border border-amber-100 shadow-sm">
            <AlertTriangle size={14} /> Warning
          </div>
        );
      case 'critical':
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-700 rounded-full font-medium text-xs border border-rose-100 shadow-sm">
            <ShieldAlert size={14} /> Critical
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-gray-100 text-gray-700 rounded-full font-medium text-xs border border-gray-200">
            Unknown
          </div>
        );
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-6 bg-white min-h-[85vh] rounded-2xl shadow-xl border border-gray-100 mt-6">
      
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-gray-100 pb-5 mb-6">
        <div className="p-3 bg-red-50 text-red-600 rounded-xl">
          <Activity size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 font-fraunces">Blood Report Analysis</h2>
          <p className="text-sm text-gray-500 font-medium mt-1">Upload your clinical lab tests for instant AI evaluation</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        
        {/* State 1: Upload Zone */}
        {!loading && !result && (
          <motion.div 
            key="upload"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="flex flex-col items-center justify-center py-16"
          >
            <div className="w-full max-w-md relative">
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center text-center transition-all ${
                file ? 'border-teal-400 bg-teal-50' : 'border-gray-300 bg-slate-50 hover:border-teal-400 hover:bg-slate-100'
              }`}>
                {file ? (
                  <>
                    <FileText size={48} className="text-teal-600 mb-4" />
                    <p className="text-base font-bold text-teal-900">{file.name}</p>
                    <p className="text-sm text-teal-600 mt-1">Ready for analysis</p>
                  </>
                ) : (
                  <>
                    <UploadCloud size={48} className="text-gray-400 mb-4" />
                    <p className="text-base font-bold text-gray-900">Tap to upload laboratory report</p>
                    <p className="text-sm text-gray-500 mt-2">JPEG, PNG, WEBP (Max 10MB)</p>
                  </>
                )}
              </div>
            </div>

            {error && (
              <div className="mt-6 flex items-center gap-2 text-rose-600 bg-rose-50 px-4 py-3 rounded-lg border border-rose-100 text-sm font-medium">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <button 
              onClick={analyzeReport}
              disabled={!file}
              className="mt-8 px-8 py-4 bg-[#0A4D3C] hover:bg-[#0D1F1A] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
            >
              Analyze Biomarkers
            </button>
          </motion.div>
        )}

        {/* State 2: Processing */}
        {loading && (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="relative mb-8">
              <div className="w-20 h-20 border-4 border-slate-100 rounded-full"></div>
              <div className="w-20 h-20 border-4 border-red-500 rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
              <Activity className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-red-500" size={24} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Analyzing Lab Data</h3>
            <p className="text-slate-500 font-medium max-w-sm animate-pulse">AI is evaluating your biochemical biomarker metrics...</p>
          </motion.div>
        )}

        {/* State 3: Results Dashboard */}
        {!loading && result && (
          <motion.div 
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 pb-10"
          >
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-8 shadow-sm">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Clinical Summary</h3>
              <p className="text-lg text-slate-800 font-medium leading-relaxed">{result.summary}</p>
            </div>

            <div className="flex items-center justify-between px-2 mb-2">
              <h3 className="font-bold text-gray-900 text-lg">Biomarker Breakdown</h3>
              <button onClick={resetAnalyzer} className="text-sm font-semibold text-[#1D9E75] hover:underline">
                Upload New Report
              </button>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
              {result.analysis && result.analysis.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {result.analysis.map((item, idx) => (
                    <div key={idx} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-slate-50 transition-colors">
                      
                      {/* Left: Test Name */}
                      <div className="w-full sm:w-1/3 mb-3 sm:mb-0">
                        <p className="text-base font-bold text-black">{item.biomarker}</p>
                        <p className="text-xs text-slate-500 font-medium mt-1">{item.explanation}</p>
                      </div>

                      {/* Center: Score */}
                      <div className="w-full sm:w-1/3 flex items-center sm:justify-center mb-3 sm:mb-0">
                        <div className="bg-slate-100 px-4 py-2 rounded-lg border border-slate-200 inline-block text-center">
                          <span className="text-lg font-bold text-slate-800">{item.value}</span>
                          <span className="text-xs font-bold text-slate-500 ml-1 uppercase">{item.unit}</span>
                        </div>
                      </div>

                      {/* Right: Badge */}
                      <div className="w-full sm:w-1/3 flex justify-start sm:justify-end">
                        {getStatusBadge(item.status)}
                      </div>

                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center text-slate-500">No biomarkers detected in this image.</div>
              )}
            </div>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
