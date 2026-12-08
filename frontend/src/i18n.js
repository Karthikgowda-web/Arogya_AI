import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      // Greeting
      greeting: "Good {{time}}, {{name}}",
      morning: "Morning",
      afternoon: "Afternoon",
      evening: "Evening",
      night: "Night",
      // Dashboard
      welcome: "Welcome Back",
      medications: "Medications",
      dueToday: "Due Today",
      pastScans: "Past Scans",
      schedule: "Today's Schedule",
      viewAll: "View All",
      quickActions: "Quick Actions",
      // Actions
      scan_prescription: "Scan Prescription",
      speak_symptoms: "Speak Symptoms",
      view_medicines: "View Medicines",
      medical_history: "Medical History",
      symptomChecker: "Symptom Checker",
      drugInteractions: "Drug Interactions",
      askArogya: "Ask Arogya AI",
      bloodReport: "Blood Report Analysis",
      // Language names
      languages: {
        en: "English",
        hi: "Hindi",
        kn: "Kannada"
      },
      dashboard: {
        good_morning: "GOOD MORNING",
        good_afternoon: "GOOD AFTERNOON",
        good_evening: "GOOD EVENING",
        health_score: "Health score",
        hero_title: "Your Health, Our Priority",
        hero_sub: "Decode prescriptions, lab reports & drug safety in seconds.",
        scan_now: "Scan Now",
        scan_prescription: "Scan prescription",
        scan_subtext: "AI decodes handwriting instantly",
        health_tools: "Health tools",
        today_schedule: "Today's schedule",
        view_all: "View all",
        disclaimer: "Arogya AI is not a substitute for medical advice"
      },
      nav: {
        home: "Home",
        scan: "Scan",
        assistant: "AI Assistant",
        history: "History",
        profile: "Profile"
      },
      chat: {
        welcome: "Hello! I'm Aarogya, your AI health companion. How can I help you today?"
      },
      tools: {
        ask_arogya: "Ask Arogya",
        ask_arogya_sub: "AI health Q&A",
        interactions: "Drug interactions",
        interactions_sub: "Check safe combos",
        symptom_checker: "Symptom checker",
        symptom_sub: "Describe & analyse",
        lab_reports: "Lab reports",
        lab_sub: "AI biomarker read"
      },
      status: {
        taken: "Taken",
        pending: "Pending",
        scheduled: "Scheduled"
      },
      profile: {
        hello: "Hello",
        vitals: "Vitals",
        allergies: "Allergies",
        conditions: "Chronic Conditions",
        emergency_contact: "Emergency Contact",
        save_profile: "Save Profile",
        blood_group: "Blood Group",
        height: "Height",
        weight: "Weight",
        bmi: "BMI",
        name: "Name",
        relation: "Relation",
        phone: "Phone"
      }
    }
  },
  hi: {
    translation: {
      greeting: "नमस्ते {{time}}, {{name}}",
      morning: "सुप्रभात",
      afternoon: "दोपहर",
      evening: "शुभ संध्या",
      night: "शुभ रात्रि",
      welcome: "स्वागत है",
      medications: "दवाइयाँ",
      dueToday: "आज बाकी",
      pastScans: "पुराने स्कैन",
      schedule: "आज की समय-सारणी",
      viewAll: "सभी देखें",
      quickActions: "त्वरित क्रियाएँ",
      scan_prescription: "पर्चा स्कैन करें",
      speak_symptoms: "लक्षण बोलें",
      view_medicines: "दवाएं देखें",
      medical_history: "चिकित्सा इतिहास",
      symptomChecker: "लक्षण जाँचकर्ता",
      drugInteractions: "दवा परस्पर क्रिया",
      askArogya: "आरोग्य AI से पूछें",
      bloodReport: "रक्त रिपोर्ट विश्लेषण",
      languages: {
        en: "अंग्रेजी",
        hi: "हिंदी",
        kn: "कन्नड़"
      },
      dashboard: {
        good_morning: "सुप्रभात",
        good_afternoon: "शुभ दोपहर",
        good_evening: "शुभ संध्या",
        health_score: "हेल्थ स्कोर",
        hero_title: "आपका स्वास्थ्य, हमारी प्राथमिकता",
        hero_sub: "पर्चियां, लैब रिपोर्ट और दवा सुरक्षा सेकंडों में समझें।",
        scan_now: "अभी स्कैन करें",
        scan_prescription: "पर्चियों को स्कैन करें",
        scan_subtext: "AI हस्तलेखन को तुरंत पढ़ता है",
        health_tools: "स्वास्थ्य उपकरण",
        today_schedule: "आज की अनुसूची",
        view_all: "सभी देखें",
        disclaimer: "आरोग्य AI चिकित्सीय सलाह का विकल्प नहीं है"
      },
      nav: {
        home: "होम",
        scan: "स्कैन",
        assistant: "AI सहायक",
        history: "इतिहास",
        profile: "प्रोफ़ाइल"
      },
      chat: {
        welcome: "नमस्ते! मैं आरोग्य हूँ, आपका AI स्वास्थ्य साथी। आज मैं आपकी क्या मदद कर सकता हूँ?"
      },
      tools: {
        ask_arogya: "आरोग्य से पूछें",
        ask_arogya_sub: "AI स्वास्थ्य प्रश्नोत्तर",
        interactions: "दवाओं के प्रभाव",
        interactions_sub: "सुरक्षित संयोजन जांचें",
        symptom_checker: "लक्षण जांचक",
        symptom_sub: "विवरण और विश्लेषण",
        lab_reports: "लैब रिपोर्ट",
        lab_sub: "AI बायोमार्कर रीडिंग"
      },
      status: {
        taken: "लिया गया",
        pending: "लंबित",
        scheduled: "अनुसूचित"
      },
      profile: {
        hello: "नमस्ते",
        vitals: "महत्वपूर्ण आँकड़े",
        allergies: "एलर्जी",
        conditions: "पुरानी बीमारियाँ",
        emergency_contact: "आपातकालीन संपर्क",
        save_profile: "प्रोफ़ाइल सहेजें",
        blood_group: "रक्त समूह",
        height: "ऊंचाई",
        weight: "वजन",
        bmi: "बीएमआई",
        name: "नाम",
        relation: "संबंध",
        phone: "फ़ोन"
      }
    }
  },
  kn: {
    translation: {
      greeting: "ಶುಭ {{time}}, {{name}}",
      morning: "ಮುಂಜಾನೆ",
      afternoon: "ಮಧ್ಯಾಹ್ನ",
      evening: "ಸಂಜೆ",
      night: "ರಾತ್ರಿ",
      welcome: "ಸ್ವಾಗತ",
      medications: "ಔಷಧಿಗಳು",
      dueToday: "ಇಂದು ಬಾಕಿ",
      pastScans: "ಹಿಂದಿನ ಸ್ಕ್ಯಾನ್‌ಗಳು",
      schedule: "ಇಂದಿನ ವೇಳಾಪಟ್ಟಿ",
      viewAll: "ಎಲ್ಲ ನೋಡಿ",
      quickActions: "ತ್ವರಿತ ಕ್ರಿಯೆಗಳು",
      scan_prescription: "ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
      speak_symptoms: "ಲಕ್ಷಣಗಳನ್ನು ತಿಳಿಸಿ",
      view_medicines: "ಔಷಧಿಗಳನ್ನು ನೋಡಿ",
      medical_history: "ವೈದ್ಯಕೀಯ ಇತಿಹಾಸ",
      symptomChecker: "ಲಕ್ಷಣ ಪರೀಕ್ಷಕ",
      drugInteractions: "ಔಷಧ ಪರಸ್ಪರ ಕ್ರಿಯೆ",
      askArogya: "ಆರೋಗ್ಯ AI ಅನ್ನು ಕೇಳಿ",
      bloodReport: "ರಕ್ತ ವರದಿ ವಿಶ್ಲೇಷಣೆ",
      languages: {
        en: "ಇಂಗ್ಲಿಷ್",
        hi: "ಹಿಂದಿ",
        kn: "ಕನ್ನಡ"
      },
      dashboard: {
        good_morning: "ಶುಭೋದಯ",
        good_afternoon: "ಶುಭ ಮಧ್ಯಾಹ್ನ",
        good_evening: "ಶುಭ ಸಂಜೆ",
        health_score: "ಆರೋಗ್ಯ ಸ್ಕೋರ್",
        hero_title: "ನಿಮ್ಮ ಆರೋಗ್ಯ, ನಮ್ಮ ಆದ್ಯತೆ",
        hero_sub: "ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು, ಲ್ಯಾಬ್ ವರದಿಗಳು ಮತ್ತು ಔಷಧ ಸುರಕ್ಷತೆಯನ್ನು ಕ್ಷಣಗಳಲ್ಲಿ ತಿಳಿಯಿರಿ.",
        scan_now: "ಈಗ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
        scan_prescription: "ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
        scan_subtext: "AI ಕೈಬರಹವನ್ನು ತಕ್ಷಣವೇ ಅರ್ಥೈಸುತ್ತದೆ",
        health_tools: "ಆರೋಗ್ಯ ಉಪಕರಣಗಳು",
        today_schedule: "ಇಂದಿನ ವೇಳಾಪಟ್ಟಿ",
        view_all: "ಎಲ್ಲವನ್ನೂ ವೀಕ್ಷಿಸಿ",
        disclaimer: "ಆರೋಗ್ಯ AI ವೈದ್ಯಕೀಯ ಸಲಹೆಗೆ ಪರ್ಯಾಯವಲ್ಲ"
      },
      nav: {
        home: "ಮುಖಪುಟ",
        scan: "ಸ್ಕ್ಯಾನ್",
        assistant: "AI ಸಹಾಯಕ",
        history: "ಇತಿಹಾಸ",
        profile: "ಪ್ರೊಫೈಲ್"
      },
      chat: {
        welcome: "ನಮಸ್ಕಾರ! ನಾನು ಆರೋಗ್ಯ, ನಿಮ್ಮ AI ಆರೋಗ್ಯ ಸಂಗಾತಿ. ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?"
      },
      tools: {
        ask_arogya: "ಆರೋಗ್ಯ ಕೇಳಿ",
        ask_arogya_sub: "AI ಆರೋಗ್ಯ ಪ್ರಶ್ನೋತ್ತರ",
        interactions: "ಔಷಧದ ಅಡ್ಡಪರಿಣಾಮಗಳು",
        interactions_sub: "ಸುರಕ್ಷಿತ ಸಂಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ",
        symptom_checker: "ರೋಗಲಕ್ಷಣ ಪರೀಕ್ಷಕ",
        symptom_sub: "ವಿವರಿಸಿ ಮತ್ತು ವಿಶ್ಲೇಷಿಸಿ",
        lab_reports: "ಲ್ಯಾಬ್ ವರದಿಗಳು",
        lab_sub: "AI ಬಯೋಮಾರ್ಕರ್ ಓದುವಿಕೆ"
      },
      status: {
        taken: "ತೆಗೆದುಕೊಳ್ಳಲಾಗಿದೆ",
        pending: "ಬಾಕಿ ಇದೆ",
        scheduled: "ನಿಗದಿಪಡಿಸಲಾಗಿದೆ"
      },
      profile: {
        hello: "ನಮಸ್ಕಾರ",
        vitals: "ಪ್ರಮುಖ ಅಂಕಿಅಂಶಗಳು",
        allergies: "ಅಲರ್ಜಿಗಳು",
        conditions: "ದೀರ್ಘಕಾಲಿಕ ಪರಿಸ್ಥಿತಿಗಳು",
        emergency_contact: "ತುರ್ತು ಸಂಪರ್ಕ",
        save_profile: "ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ",
        blood_group: "ರಕ್ತದ ಗುಂಪು",
        height: "ಎತ್ತರ",
        weight: "ತೂಕ",
        bmi: "ಬಿಎಂಐ",
        name: "ಹೆಸರು",
        relation: "ಸಂಬಂಧ",
        phone: "ಫೋನ್"
      }
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
