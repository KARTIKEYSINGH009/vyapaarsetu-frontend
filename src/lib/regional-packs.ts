export type LangCode = 'hi' | 'en' | 'mr' | 'gu' | 'ta' | 'te' | 'bn';

export interface RegionalPack {
  code: LangCode;
  label: string;
  speechTag: string;
  sunoLabel: string;
  approveLabel: string;
  rejectLabel: string;
  guardBlockedPrefix: string;
  simulatedNotice: string;
}

export const REGIONAL_PACKS: Record<LangCode, RegionalPack> = {
  hi: {
    code: 'hi',
    label: 'हिन्दी',
    speechTag: 'hi-IN',
    sunoLabel: 'सुनो (आवाज़ में)',
    approveLabel: 'मंज़ूरी दें',
    rejectLabel: 'मना करें',
    guardBlockedPrefix: 'गार्ड ने रोका',
    simulatedNotice: 'सभी सप्लायर डेमो के लिए SIMULATED हैं',
  },
  en: {
    code: 'en',
    label: 'English',
    speechTag: 'en-IN',
    sunoLabel: 'Listen (Read-Back)',
    approveLabel: 'Approve',
    rejectLabel: 'Decline',
    guardBlockedPrefix: 'Blocked by Guard',
    simulatedNotice: 'All suppliers are SIMULATED for demo',
  },
  mr: {
    code: 'mr',
    label: 'मराठी',
    speechTag: 'mr-IN',
    sunoLabel: 'ऐका (आवाजात)',
    approveLabel: 'मंजुरी द्या',
    rejectLabel: 'नाकारा',
    guardBlockedPrefix: 'गार्डने थांबवले',
    simulatedNotice: 'सर्व पुरवठादार डेमोसाठी SIMULATED आहेत',
  },
  gu: {
    code: 'gu',
    label: 'ગુજરાતી',
    speechTag: 'gu-IN',
    sunoLabel: 'સાંભળો (અવાજમાં)',
    approveLabel: 'મંજૂરી આપો',
    rejectLabel: 'નકારો',
    guardBlockedPrefix: 'Aster એ અટકાવ્યું',
    simulatedNotice: 'બધા સપ્લાયર ડેમો માટે SIMULATED છે',
  },
  ta: {
    code: 'ta',
    label: 'தமிழ்',
    speechTag: 'ta-IN',
    sunoLabel: 'கேளுங்கள் (குரல்)',
    approveLabel: 'ஒப்புக்கொள்',
    rejectLabel: 'நிராகரி',
    guardBlockedPrefix: 'கார்ட் தடுத்தது',
    simulatedNotice: 'அனைத்து சப்ளையர்களும் SIMULATED (டெமோ)',
  },
  te: {
    code: 'te',
    label: 'తెలుగు',
    speechTag: 'te-IN',
    sunoLabel: 'వినండి (వాయిస్)',
    approveLabel: 'ఆమోదించండి',
    rejectLabel: 'తిరస్కరించండి',
    guardBlockedPrefix: 'గార్డ్ ఆపింది',
    simulatedNotice: 'అన్ని సప్లయర్లు డెమో కోసం SIMULATED',
  },
  bn: {
    code: 'bn',
    label: 'বাংলা',
    speechTag: 'bn-IN',
    sunoLabel: 'শুনুন (ভয়েস)',
    approveLabel: 'অনুমোদন করুন',
    rejectLabel: 'বাতিল করুন',
    guardBlockedPrefix: 'গার্ড আটকেছে',
    simulatedNotice: 'সব সাপ্লায়ার ডেমোর জন্য SIMULATED',
  },
};
