import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, ChevronDown, User, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../context/AppContext';
import axios from 'axios';
import { io } from 'socket.io-client';
import { API_BASE_URL, SOCKET_URL } from '../config';

const Header = ({ userName = "Kusum" }) => {
  const { t, i18n } = useTranslation();
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [greeting, setGreeting] = useState('');
  
  const { activeProfileContext } = useAppContext();
  const [notifications, setNotifications] = useState([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem('aarogya_token');
        if (!token) return;
        
        let url = `${API_BASE_URL}/notifications`;
        if (activeProfileContext && activeProfileContext._id) {
           url += `?profileId=${activeProfileContext._id}`;
        }
        
        const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` }});
        setNotifications(res.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchNotifications();

    const socket = io(SOCKET_URL);
    socket.on('new_notification', (notif) => {
        // Simple prepend
        setNotifications(prev => [notif, ...prev]);
    });
    return () => socket.disconnect();
  }, [activeProfileContext]);

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'Hindi' },
    { code: 'kn', name: 'Kannada' }
  ];

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting(t('morning'));
    else if (hour < 17) setGreeting(t('afternoon'));
    else if (hour < 21) setGreeting(t('evening'));
    else setGreeting(t('night'));
  }, [t]);

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    setIsLangOpen(false);
  };

  return (
    <header className="w-full px-6 py-4 flex justify-between items-center bg-brand-cream/80 backdrop-blur-md sticky top-0 z-50 border-b border-brand-blue/10">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-brand-blue flex items-center justify-center text-white shadow-lg">
          <User size={24} />
        </div>
        <div>
          <h2 className="text-brand-blue font-bold text-lg leading-tight">
            {t('greeting', { time: greeting, name: userName })}
          </h2>
          <p className="text-xs text-brand-blue/60 font-medium">Welcome back to Aarogya AI</p>
        </div>
      </div>

      <div className="relative flex items-center gap-3">
        <div className="relative">
          <button 
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-sm border border-brand-blue/10 text-brand-blue hover:bg-brand-blue/5 transition-colors"
          >
            <Bell size={20} />
            {notifications.filter(n => !n.isRead).length > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
            )}
          </button>
          
          <AnimatePresence>
            {isNotifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-2 w-72 max-h-96 overflow-y-auto rounded-2xl bg-white shadow-2xl border border-brand-blue/10 py-2 z-50"
              >
                <div className="px-4 py-2 border-b border-gray-100 flex justify-between items-center">
                  <h3 className="font-bold text-gray-800">Notifications</h3>
                </div>
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-500">No new alerts</div>
                ) : (
                  notifications.map(notif => (
                    <div key={notif._id} className={`p-3 text-sm border-b border-gray-50 flex gap-3 ${notif.type === 'allergy_alert' ? 'bg-red-50/50 border-l-4 border-l-red-500' : 'hover:bg-gray-50'}`}>
                      {notif.type === 'allergy_alert' && <div className="text-red-500 mt-0.5">⚠️</div>}
                      <div>
                        <h4 className={`font-semibold ${notif.type === 'allergy_alert' ? 'text-red-700' : 'text-gray-800'}`}>{notif.title}</h4>
                        <p className="text-gray-600 mt-1">{notif.message}</p>
                        <span className="text-xs text-gray-400 mt-2 block">{new Date(notif.createdAt).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          onClick={() => setIsLangOpen(!isLangOpen)}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-white shadow-sm border border-brand-blue/10 text-brand-blue font-medium hover:bg-brand-blue/5 transition-colors"
        >
          <Globe size={18} />
          <span>{languages.find(l => l.code === i18n.language)?.name || 'Language'}</span>
          <ChevronDown size={16} className={`transition-transform duration-200 ${isLangOpen ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {isLangOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-2 w-48 rounded-2xl bg-white shadow-xl border border-brand-blue/10 overflow-hidden py-1"
            >
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => changeLanguage(lang.code)}
                  className={`w-full text-left px-4 py-3 text-sm font-medium transition-colors hover:bg-brand-blue/5 ${
                    i18n.language === lang.code ? 'text-brand-blue bg-brand-blue/5' : 'text-gray-600'
                  }`}
                >
                  {lang.name}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};

export default Header;
