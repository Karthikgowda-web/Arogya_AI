import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, Camera, Pill, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import SymptomModal from './SymptomModal';
import PrescriptionModal from './PrescriptionModal';
import HistoryModal from './HistoryModal';
import ScheduleModal from './ScheduleModal';

const QuickActions = () => {
  const { t } = useTranslation();
  const [isSymptomModalOpen, setIsSymptomModalOpen] = useState(false);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  const actions = [
    {
      id: 'speak',
      title: t('speak_symptoms'),
      icon: <Mic size={28} />,
      color: 'bg-brand-blue',
      textColor: 'text-white',
      delay: 0.1,
      onClick: () => setIsSymptomModalOpen(true)
    },
    {
      id: 'scan',
      title: t('scan_prescription'),
      icon: <Camera size={28} />,
      color: 'bg-brand-blue',
      textColor: 'text-white',
      delay: 0.2,
      onClick: () => setIsPrescriptionModalOpen(true)
    },
    {
      id: 'medicines',
      title: t('view_medicines'),
      icon: <Pill size={28} />,
      color: 'bg-brand-blue',
      textColor: 'text-white',
      delay: 0.3,
      onClick: () => setIsScheduleModalOpen(true)
    },
    {
      id: 'history',
      title: t('medical_history'),
      icon: <FileText size={28} />,
      color: 'bg-brand-sage',
      textColor: 'text-white',
      delay: 0.4,
      onClick: () => setIsHistoryModalOpen(true)
    }
  ];

  return (
    <div className="px-6 py-8">
      <h3 className="text-brand-blue font-bold text-xl mb-6 ml-1">Quick Actions</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {actions.map((action) => (
          <motion.div
            key={action.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: action.delay }}
            whileHover={{ y: -5, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={action.onClick}
            className={`action-card cursor-pointer rounded-3xl p-6 flex flex-col items-center justify-center text-center gap-4 ${action.color} ${action.textColor} shadow-lg shadow-brand-blue/5`}
          >
            <div className="p-4 rounded-2xl bg-white/20 backdrop-blur-sm">
              {action.icon}
            </div>
            <span className="font-bold text-sm tracking-tight leading-snug">
              {action.title}
            </span>
          </motion.div>
        ))}
      </div>

      <SymptomModal 
        isOpen={isSymptomModalOpen} 
        onClose={() => setIsSymptomModalOpen(false)} 
      />

      <PrescriptionModal
        isOpen={isPrescriptionModalOpen}
        onClose={() => setIsPrescriptionModalOpen(false)}
      />

      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
      />

      <ScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
      />
    </div>
  );
};

export default QuickActions;
