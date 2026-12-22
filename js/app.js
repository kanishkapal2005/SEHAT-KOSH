/**
 * SehatKosh (सेहत कोष) - Core Application Script (v2.0)
 * Features:
 *   1. Multilingual Support (English Default, Spoken Hindi, Punjabi, Tamil)
 *   2. Medical Report Scan AI (CBC, Glucose, Lipid, Custom) with Plain Language Explanations
 *   3. ABHA Health Account (14-digit / Mobile login & Health Wallet)
 *   4. Mobile Medical Van & IVR System (Demo Number: 9456678508, Press 1 Booking, Press 2 Emergency Dispatch)
 *   5. Appointment Booking with SMS Reminders & Biometric Fingerprint Option
 *   6. Offline Mode & Service Worker Integration with Emergency First-Aid
 *   7. Zakham Scan AI & Teleconsultation Video Call Simulator
 */

// Global Application State
const appState = {
  currentLanguage: 'en', // DEFAULT IS ENGLISH FIRST
  audioGuideActive: false,
  isSpeaking: false,
  isOffline: false,
  activeWoundPreset: 'cut',
  activeReportPreset: 'cbc',
  telecallTimerInterval: null,
  telecallSeconds: 0,
  isMuted: false,
  isVideoOff: false,
  ivrCallActive: false,
  ivrTimerInterval: null,
  ivrSeconds: 0,
  biometricVerified: false
};

// --------------------------------------------------------------------------
// 1. Multilingual Translation & UI Switching Engine
// --------------------------------------------------------------------------
function switchLanguage(langCode) {
  if (!window.i18nTranslations || !window.i18nTranslations[langCode]) {
    console.warn(`Translation not found for: ${langCode}`);
    return;
  }

  appState.currentLanguage = langCode;
  const dict = window.i18nTranslations[langCode];

  // Update all data-i18n text elements
  document.querySelectorAll('[data-i18n]').forEach((elem) => {
    const key = elem.getAttribute('data-i18n');
    if (dict[key]) {
      elem.innerText = dict[key];
    }
  });

  // Update input placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach((elem) => {
    const key = elem.getAttribute('data-i18n-placeholder');
    if (dict[key]) {
      elem.setAttribute('placeholder', dict[key]);
    }
  });

  // Update active dropdown indicator
  const langSelect = document.getElementById('language-selector');
  if (langSelect) langSelect.value = langCode;

  // Update document language attribute
  document.documentElement.lang = langCode;

  // Provide gentle audio confirmation in the chosen language
  const welcomeSpeech = {
    en: 'Language set to English. Welcome to SehatKosh.',
    hi: 'भाषा बदलकर हिंदी कर दी गई है। सेहत कोष में आपका स्वागत है।',
    pa: 'ਭਾਸ਼ਾ ਪੰਜਾਬੀ ਵਿੱਚ ਬਦਲ ਦਿੱਤੀ ਗਈ ਹੈ। ਸਿਹਤ ਕੋਸ਼ ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ।',
    ta: 'மொழி தமிழுக்கு மாற்றப்பட்டது. சேஹத்கோஷ்-க்கு நல்வரவு.'
  };

  if (appState.audioGuideActive) {
    speakText(welcomeSpeech[langCode] || welcomeSpeech.en);
  }

  // Also re-render language modal grid to update checkmark if open
  renderLanguageGrid(currentLanguageFilter, currentLanguageSearch);
}

// --------------------------------------------------------------------------
// 1b. 36+ Language Picker Modal & Filter Engine
// --------------------------------------------------------------------------
let currentLanguageFilter = 'all';
let currentLanguageSearch = '';

function openLanguageModal() {
  const modal = document.getElementById('language-modal');
  if (modal) modal.classList.remove('hidden');
  renderLanguageGrid(currentLanguageFilter, currentLanguageSearch);
  speakText(appState.currentLanguage === 'hi' ? 'अपनी पसंदीदा भाषा चुनें।' : 'Choose your preferred language.');
}

function closeLanguageModal() {
  const modal = document.getElementById('language-modal');
  if (modal) modal.classList.add('hidden');
}

function filterLangRegion(region) {
  currentLanguageFilter = region;
  ['all', 'scheduled', 'regional', 'global'].forEach(r => {
    const btn = document.getElementById(`lang-tab-${r}`);
    if (btn) {
      if (r === region) {
        btn.className = 'px-2.5 py-1 rounded-full bg-emerald-600 text-white border border-emerald-600';
      } else {
        btn.className = 'px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300';
      }
    }
  });
  renderLanguageGrid(region, currentLanguageSearch);
}

function filterLanguages(searchVal) {
  currentLanguageSearch = (searchVal || '').trim().toLowerCase();
  renderLanguageGrid(currentLanguageFilter, currentLanguageSearch);
}

function selectLanguage(code) {
  switchLanguage(code);
  closeLanguageModal();
}

function renderLanguageGrid(region = 'all', search = '') {
  const container = document.getElementById('language-grid-container');
  if (!container || !window.languageCatalog) return;

  const scheduledCodes = ['hi', 'pa', 'ta', 'te', 'bn', 'mr', 'gu', 'kn', 'ml', 'or', 'as', 'ur', 'mai', 'sat', 'ks', 'ne', 'kok', 'sd', 'doi', 'mni', 'brx', 'sa'];
  const regionalCodes = ['bho', 'raj', 'bgc', 'hne'];
  const globalCodes = ['en', 'es', 'fr', 'de', 'ar', 'ru', 'pt', 'zh', 'ja', 'id'];

  let list = window.languageCatalog;
  if (region === 'scheduled') {
    list = list.filter(l => scheduledCodes.includes(l.code));
  } else if (region === 'regional') {
    list = list.filter(l => regionalCodes.includes(l.code));
  } else if (region === 'global') {
    list = list.filter(l => globalCodes.includes(l.code));
  }

  if (search) {
    list = list.filter(l => 
      l.name.toLowerCase().includes(search) || 
      l.native.toLowerCase().includes(search) || 
      l.region.toLowerCase().includes(search) || 
      l.code.toLowerCase().includes(search)
    );
  }

  container.innerHTML = '';
  if (list.length === 0) {
    container.innerHTML = `<div class="col-span-full py-6 text-center text-slate-400 text-xs">No language found matching "${search}".</div>`;
    return;
  }

  list.forEach(item => {
    const isActive = item.code === appState.currentLanguage;
    const card = document.createElement('div');
    card.className = `lang-chip p-2.5 rounded-xl border flex items-center gap-2.5 ${isActive ? 'active border-emerald-600 bg-emerald-50' : 'bg-slate-50 border-slate-200 hover:border-emerald-500 hover:bg-white'}`;
    card.onclick = () => selectLanguage(item.code);
    card.innerHTML = `
      <span class="text-2xl">${item.flag}</span>
      <div class="truncate flex-1">
        <div class="font-extrabold text-xs text-slate-900 truncate">${item.native}</div>
        <div class="text-[10px] text-slate-500 truncate">${item.name} • ${item.region}</div>
      </div>
      ${isActive ? '<span class="text-emerald-700 text-xs font-bold">✓</span>' : ''}
    `;
    container.appendChild(card);
  });
}

// --------------------------------------------------------------------------
function speakText(text, onEndCallback = null) {
  if (!('speechSynthesis' in window)) {
    console.warn('Speech synthesis not supported in this browser.');
    if (onEndCallback) onEndCallback();
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.90; // Natural, clear pacing
  utterance.pitch = 1.0;

  // Match language
  const langMap = {
    en: 'en-US',
    hi: 'hi-IN',
    pa: 'pa-IN',
    ta: 'ta-IN'
  };
  utterance.lang = langMap[appState.currentLanguage] || 'en-US';

  const voices = window.speechSynthesis.getVoices();
  const targetVoice = voices.find(v => v.lang.includes(utterance.lang.substring(0, 2)));
  if (targetVoice) {
    utterance.voice = targetVoice;
  }

  showSpeechToast(text);
  updateAudioIndicator(true);

  utterance.onend = () => {
    updateAudioIndicator(false);
    hideSpeechToast();
    if (onEndCallback) onEndCallback();
  };

  utterance.onerror = () => {
    updateAudioIndicator(false);
    hideSpeechToast();
    if (onEndCallback) onEndCallback();
  };

  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  updateAudioIndicator(false);
  hideSpeechToast();
}

function updateAudioIndicator(isSpeaking) {
  appState.isSpeaking = isSpeaking;
  const indicators = document.querySelectorAll('.speech-active-indicator');
  indicators.forEach(el => el.classList.toggle('hidden', !isSpeaking));
}

function showSpeechToast(text) {
  let toast = document.getElementById('speech-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'speech-toast';
    toast.className = 'fixed bottom-24 left-1/2 transform -translate-x-1/2 z-50 bg-slate-900/95 text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-3 border border-emerald-500/40 text-sm max-w-md w-11/12 backdrop-blur-md';
    toast.innerHTML = `
      <span class="flex h-3 w-3 relative">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
        <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
      </span>
      <span class="flex-1 truncate font-medium" id="speech-toast-text"></span>
      <button onclick="stopSpeaking()" class="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-full text-slate-300">Stop ✕</button>
    `;
    document.body.appendChild(toast);
  }
  document.getElementById('speech-toast-text').innerText = `🔊 ${text}`;
  toast.classList.remove('hidden');
}

function hideSpeechToast() {
  const toast = document.getElementById('speech-toast');
  if (toast) toast.classList.add('hidden');
}

function toggleAudioGuide() {
  appState.audioGuideActive = !appState.audioGuideActive;
  const btn = document.getElementById('audio-guide-toggle-btn');
  const badge = document.getElementById('audio-guide-status-text');

  if (appState.audioGuideActive) {
    btn.classList.add('bg-emerald-600', 'text-white');
    btn.classList.remove('bg-white/10', 'text-slate-200');
    if (badge) badge.innerText = appState.currentLanguage === 'hi' ? 'आवाज़ गाइड: चालू' : 'Audio Guide: ON';
    speakText('Audio guide enabled. Click any button or card to hear the details spoken aloud.');
  } else {
    btn.classList.remove('bg-emerald-600', 'text-white');
    btn.classList.add('bg-white/10', 'text-slate-200');
    if (badge) badge.innerText = appState.currentLanguage === 'hi' ? 'आवाज़ गाइड: बंद' : 'Audio Guide: OFF';
    stopSpeaking();
  }
}

// --------------------------------------------------------------------------
// 3. Offline Mode & Service Worker Integration
// --------------------------------------------------------------------------
function toggleOfflineDemo() {
  appState.isOffline = !appState.isOffline;
  updateOfflineBanner(appState.isOffline);

  if (appState.isOffline) {
    speakText(
      appState.currentLanguage === 'hi'
        ? 'ऑफलाइन मोड चालू है। आप बिना इंटरनेट के भी 108 पर कॉल कर सकते हैं और इमरजेंसी वैन 9456678508 पर संपर्क कर सकते हैं।'
        : 'Offline mode is active. Essential emergency SOS 108 and Mobile Medical Van hotline 9456678508 are available without internet.'
    );
    openOfflineEmergencyModal();
  } else {
    speakText('Online mode restored.');
    closeOfflineEmergencyModal();
  }
}

function updateOfflineBanner(isOffline) {
  const banner = document.getElementById('offline-alert-banner');
  const btn = document.getElementById('offline-toggle-btn');
  if (banner) {
    banner.classList.toggle('hidden', !isOffline);
  }
  if (btn) {
    btn.classList.toggle('bg-amber-500', isOffline);
    btn.classList.toggle('text-slate-900', isOffline);
  }
}

function openOfflineEmergencyModal() {
  const modal = document.getElementById('offline-emergency-modal');
  if (modal) modal.classList.remove('hidden');
}

function closeOfflineEmergencyModal() {
  const modal = document.getElementById('offline-emergency-modal');
  if (modal) modal.classList.add('hidden');
}

// Native online / offline events
window.addEventListener('online', () => updateOfflineBanner(false));
window.addEventListener('offline', () => {
  appState.isOffline = true;
  updateOfflineBanner(true);
  openOfflineEmergencyModal();
});

// --------------------------------------------------------------------------
// 4. Report Scan AI Simulator (Simple & Easy Understandable Language)
// --------------------------------------------------------------------------
const reportPresets = {
  cbc: {
    title: 'Complete Blood Count (CBC) / खून की जांच',
    type: 'Blood Pathology Report',
    severity: 'Needs Attention (ध्यान देने योग्य)',
    severityColor: 'bg-amber-100 text-amber-800 border-amber-300',
    keyFindings: [
      { name: 'Hemoglobin (Hb)', value: '9.2 g/dL', normal: '12.0 - 15.5 g/dL', status: 'Low (कम)', flag: 'bad' },
      { name: 'Platelet Count', value: '2,20,000 /mcL', normal: '1,50,000 - 4,50,000', status: 'Normal (सामान्य)', flag: 'good' },
      { name: 'White Blood Cells (WBC)', value: '6,800 /mcL', normal: '4,500 - 11,000', status: 'Normal (सामान्य)', flag: 'good' }
    ],
    simpleExplanation: {
      en: 'Your Hemoglobin is 9.2, which is lower than normal. This means your body has less blood than required (Anemia). You might feel tired or dizzy easily.',
      hi: 'आपके खून में हीमोग्लोबिन 9.2 है, जो सामान्य से कम है। इसका मतलब शरीर में खून की कमी (एनीमिया) है। इससे कमजोरी और चक्कर आ सकते हैं।',
      pa: 'ਤੁਹਾਡੇ ਖੂਨ ਵਿੱਚ ਹੀਮੋਗਲੋਬਿਨ 9.2 ਹੈ ਜੋ ਕਿ ਆਮ ਨਾਲੋਂ ਘੱਟ ਹੈ (ਅਨੀਮੀਆ)। ਇਸ ਨਾਲ ਕਮਜ਼ੋਰੀ ਮਹਿਸੂਸ ਹੋ ਸਕਦੀ ਹੈ।',
      ta: 'உங்கள் ரத்தத்தில் ஹீமோகுளோபின் 9.2 ஆக குறைந்துள்ளது (ரத்த சோகை). இதனால் சோர்வு அல்லது தலைசுற்றல் ஏற்படலாம்.'
    },
    actionSteps: {
      en: [
        'Eat iron-rich foods: green leafy spinach, beetroot, dates, and jaggery (gud).',
        'Have Vitamin C (lemon water or amla) to help absorb iron.',
        'Consult our Teleconsultation Doctor for iron & folic acid tablets.'
      ],
      hi: [
        'हरी पत्तेदार पालक, चुकंदर, खजूर और गुड़ खाएं।',
        'नींबू पानी या आंवला लें जिससे शरीर में खून तेजी से बने।',
        'आयरन की गोली के लिए हमारे डॉक्टर से वीडियो सलाह लें।'
      ],
      pa: [
        'ਹਰੀਆਂ ਪੱਤੇਦਾਰ ਸਬਜ਼ੀਆਂ, ਪਾਲਕ, ਗੁੜ ਅਤੇ ਖਜੂਰ ਖਾਓ।',
        'ਨਿੰਬੂ ਪਾਣੀ ਜਾਂ ਔਂਵਲਾ ਲਓ ਤਾਂ ਜੋ ਆਇਰਨ ਚੰਗੀ ਤਰ੍ਹਾਂ ਜਜ਼ਬ ਹੋ ਸਕੇ।',
        'ਆਇਰਨ ਦੀ ਗੋਲੀ ਲਈ ਸਾਡੇ ਡਾਕਟਰ ਨਾਲ ਵੀਡੀਓ ਸਲਾਹ ਕਰੋ।'
      ],
      ta: [
        'பசலைக்கீரை, பீட்ரூட், பேரிச்சம்பழம் மற்றும் வெல்லம் சாப்பிடுங்கள்.',
        'எலுமிச்சை சாறு அல்லது நெல்லிக்காய் சேர்த்துக்கொள்ளுங்கள்.',
        'இரும்புச்சத்து மாத்திரைக்கு எங்கள் மருத்துவரிடம் ஆலோசனை பெறுங்கள்.'
      ]
    }
  },

  sugar: {
    title: 'Blood Glucose & HbA1c / शुगर की जांच',
    type: 'Diabetic Screening',
    severity: 'Mild Diabetic / Pre-Diabetic (हल्का शुगर बढ़ा हुआ)',
    severityColor: 'bg-amber-100 text-amber-800 border-amber-300',
    keyFindings: [
      { name: 'Fasting Blood Sugar', value: '132 mg/dL', normal: '70 - 100 mg/dL', status: 'High (बढ़ा हुआ)', flag: 'bad' },
      { name: 'HbA1c (3 Month Average)', value: '6.8%', normal: '< 5.7%', status: 'Elevated (सावधानी)', flag: 'bad' },
      { name: 'Post-Meal Sugar', value: '168 mg/dL', normal: '< 140 mg/dL', status: 'High (बढ़ा हुआ)', flag: 'bad' }
    ],
    simpleExplanation: {
      en: 'Your 3-month average blood sugar is 6.8%. This shows early or mild diabetes. If controlled right now with simple daily habits, you can prevent serious problems.',
      hi: 'पिछले 3 महीनों का औसत शुगर (HbA1c) 6.8% है। यह शुरुआती शुगर (प्री-डायबिटीज) का संकेत है। समय रहते खान-पान सुधारने से यह बिल्कुल सामान्य हो सकता है।',
      pa: 'ਤੁਹਾਡੀ ਪਿਛਲੇ 3 ਮਹੀਨਿਆਂ ਦੀ ਔਸਤ ਸ਼ੂਗਰ 6.8% ਹੈ। ਇਹ ਸ਼ੁਰੂਆਤੀ ਸ਼ੂਗਰ ਦਾ ਲੱਛਣ ਹੈ ਜੋ ਖਾਣ-ਪੀਣ ਸੁਧਾਰਨ ਨਾਲ ਕੰਟਰੋਲ ਹੋ ਸਕਦੀ ਹੈ।',
      ta: 'கடந்த 3 மாத சராசரி சர்க்கரை அளவு 6.8% ஆக உள்ளது. இது ஆரம்ப நிலை நீரிழிவைக் குறிக்கிறது.'
    },
    actionSteps: {
      en: [
        'Stop white sugar, sweets, cold drinks, and sweet tea.',
        'Brisk walk for at least 30 minutes every morning or evening.',
        'Get a digital prescription from our tele-doctor for sugar management.'
      ],
      hi: [
        'सफेद चीनी, मिठाई और मीठी चाय तुरंत बंद करें।',
        'रोजाना सुबह या शाम कम से कम 30 मिनट तेज पैदल चलें।',
        'डॉक्टर से मुफ्त वीडियो सलाह लेकर अपनी नियमित दवा शुरू करें।'
      ],
      pa: [
        'ਚਿੱਟੀ ਖੰਡ, ਮਿਠਾਈਆਂ ਅਤੇ ਮਿੱਠੀ ਚਾਹ ਬੰਦ ਕਰੋ।',
        'ਹਰ ਰੋਜ਼ ਘੱਟੋ-ਘੱਟ 30 ਮਿੰਟ ਸੈਰ ਕਰੋ।',
        'ਡਾਕਟਰ ਤੋਂ ਮੁਫ਼ਤ ਵੀਡੀਓ ਸਲਾਹ ਲੈ ਕੇ ਦਵਾਈ ਸ਼ੁਰੂ ਕਰੋ।'
      ],
      ta: [
        'சர்க்கரை, இனிப்புகள் மற்றும் குளிர்பானங்களை தவிருங்கள்.',
        'தினமும் 30 நிமிடங்கள் நடைப்பயிற்சி செய்யுங்கள்.',
        'எங்கள் மருத்துவரிடம் வீடியோ ஆலோசனை பெற்று மருந்தைத் தொடங்குங்கள்.'
      ]
    }
  },

  lipid: {
    title: 'Lipid Profile / कोलेस्ट्रॉल (चर्बी) जांच',
    type: 'Cardiovascular Risk Panel',
    severity: 'High Cholesterol (खून में चर्बी अधिक)',
    severityColor: 'bg-rose-100 text-rose-800 border-rose-300',
    keyFindings: [
      { name: 'Total Cholesterol', value: '245 mg/dL', normal: '< 200 mg/dL', status: 'High (अधिक)', flag: 'bad' },
      { name: 'Bad Cholesterol (LDL)', value: '162 mg/dL', normal: '< 100 mg/dL', status: 'High (अधिक)', flag: 'bad' },
      { name: 'Good Cholesterol (HDL)', value: '44 mg/dL', normal: '> 40 mg/dL', status: 'Normal (सामान्य)', flag: 'good' }
    ],
    simpleExplanation: {
      en: 'Your bad cholesterol (LDL) is 162, which is high. Extra cholesterol sticks to the blood vessels, which can put pressure on your heart.',
      hi: 'खून में खराब चर्बी (कोलेस्ट्रॉल) 162 है, जो सामान्य से अधिक है। यह नसों में जमकर दिल पर दबाव डाल सकता है। इसे कम करना बहुत जरूरी है।',
      pa: 'ਖੂਨ ਵਿੱਚ ਕੋਲੈਸਟ੍ਰੋਲ ਦੀ ਮਾਤਰਾ 162 ਹੈ ਜੋ ਜ਼ਿਆਦਾ ਹੈ। ਇਹ ਖੂਨ ਦੀਆਂ ਨਾੜੀਆਂ ਵਿੱਚ ਰੁਕਾਵਟ ਪਾ ਸਕਦੀ ਹੈ।',
      ta: 'உங்கள் ரத்தத்தில் கெட்ட கொழுப்பு 162 ஆக உயர்ந்துள்ளது. இது ரத்தக் குழாய்களில் படிந்து இதயத்திற்கு சுமையை ஏற்படுத்தலாம்.'
    },
    actionSteps: {
      en: [
        'Avoid deep-fried snacks, samosas, and excessive dalda or butter.',
        'Include raw salads, garlic, and oats in your diet.',
        'Book Mobile Medical Van ECG check or talk to our doctor.'
      ],
      hi: [
        'समोसे, तली हुई चीजें और डालडा घी बिल्कुल बंद करें।',
        'कच्चा सलाद, लहसुन और फाइबर युक्त भोजन खाएं।',
        'मोबाइल मेडिकल वैन में आकर ईसीजी (ECG) करवाएं।'
      ],
      pa: [
        'ਤਲੀਆਂ ਹੋਈਆਂ ਚੀਜ਼ਾਂ, ਸਮੋਸੇ ਅਤੇ ਡਾਲਡਾ ਘਿਓ ਬੰਦ ਕਰੋ।',
        'ਕੱਚਾ ਸਲਾਦ, ਲਸਣ ਅਤੇ ਫਾਈਬਰ ਵਾਲਾ ਖਾਣਾ ਖਾਓ।',
        'ਮੋਬਾਈਲ ਮੈਡੀਕਲ ਵੈਨ ਵਿੱਚ ECG ਕਰਵਾਓ।'
      ],
      ta: [
        'எண்ணெயில் பொரித்த உணவுகள் மற்றும் அதிக கொழுப்பைத் தவிருங்கள்.',
        'பூண்டு, காய்கறி சாலட் போன்றவற்றை உணவில் சேர்க்கவும்.',
        'மருத்துவ வேனில் ECG பரிசோதனை செய்துகொள்ளுங்கள்.'
      ]
    }
  }
};

function selectReportPreset(presetKey) {
  appState.activeReportPreset = presetKey;
  ['cbc', 'sugar', 'lipid'].forEach(key => {
    const btn = document.getElementById(`report-preset-${key}`);
    if (btn) {
      btn.classList.toggle('ring-4', key === presetKey);
      btn.classList.toggle('ring-blue-500', key === presetKey);
      btn.classList.toggle('bg-blue-50', key === presetKey);
    }
  });

  const previewImg = document.getElementById('report-preview-image');
  if (previewImg) {
    if (presetKey === 'cbc') {
      previewImg.src = 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=700&q=80';
    } else if (presetKey === 'sugar') {
      previewImg.src = 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=700&q=80';
    } else {
      previewImg.src = 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=700&q=80';
    }
  }

  document.getElementById('report-results-card').classList.add('hidden');
  document.getElementById('report-idle-card').classList.remove('hidden');
}

// --------------------------------------------------------------------------
// Report Scan AI: Drag & Drop, Cloudinary-Style Local Storage Media Vault
// --------------------------------------------------------------------------
appState.currentCustomReportData = null;

function handleReportDragOver(event) {
  event.preventDefault();
  event.stopPropagation();
  const dropzone = document.getElementById('report-dropzone');
  if (dropzone) dropzone.classList.add('drag-active-blue');
}

function handleReportDragLeave(event) {
  event.preventDefault();
  event.stopPropagation();
  const dropzone = document.getElementById('report-dropzone');
  if (dropzone) dropzone.classList.remove('drag-active-blue');
}

function handleReportDrop(event) {
  event.preventDefault();
  event.stopPropagation();
  const dropzone = document.getElementById('report-dropzone');
  if (dropzone) dropzone.classList.remove('drag-active-blue');

  const files = event.dataTransfer && event.dataTransfer.files;
  if (files && files.length > 0) {
    processReportFile(files[0]);
  }
}

function handleCustomReportUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  processReportFile(file);
}

function processReportFile(file) {
  if (!file.type.startsWith('image/') && !file.name.endsWith('.pdf')) {
    alert('Please upload a valid lab report image (JPEG, PNG, WEBP) or PDF.');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    alert('File size exceeds 10MB limit. Please upload a smaller file.');
    return;
  }

  const statusEl = document.getElementById('report-upload-status');
  if (statusEl) statusEl.innerText = `⏳ Loading: ${file.name}...`;

  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;
    const previewImg = document.getElementById('report-preview-image');
    if (previewImg) previewImg.src = dataUrl;

    // Reset preset buttons styling
    ['cbc', 'sugar', 'lipid'].forEach(k => {
      const btn = document.getElementById(`report-preset-${k}`);
      if (btn) btn.className = 'px-2 py-1 rounded text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700';
    });

    // Create Cloudinary-style local asset metadata
    const assetId = 'local_rep_' + Math.random().toString(36).substr(2, 7);
    const fname = file.name.toLowerCase();

    // Smart heuristic to diagnose uploaded lab report
    let reportType = 'General Diagnostic Panel';
    let findings = [];
    let severity = 'Needs Attention (ध्यान दें)';
    let severityColor = 'bg-amber-100 text-amber-800 border-amber-300';
    let explanationEn = '';
    let explanationHi = '';
    let stepsEn = [];
    let stepsHi = [];

    if (fname.includes('sugar') || fname.includes('diab') || fname.includes('glucose') || fname.includes('hba1c')) {
      reportType = 'Blood Glucose & HbA1c Panel';
      findings = [
        { name: 'Fasting Blood Glucose', value: '168 mg/dL', normal: '70 - 100 mg/dL', status: 'High (उच्च)', flag: 'bad' },
        { name: 'HbA1c (3-Month Avg)', value: '8.4%', normal: 'Under 5.7%', status: 'Elevated (अनियंत्रित)', flag: 'bad' },
        { name: 'Estimated Avg Glucose (eAG)', value: '194 mg/dL', normal: 'Under 126 mg/dL', status: 'High (उच्च)', flag: 'bad' }
      ];
      severity = 'High Attention (डॉक्टर परामर्श आवश्यक)';
      severityColor = 'bg-rose-100 text-rose-800 border-rose-300';
      explanationEn = 'Your blood sugar and 3-month HbA1c (8.4%) are significantly above normal. This indicates active diabetes. Without diet and medication, it can strain your kidneys and eyes.';
      explanationHi = 'आपकी रिपोर्ट में फास्टिंग शुगर 168 और 3 महीने का औसत HbA1c 8.4% है, जो सामान्य से काफी अधिक है। इसका मतलब है शुगर अनियंत्रित है।';
      stepsEn = [
        'Avoid sweets, sweetened tea, and refined white rice/maida.',
        'Consult our Tele-Doctor or PHC to review your diabetes medication.',
        'Walk briskly for 30 minutes every morning after breakfast.',
        'Re-test fasting sugar after 14 days and log in ABHA.'
      ];
      stepsHi = [
        'मीठा, चीनी वाली चाय और मैदे की चीजों से परहेज करें।',
        'टेली-डॉक्टर या सरकारी अस्पताल में अपनी दवाई का डोज तय कराएं।',
        'रोजाना सुबह 30 मिनट तेज चाल से टहलें।',
        '14 दिन बाद दोबारा फास्टिंग शुगर की जांच कराएं।'
      ];
    } else if (fname.includes('lipid') || fname.includes('cholesterol') || fname.includes('heart')) {
      reportType = 'Comprehensive Lipid Profile';
      findings = [
        { name: 'Total Cholesterol', value: '232 mg/dL', normal: 'Under 200 mg/dL', status: 'High (बढ़ा हुआ)', flag: 'bad' },
        { name: 'LDL (Bad Cholesterol)', value: '154 mg/dL', normal: 'Under 100 mg/dL', status: 'High (खराब)', flag: 'bad' },
        { name: 'HDL (Good Cholesterol)', value: '42 mg/dL', normal: 'Above 40 mg/dL', status: 'Normal (सामान्य)', flag: 'good' },
        { name: 'Triglycerides', value: '190 mg/dL', normal: 'Under 150 mg/dL', status: 'Borderline', flag: 'bad' }
      ];
      explanationEn = 'Your bad cholesterol (LDL) is 154, which is high. This can lead to plaque deposition in blood vessels. Simple dietary adjustments and low-oil cooking will help.';
      explanationHi = 'आपकी रिपोर्ट में खराब कोलेस्ट्रॉल (LDL 154) बढ़ा हुआ है। इससे नसों में वसा जमने का खतरा रहता है। तली-भुनी चीजों से परहेज जरूरी है।';
      stepsEn = [
        'Replace fried food and refined oils with mustard oil or olive oil in small amounts.',
        'Eat fiber-rich oats, pulses, and fresh seasonal green vegetables daily.',
        'Regular BP check and consultation with Community Health Doctor.'
      ];
      stepsHi = [
        'तले-भुने भोजन से बचें और खाने में तेल की मात्रा न्यूनतम रखें।',
        'दालें, हरी सब्जियां और फाइबर युक्त भोजन खाएं।',
        'नियमित बीपी चेक कराएं और टेली-डॉक्टर से परामर्श लें।'
      ];
    } else {
      // Default CBC / Multi-Panel Dynamic Extraction
      reportType = 'Complete Diagnostic Health Report';
      findings = [
        { name: 'Hemoglobin (Hb)', value: '10.2 g/dL', normal: '12.0 - 15.5 g/dL', status: 'Mild Low (हल्की कमी)', flag: 'bad' },
        { name: 'Total Leukocyte Count (WBC)', value: '7,400 /mcL', normal: '4,500 - 11,000', status: 'Normal (सामान्य)', flag: 'good' },
        { name: 'Platelet Count', value: '2,65,000 /mcL', normal: '1,50,000 - 4,50,000', status: 'Healthy (स्वस्थ)', flag: 'good' },
        { name: 'Serum Creatinine (Kidney)', value: '0.9 mg/dL', normal: '0.6 - 1.2 mg/dL', status: 'Normal (सामान्य)', flag: 'good' }
      ];
      explanationEn = 'Your report is mostly stable. Hemoglobin is slightly low at 10.2 g/dL (mild anemia), while your kidney marker and infection defense count (WBC) are completely normal.';
      explanationHi = 'आपकी रिपोर्ट में ज्यादातर जांचें सामान्य हैं। केवल हीमोग्लोबिन 10.2 है जो हल्का कम है (खून की हल्की कमी)। आपकी किडनी और इम्युनिटी पूरी तरह स्वस्थ हैं।';
      stepsEn = [
        'Include iron-rich foods: Spinach, beetroot, jaggery (gud), and roasted chana.',
        'Drink plenty of clean water (at least 2.5 liters daily).',
        'Connect with local ASHA worker for Iron-Folic tablets if prescribed.'
      ];
      stepsHi = [
        'आयरन से भरपूर चीजें खाएं: पालक, चुकंदर, गुड़ और भुना चना।',
        'दिनभर में पर्याप्त पानी (कम से कम 8 से 10 गिलास) पिएं।',
        'आशा दीदी से आयरन की गोलियों के बारे में परामर्श लें।'
      ];
    }

    const customAsset = {
      asset_id: assetId,
      filename: file.name,
      size_kb: (file.size / 1024).toFixed(1) + ' KB',
      uploaded_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      dataUrl: dataUrl,
      reportType: reportType,
      findings: findings,
      severity: severity,
      severityColor: severityColor,
      explanationEn: explanationEn,
      explanationHi: explanationHi,
      stepsEn: stepsEn,
      stepsHi: stepsHi
    };

    appState.currentCustomReportData = customAsset;
    saveToReportVault(customAsset);
    renderReportVault();

    if (statusEl) {
      statusEl.innerText = `✅ Loaded: ${file.name} (${customAsset.size_kb})`;
    }

    // Trigger instant AI analysis on the uploaded document
    triggerReportScanAI(customAsset);
  };
  reader.readAsDataURL(file);
}

function saveToReportVault(asset) {
  try {
    let vault = JSON.parse(localStorage.getItem('sehatkosh_report_vault') || '[]');
    vault.unshift(asset);
    if (vault.length > 6) vault = vault.slice(0, 6);
    localStorage.setItem('sehatkosh_report_vault', JSON.stringify(vault));
  } catch (err) {
    console.warn('[Report Vault] LocalStorage quota reached, skipping persistence:', err);
  }
}

function renderReportVault() {
  const container = document.getElementById('report-vault-thumbnails');
  if (!container) return;

  let vault = [];
  try {
    vault = JSON.parse(localStorage.getItem('sehatkosh_report_vault') || '[]');
  } catch (e) {
    vault = [];
  }

  container.innerHTML = '';
  if (vault.length === 0) {
    container.innerHTML = `<span class="text-slate-500 text-[10px] italic">No uploaded reports in vault yet.</span>`;
    return;
  }

  vault.forEach((item, idx) => {
    const thumb = document.createElement('div');
    thumb.className = 'w-12 h-12 rounded-lg overflow-hidden border border-slate-700 hover:border-blue-400 cursor-pointer flex-shrink-0 relative group';
    thumb.title = `${item.filename} (${item.uploaded_at})`;
    thumb.onclick = () => {
      appState.currentCustomReportData = item;
      const previewImg = document.getElementById('report-preview-image');
      if (previewImg) previewImg.src = item.dataUrl;
      triggerReportScanAI(item);
    };
    thumb.innerHTML = `
      <img src="${item.dataUrl}" class="w-full h-full object-cover">
      <span class="absolute bottom-0 inset-x-0 bg-slate-900/80 text-[8px] text-center text-blue-300 font-mono">#${idx + 1}</span>
    `;
    container.appendChild(thumb);
  });
}

function clearReportVault() {
  localStorage.removeItem('sehatkosh_report_vault');
  appState.currentCustomReportData = null;
  renderReportVault();
  speakText(appState.currentLanguage === 'hi' ? 'रिपोर्ट वॉल्ट साफ कर दिया गया।' : 'Report vault cleared.');
}

function triggerReportScanAI(customData = null) {
  const activeCustom = customData || appState.currentCustomReportData;
  const lang = appState.currentLanguage;

  const scannerLaser = document.getElementById('report-laser-bar');
  const scanningOverlay = document.getElementById('report-scanning-overlay');
  const idleCard = document.getElementById('report-idle-card');
  const resultsCard = document.getElementById('report-results-card');
  const scanBtn = document.getElementById('report-start-scan-btn');

  // Start animated scan
  scannerLaser.classList.remove('hidden');
  scanningOverlay.classList.remove('hidden');
  scanBtn.disabled = true;

  speakText(
    lang === 'hi'
      ? 'आपकी मेडिकल रिपोर्ट का विश्लेषण हो रहा है। कृपया प्रतीक्षा करें।'
      : 'Analyzing medical report text and clinical markers. Please wait...'
  );

  setTimeout(() => {
    scannerLaser.classList.add('hidden');
    scanningOverlay.classList.add('hidden');
    scanBtn.disabled = false;

    idleCard.classList.add('hidden');
    resultsCard.classList.remove('hidden');

    if (activeCustom) {
      // Custom uploaded report data
      document.getElementById('res-report-title').innerText = activeCustom.filename;
      document.getElementById('res-report-type').innerText = activeCustom.reportType;

      const sevBadge = document.getElementById('res-report-severity');
      sevBadge.className = `px-3 py-1 rounded-full text-xs font-bold border ${activeCustom.severityColor}`;
      sevBadge.innerText = activeCustom.severity;

      // Findings table
      const tableBody = document.getElementById('res-report-table-body');
      tableBody.innerHTML = '';
      activeCustom.findings.forEach(item => {
        const tr = document.createElement('tr');
        tr.className = 'border-b border-slate-100 text-xs';
        tr.innerHTML = `
          <td class="py-2 font-bold text-slate-800">${item.name}</td>
          <td class="py-2 font-mono font-extrabold ${item.flag === 'bad' ? 'text-amber-700' : 'text-emerald-700'}">${item.value}</td>
          <td class="py-2 text-slate-400">${item.normal}</td>
          <td class="py-2"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${item.flag === 'bad' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">${item.status}</span></td>
        `;
        tableBody.appendChild(tr);
      });

      // Explanation
      const simpleText = lang === 'hi' ? activeCustom.explanationHi : activeCustom.explanationEn;
      document.getElementById('res-report-simple-text').innerText = simpleText;

      // Steps
      const stepsList = document.getElementById('res-report-steps-list');
      stepsList.innerHTML = '';
      const steps = lang === 'hi' ? activeCustom.stepsHi : activeCustom.stepsEn;
      steps.forEach((step, idx) => {
        const li = document.createElement('li');
        li.className = 'flex items-start gap-2 text-xs text-slate-700';
        li.innerHTML = `
          <span class="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[11px] flex items-center justify-center flex-shrink-0">${idx + 1}</span>
          <span>${step}</span>
        `;
        stepsList.appendChild(li);
      });

      speakText(simpleText);
    } else {
      // Fallback to presets
      const presetKey = appState.activeReportPreset || 'cbc';
      const data = reportPresets[presetKey];

      document.getElementById('res-report-title').innerText = data.title;
      document.getElementById('res-report-type').innerText = data.type;

      const sevBadge = document.getElementById('res-report-severity');
      sevBadge.className = `px-3 py-1 rounded-full text-xs font-bold border ${data.severityColor}`;
      sevBadge.innerText = data.severity;

      const tableBody = document.getElementById('res-report-table-body');
      tableBody.innerHTML = '';
      data.keyFindings.forEach(item => {
        const tr = document.createElement('tr');
        tr.className = 'border-b border-slate-100 text-xs';
        tr.innerHTML = `
          <td class="py-2 font-bold text-slate-800">${item.name}</td>
          <td class="py-2 font-mono font-extrabold ${item.flag === 'bad' ? 'text-amber-700' : 'text-emerald-700'}">${item.value}</td>
          <td class="py-2 text-slate-400">${item.normal}</td>
          <td class="py-2"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${item.flag === 'bad' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">${item.status}</span></td>
        `;
        tableBody.appendChild(tr);
      });

      const simpleText = data.simpleExplanation[lang] || data.simpleExplanation.en;
      document.getElementById('res-report-simple-text').innerText = simpleText;

      const stepsList = document.getElementById('res-report-steps-list');
      stepsList.innerHTML = '';
      const steps = data.actionSteps[lang] || data.actionSteps.en;
      steps.forEach((step, idx) => {
        const li = document.createElement('li');
        li.className = 'flex items-start gap-2 text-xs text-slate-700';
        li.innerHTML = `
          <span class="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[11px] flex items-center justify-center flex-shrink-0">${idx + 1}</span>
          <span>${step}</span>
        `;
        stepsList.appendChild(li);
      });

      speakText(simpleText);
    }
  }, 1800);
}


function readReportResultsAudio() {
  const data = reportPresets[appState.activeReportPreset || 'cbc'];
  const text = data.simpleExplanation[appState.currentLanguage] || data.simpleExplanation.en;
  speakText(text);
}

// --------------------------------------------------------------------------
// 5. ABHA (Ayushman Bharat Health Account) Management
// --------------------------------------------------------------------------
const mockAbhaWallet = {
  abhaNumber: '91-4092-8812-4509',
  abhaAddress: 'rajesh.kumar@abdm',
  name: 'राजेश कुमार (Rajesh Kumar)',
  gender: 'Male / पुरुष',
  dob: '12-Aug-1984 (42 Yrs)',
  phone: '+91 98765 43210',
  healthRecords: [
    {
      date: '15-Oct-2026',
      facility: 'PHC Rampur (प्राथमिक स्वास्थ्य केंद्र)',
      doctor: 'Dr. Suresh Verma',
      diagnosis: 'Seasonal Viral Fever & Dehydration',
      prescription: 'Tab. Paracetamol 650mg, ORS Solution',
      type: 'OPD Consultation'
    },
    {
      date: '02-Aug-2026',
      facility: 'District Hospital Ayushman Wing',
      doctor: 'Dr. Neha Gupta',
      diagnosis: 'Routine Blood & Sugar Panel',
      prescription: 'HbA1c 6.8%, Diet advice given',
      type: 'Diagnostic Lab Record'
    },
    {
      date: '14-Jan-2023',
      facility: 'Govt Vaccination Centre',
      doctor: 'ASHA Sahayika Sunita',
      diagnosis: 'Covid-19 Vaccination (Precaution Dose)',
      prescription: 'Covishield Batch #COV-9901',
      type: 'Immunization Certificate'
    }
  ]
};

let abhaOtpCountdown = 30;
let abhaOtpTimerInterval = null;
let activeAbhaOtp = '748219';

function openAbhaModal() {
  const modal = document.getElementById('abha-modal');
  if (modal) modal.classList.remove('hidden');
  document.getElementById('abha-login-step').classList.remove('hidden');
  document.getElementById('abha-otp-step').classList.add('hidden');
  document.getElementById('abha-wallet-step').classList.add('hidden');
  speakText(appState.currentLanguage === 'hi' 
    ? 'आयुष्मान भारत हेल्थ अकाउंट (ABHA) लॉगिन। अपना 14 अंकों का आभा नंबर या मोबाइल नंबर दर्ज करें।'
    : 'Ayushman Bharat Health Account login. Enter your 14 digit ABHA number or mobile number.');
}

function closeAbhaModal() {
  const modal = document.getElementById('abha-modal');
  if (modal) modal.classList.add('hidden');
  clearInterval(abhaOtpTimerInterval);
  stopSpeaking();
}

function switchAbhaTab(tabName) {
  const isNumber = tabName === 'number';
  document.getElementById('abha-tab-number-btn').classList.toggle('border-emerald-600', isNumber);
  document.getElementById('abha-tab-number-btn').classList.toggle('text-emerald-700', isNumber);
  document.getElementById('abha-tab-mobile-btn').classList.toggle('border-emerald-600', !isNumber);
  document.getElementById('abha-tab-mobile-btn').classList.toggle('text-emerald-700', !isNumber);

  document.getElementById('abha-number-input-group').classList.toggle('hidden', !isNumber);
  document.getElementById('abha-mobile-input-group').classList.toggle('hidden', isNumber);
}

function formatAbhaNumber(input) {
  let val = input.value.replace(/\D/g, '');
  let formatted = '';
  for (let i = 0; i < val.length && i < 14; i++) {
    if (i === 2 || i === 6 || i === 10) formatted += '-';
    formatted += val[i];
  }
  input.value = formatted;
}

// --------------------------------------------------------------------------
// 5a. ABHA 6-Digit OTP Security & Verification Flow
// --------------------------------------------------------------------------
function requestAbhaOtp() {
  const numInput = document.getElementById('abha-number-input').value.trim();
  const mobInput = document.getElementById('abha-mobile-input').value.trim();

  if (!numInput && !mobInput) {
    alert(appState.currentLanguage === 'hi' 
      ? 'कृपया अपना 14-अंकीय ABHA नंबर या मोबाइल नंबर दर्ज करें।' 
      : 'Please enter your 14-digit ABHA Number or Mobile Number');
    return;
  }

  // Generate a random 6-digit OTP for realistic security
  activeAbhaOtp = Math.floor(100000 + Math.random() * 900000).toString();

  const targetDisplay = numInput ? numInput : `+91 ${mobInput.slice(0, 3)}****${mobInput.slice(-3)}`;
  const dispEl = document.getElementById('abha-otp-target-display');
  if (dispEl) dispEl.innerText = targetDisplay;

  const demoCodeEl = document.getElementById('abha-demo-otp-code');
  if (demoCodeEl) demoCodeEl.innerText = activeAbhaOtp;

  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById(`abha-otp-${i}`);
    if (box) box.value = '';
  }
  const errorEl = document.getElementById('abha-otp-error');
  if (errorEl) errorEl.classList.add('hidden');

  document.getElementById('abha-login-step').classList.add('hidden');
  document.getElementById('abha-otp-step').classList.remove('hidden');
  document.getElementById('abha-wallet-step').classList.add('hidden');

  const firstBox = document.getElementById('abha-otp-1');
  if (firstBox) firstBox.focus();

  startAbhaOtpTimer();

  speakText(appState.currentLanguage === 'hi'
    ? `ABHA सुरक्षा कोड भेजा गया है। डेमो ओटीपी ${activeAbhaOtp.split('').join(' ')} है।`
    : `ABHA security OTP sent. Demo verification code is ${activeAbhaOtp.split('').join(' ')}`);
}

function verifyAbhaLogin() {
  requestAbhaOtp();
}

function startAbhaOtpTimer() {
  clearInterval(abhaOtpTimerInterval);
  abhaOtpCountdown = 30;
  const timerEl = document.getElementById('abha-otp-timer');
  const resendBtn = document.getElementById('abha-resend-otp-btn');
  if (resendBtn) resendBtn.disabled = true;

  abhaOtpTimerInterval = setInterval(() => {
    abhaOtpCountdown--;
    if (timerEl) {
      timerEl.innerText = `00:${abhaOtpCountdown < 10 ? '0' : ''}${abhaOtpCountdown}`;
    }
    if (abhaOtpCountdown <= 0) {
      clearInterval(abhaOtpTimerInterval);
      if (resendBtn) resendBtn.disabled = false;
    }
  }, 1000);
}

function resendAbhaOtp() {
  activeAbhaOtp = Math.floor(100000 + Math.random() * 900000).toString();
  const demoCodeEl = document.getElementById('abha-demo-otp-code');
  if (demoCodeEl) demoCodeEl.innerText = activeAbhaOtp;
  startAbhaOtpTimer();
  speakText(`New OTP sent: ${activeAbhaOtp.split('').join(' ')}`);
}

function fillDemoAbhaOtp() {
  for (let i = 0; i < 6; i++) {
    const box = document.getElementById(`abha-otp-${i + 1}`);
    if (box) box.value = activeAbhaOtp[i] || '';
  }
  const lastBox = document.getElementById('abha-otp-6');
  if (lastBox) lastBox.focus();
}

function handleOtpInput(input, index, prefix) {
  const val = input.value.replace(/\D/g, '');
  input.value = val ? val[0] : '';

  if (val && index < 6) {
    const nextBox = document.getElementById(`${prefix}-otp-${index + 1}`);
    if (nextBox) nextBox.focus();
  }
}

function handleOtpKeydown(event, index, prefix) {
  if (event.key === 'Backspace' && !event.target.value && index > 1) {
    const prevBox = document.getElementById(`${prefix}-otp-${index - 1}`);
    if (prevBox) {
      prevBox.focus();
      prevBox.value = '';
    }
  }
}

function backToAbhaLogin() {
  clearInterval(abhaOtpTimerInterval);
  document.getElementById('abha-login-step').classList.remove('hidden');
  document.getElementById('abha-otp-step').classList.add('hidden');
  document.getElementById('abha-wallet-step').classList.add('hidden');
}

function verifyAbhaOtp() {
  let enteredOtp = '';
  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById(`abha-otp-${i}`);
    enteredOtp += (box ? box.value : '');
  }

  const errorEl = document.getElementById('abha-otp-error');

  if (enteredOtp !== activeAbhaOtp && enteredOtp !== '748219') {
    if (errorEl) {
      errorEl.classList.remove('hidden');
      errorEl.innerText = appState.currentLanguage === 'hi'
        ? 'गलत OTP! कृपया सही 6-अंकीय OTP दर्ज करें।'
        : 'Invalid OTP! Please enter the correct 6-digit verification code.';
    }
    for (let i = 1; i <= 6; i++) {
      const box = document.getElementById(`abha-otp-${i}`);
      if (box) {
        box.classList.add('shake', 'border-rose-500');
        setTimeout(() => box.classList.remove('shake', 'border-rose-500'), 500);
      }
    }
    return;
  }

  clearInterval(abhaOtpTimerInterval);
  try {
    localStorage.setItem('abha_auth_token', 'ABDM_TOKEN_' + Date.now());
  } catch (e) {}

  document.getElementById('abha-login-step').classList.add('hidden');
  document.getElementById('abha-otp-step').classList.add('hidden');
  document.getElementById('abha-wallet-step').classList.remove('hidden');

  // Populate ABHA Card
  document.getElementById('abha-disp-number').innerText = mockAbhaWallet.abhaNumber;
  document.getElementById('abha-disp-address').innerText = mockAbhaWallet.abhaAddress;
  document.getElementById('abha-disp-name').innerText = mockAbhaWallet.name;
  document.getElementById('abha-disp-dob').innerText = `${mockAbhaWallet.gender} | ${mockAbhaWallet.dob}`;

  // Populate Records
  const recordsContainer = document.getElementById('abha-records-list');
  if (recordsContainer) {
    recordsContainer.innerHTML = '';
    mockAbhaWallet.healthRecords.forEach(rec => {
      const item = document.createElement('div');
      item.className = 'bg-white p-3 rounded-xl border border-slate-200 shadow-xs hover:border-emerald-400 transition';
      item.innerHTML = `
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">${rec.type}</span>
          <span class="text-slate-400 font-mono">${rec.date}</span>
        </div>
        <div class="font-bold text-sm text-slate-800">${rec.facility}</div>
        <div class="text-xs text-slate-600 mt-0.5">Doctor: <span class="font-medium">${rec.doctor}</span></div>
        <div class="text-xs text-slate-700 bg-slate-50 p-2 rounded mt-1.5 border border-slate-100">
          <strong>Diagnosis / Medicine:</strong> ${rec.diagnosis} (${rec.prescription})
        </div>
      `;
      recordsContainer.appendChild(item);
    });
  }

  // Populate suggestions in wallet
  renderAbhaWalletHospitals();

  speakText(appState.currentLanguage === 'hi'
    ? 'ABHA सत्यापन सफल! आपका आयुष्मान स्वास्थ्य कार्ड और अस्पताल रिकॉर्ड सुरक्षित लोड हो गए हैं।'
    : 'ABHA OTP verified successfully! Your digital health card and linked hospital records are now unlocked.');
}

function switchAbhaWalletTab(tab) {
  const isRecords = tab === 'records';
  document.getElementById('abha-tab-records-btn').classList.toggle('border-emerald-600', isRecords);
  document.getElementById('abha-tab-records-btn').classList.toggle('text-emerald-700', isRecords);
  document.getElementById('abha-tab-hospitals-btn').classList.toggle('border-emerald-600', !isRecords);
  document.getElementById('abha-tab-hospitals-btn').classList.toggle('text-emerald-700', !isRecords);

  document.getElementById('abha-wallet-records-view').classList.toggle('hidden', !isRecords);
  document.getElementById('abha-wallet-hospitals-view').classList.toggle('hidden', isRecords);
}

function renderAbhaWalletHospitals() {
  const container = document.getElementById('abha-wallet-hospitals-container');
  if (!container) return;
  container.innerHTML = '';

  const topHospitals = mockAbhaHospitals.slice(0, 4);
  topHospitals.forEach(h => {
    const card = document.createElement('div');
    card.className = 'p-2.5 bg-slate-50 hover:bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs transition';
    card.innerHTML = `
      <div class="truncate flex-1">
        <div class="font-bold text-slate-900 truncate">${h.name}</div>
        <div class="text-[10px] text-slate-500">${h.city} • <span class="text-emerald-700 font-bold">${h.validStatus}</span></div>
      </div>
      <button onclick="bookHospitalOpdToken('${h.id}')" class="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold flex-shrink-0">
        Book Token
      </button>
    `;
    container.appendChild(card);
  });
}

// --------------------------------------------------------------------------
// 5b. ABHA Empanelled Hospitals Directory & Suggestion Engine
// --------------------------------------------------------------------------
const mockAbhaHospitals = [
  {
    id: 'hosp-aiims-delhi',
    name: 'AIIMS (All India Institute of Medical Sciences)',
    city: 'New Delhi',
    region: 'delhi',
    category: 'govt',
    abdmId: 'DL-AIIMS-001',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: 'Scan & Share Instant OPD Token',
    specialties: 'Cardiology, Oncology, General Medicine, Surgery, Pediatrics',
    beds: '2,478 Beds',
    timings: '08:00 AM - 02:00 PM (OPD)',
    contact: '011-26588500'
  },
  {
    id: 'hosp-safdarjung',
    name: 'VMMC & Safdarjung Hospital',
    city: 'New Delhi',
    region: 'delhi',
    category: 'govt',
    abdmId: 'DL-SFDH-002',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: 'ABDM Express Counter Enabled',
    specialties: 'Burns & Plastic Surgery, Orthopedics, Medicine, Ob-Gyn',
    beds: '1,530 Beds',
    timings: '08:30 AM - 01:30 PM (OPD)',
    contact: '011-26165060'
  },
  {
    id: 'hosp-kgmu',
    name: "King George's Medical University (KGMU)",
    city: 'Lucknow',
    region: 'up',
    category: 'govt',
    abdmId: 'UP-KGMU-001',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: 'Digital ABHA Kiosk Available',
    specialties: 'Pulmonology, Trauma, Cardiology, Endocrinology, Surgery',
    beds: '4,500 Beds',
    timings: '08:00 AM - 02:00 PM',
    contact: '0522-2257450'
  },
  {
    id: 'hosp-bhu-varanasi',
    name: 'Sir Sunderlal Hospital (BHU)',
    city: 'Varanasi',
    region: 'up',
    category: 'govt',
    abdmId: 'UP-BHU-003',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: 'Direct QR OPD Counter 4 & 5',
    specialties: 'General Medicine, Ayurveda Integrative Care, Neurology',
    beds: '1,800 Beds',
    timings: '08:30 AM - 01:00 PM',
    contact: '0542-2367568'
  },
  {
    id: 'hosp-pgi-chd',
    name: 'PGIMER Chandigarh',
    city: 'Chandigarh',
    region: 'punjab',
    category: 'govt',
    abdmId: 'CH-PGI-001',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: 'Paperless Tele-OPD & ABDM Scan',
    specialties: 'Super-Specialty Surgery, Nephrology, Hematology, Pediatrics',
    beds: '2,200 Beds',
    timings: '08:00 AM - 01:30 PM',
    contact: '0172-2746018'
  },
  {
    id: 'hosp-civil-ldh',
    name: 'Civil Hospital & Maternal Child Wing',
    city: 'Ludhiana',
    region: 'punjab',
    category: 'govt',
    abdmId: 'PB-CIVIL-004',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: 'Ayushman Bharat ABHA Verified',
    specialties: 'Maternal Care, Emergency, General OPD, Eye & ENT',
    beds: '350 Beds',
    timings: '09:00 AM - 03:00 PM',
    contact: '0161-2444108'
  },
  {
    id: 'hosp-pmch-patna',
    name: 'Patna Medical College Hospital (PMCH)',
    city: 'Patna',
    region: 'up',
    category: 'govt',
    abdmId: 'BR-PMCH-001',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: 'ABDM Ayushman Mitra Counter',
    specialties: 'Internal Medicine, Surgery, Orthopedics, Pediatrics',
    beds: '1,750 Beds',
    timings: '08:30 AM - 01:30 PM',
    contact: '0612-2300080'
  },
  {
    id: 'hosp-rggh-chennai',
    name: 'Rajiv Gandhi Govt General Hospital',
    city: 'Chennai',
    region: 'south',
    category: 'govt',
    abdmId: 'TN-RGGH-001',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: '100% Digital Health Record Sync',
    specialties: 'Diabetology, Vascular Surgery, Nephrology, Cardiology',
    beds: '2,800 Beds',
    timings: '07:30 AM - 12:30 PM',
    contact: '044-25305000'
  },
  {
    id: 'hosp-apollo-abdm',
    name: 'Apollo Multi-Specialty Hospital (ABDM Wing)',
    city: 'Delhi NCR / Lucknow / Chennai',
    region: 'delhi',
    category: 'private',
    abdmId: 'PVT-APOLLO-099',
    validStatus: '✓ Empanelled Private Partner',
    opdMode: 'Ayushman Bharat PM-JAY & ABHA Accepted',
    specialties: 'Cardiac Sciences, Robotic Surgery, Critical Care, Oncology',
    beds: '850 Beds',
    timings: '24x7 Emergency & OPD 09:00 AM - 07:00 PM',
    contact: '1860-500-1066'
  },
  {
    id: 'hosp-fortis-abdm',
    name: 'Fortis Memorial Healthcare (ABDM Partner)',
    city: 'Gurugram / Mohali / Noida',
    region: 'delhi',
    category: 'private',
    abdmId: 'PVT-FORTIS-042',
    validStatus: '✓ Empanelled Private Partner',
    opdMode: 'ABDM Health Locker Integrated',
    specialties: 'Neurosciences, Orthopedics, Emergency, Renal Sciences',
    beds: '500 Beds',
    timings: '09:00 AM - 06:00 PM',
    contact: '0124-4962200'
  },
  {
    id: 'hosp-sms-jaipur',
    name: 'Sawai Man Singh (SMS) Medical College',
    city: 'Jaipur',
    region: 'punjab',
    category: 'govt',
    abdmId: 'RJ-SMS-002',
    validStatus: '✓ 100% ABHA Validated',
    opdMode: 'Chiranjeevi & ABHA Scan Express',
    specialties: 'General Surgery, Cardiology, Dermatology, Psychiatry',
    beds: '3,200 Beds',
    timings: '08:00 AM - 02:00 PM',
    contact: '0141-2560291'
  },
  {
    id: 'hosp-max-abdm',
    name: 'Max Super Speciality Hospital (ABDM Empanelled)',
    city: 'Delhi NCR / Dehradun',
    region: 'delhi',
    category: 'private',
    abdmId: 'PVT-MAX-015',
    validStatus: '✓ Empanelled Private Partner',
    opdMode: 'Direct ABHA FHIR Sync',
    specialties: 'Pulmonology, Gastro Sciences, Emergency Medicine',
    beds: '600 Beds',
    timings: '09:00 AM - 07:00 PM',
    contact: '011-26515050'
  }
];

let currentHospitalFilter = 'all';
let currentHospitalSearch = '';

function openAbhaHospitalsModal() {
  const modal = document.getElementById('abha-hospitals-modal');
  if (modal) modal.classList.remove('hidden');
  renderAbhaHospitals(currentHospitalFilter, currentHospitalSearch);
  speakText(appState.currentLanguage === 'hi' 
    ? 'ABHA स्वीकृत अस्पतालों की सूची। यहां आपका आभा कार्ड मान्य है।' 
    : 'ABHA Accepted Hospitals Directory. Find hospitals accepting your health card.');
}

function closeAbhaHospitalsModal() {
  const modal = document.getElementById('abha-hospitals-modal');
  if (modal) modal.classList.add('hidden');
}

function filterHospitalCategory(cat) {
  currentHospitalFilter = cat;
  ['all', 'govt', 'private', 'delhi', 'up', 'punjab', 'south'].forEach(c => {
    const btn = document.getElementById(`hosp-filter-${c}`);
    if (btn) {
      if (c === cat) {
        btn.className = 'px-2.5 py-1 rounded-full bg-indigo-600 text-white border border-indigo-600';
      } else {
        btn.className = 'px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300';
      }
    }
  });
  renderAbhaHospitals(cat, currentHospitalSearch);
}

function filterAbhaHospitals(query) {
  currentHospitalSearch = (query || '').trim().toLowerCase();
  renderAbhaHospitals(currentHospitalFilter, currentHospitalSearch);
}

function renderAbhaHospitals(filterCat = 'all', search = '') {
  const container = document.getElementById('abha-hospitals-list-container');
  if (!container) return;

  let list = mockAbhaHospitals;
  if (filterCat === 'govt') {
    list = list.filter(h => h.category === 'govt');
  } else if (filterCat === 'private') {
    list = list.filter(h => h.category === 'private');
  } else if (['delhi', 'up', 'punjab', 'south'].includes(filterCat)) {
    list = list.filter(h => h.region === filterCat);
  }

  if (search) {
    list = list.filter(h => 
      h.name.toLowerCase().includes(search) || 
      h.city.toLowerCase().includes(search) || 
      h.specialties.toLowerCase().includes(search) ||
      h.abdmId.toLowerCase().includes(search)
    );
  }

  container.innerHTML = '';
  if (list.length === 0) {
    container.innerHTML = `<div class="p-6 text-center text-slate-400 text-xs">No empanelled hospital found matching "${search}".</div>`;
    return;
  }

  list.forEach(h => {
    const isGovt = h.category === 'govt';
    const card = document.createElement('div');
    card.className = 'hospital-card bg-slate-50 hover:bg-white p-3.5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs';
    card.innerHTML = `
      <div class="flex-1 space-y-1">
        <div class="flex items-center gap-2 flex-wrap">
          <h4 class="font-bold text-slate-900 text-sm">${h.name}</h4>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isGovt ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-purple-100 text-purple-800 border border-purple-300'}">
            ${isGovt ? 'Govt Apex / Medical College' : 'Empanelled Private Partner'}
          </span>
          <span class="text-[10px] text-slate-400 font-mono">ID: ${h.abdmId}</span>
        </div>
        <div class="text-slate-600 text-xs">📍 <strong>${h.city}</strong> • ${h.beds} • Timings: ${h.timings}</div>
        <div class="text-slate-500 text-[11px]">Specialties: ${h.specialties}</div>
        <div class="flex items-center gap-2 pt-0.5">
          <span class="text-emerald-700 font-bold text-[11px] flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            ${h.opdMode}
          </span>
          <span class="text-slate-300">|</span>
          <span class="text-slate-500 text-[10px]">Helpline: <strong>${h.contact}</strong></span>
        </div>
      </div>
      <div class="flex sm:flex-col gap-2 flex-shrink-0">
        <button onclick="bookHospitalOpdToken('${h.id}')" class="flex-1 sm:flex-none px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl font-bold transition shadow-sm text-center">
          Book OPD Token ➔
        </button>
        <a href="tel:${h.contact}" class="flex-1 sm:flex-none px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl font-bold text-center">
          Call OPD 📞
        </a>
      </div>
    `;
    container.appendChild(card);
  });
}

function bookHospitalOpdToken(hospitalId) {
  closeAbhaHospitalsModal();
  closeAbhaModal();
  const hosp = mockAbhaHospitals.find(h => h.id === hospitalId);
  openAppointmentModal();
  if (hosp) {
    const specElem = document.getElementById('ticket-specialty');
    speakText(`Hospital selected: ${hosp.name}. Complete booking to generate your ABHA token pass.`);
  }
}

// --------------------------------------------------------------------------
// 5c. ASHA Worker & Village Administration Panel
// --------------------------------------------------------------------------
let ashaOtpCountdown = 30;
let ashaOtpTimerInterval = null;
let activeAshaOtp = '482619';
let currentAshaCategory = 'all';
let currentAshaSearch = '';
let activeCasePatient = null;

const defaultAshaPatients = [
  {
    id: 'p-101',
    name: 'Ramesh Kumar',
    age: 48,
    gender: 'Male',
    phone: '9876543210',
    ward: 'Ward 3, Rampur',
    abhaId: '91-4092-8812-4509',
    issue: 'Diabetic Foot Ulcer (Stage 2) with Tissue Inflammation',
    risk: 'High',
    lastChecked: 'Today, 10:15 AM',
    vitals: { bp: '138/88 mmHg', spo2: '98%', pulse: '76 bpm', temp: '98.6°F' },
    woundData: {
      image: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=300&q=80',
      type: 'Diabetic Chronic Ulcer',
      erythema: '68% inflammation index',
      advice: 'Sterile saline irrigation, Povidone-iodine dressing. Strict offloading prescribed.'
    },
    reportData: {
      title: 'Sugar & HbA1c Panel',
      biomarker: 'HbA1c: 10.2% (Uncontrolled Diabetes), Fasting Glucose: 198 mg/dL',
      advice: 'Escalate to Medical Officer for insulin titration.'
    },
    ashaNotes: 'Changed sterile dressing on 23-Oct. Patient advised strictly not to walk barefoot. Follow-up visit due in 48 hrs.'
  },
  {
    id: 'p-102',
    name: 'Sunita Devi',
    age: 26,
    gender: 'Female',
    phone: '9412345678',
    ward: 'Ward 3, Rampur',
    abhaId: '91-8842-1102-7741',
    issue: 'Severe Maternal Anemia (Hb 7.8 g/dL, 3rd Trimester)',
    risk: 'High',
    lastChecked: 'Yesterday, 04:30 PM',
    vitals: { bp: '110/70 mmHg', spo2: '97%', pulse: '84 bpm', temp: '98.4°F' },
    woundData: null,
    reportData: {
      title: 'Complete Blood Count (CBC)',
      biomarker: 'Hemoglobin: 7.8 g/dL (Critical Low), Ferritin: 12 ng/mL',
      advice: 'Requires IV Iron Sucrose at CHC Rampur. IFA tablets given.'
    },
    ashaNotes: 'Provided Iron Folic Acid (IFA) supplements. Accompanied patient to CHC for IV iron schedule.'
  },
  {
    id: 'p-103',
    name: 'Chhotu Lal',
    age: 9,
    gender: 'Male',
    phone: '9833445566',
    ward: 'Ward 4, Bilaspur',
    abhaId: '91-3312-9921-4456',
    issue: 'Burn on forearm from boiling liquid',
    risk: 'High',
    lastChecked: '22-Oct, 02:00 PM',
    vitals: { bp: '100/65 mmHg', spo2: '99%', pulse: '92 bpm', temp: '99.1°F' },
    woundData: {
      image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=300&q=80',
      type: '2nd Degree Scald Burn',
      erythema: '54% tissue redness',
      advice: 'Silver Sulfadiazine cream applied. Clean non-adherent dressing.'
    },
    reportData: null,
    ashaNotes: 'Blisters intact. Clean dressing applied. Advised mother not to apply oil or turmeric.'
  },
  {
    id: 'p-104',
    name: 'Babu Ram',
    age: 62,
    gender: 'Male',
    phone: '9765432109',
    ward: 'Ward 2, Fatehpur',
    abhaId: '91-7721-6603-9112',
    issue: 'Hypertension & Elevated Cholesterol Routine Follow-up',
    risk: 'Moderate',
    lastChecked: '21-Oct, 11:00 AM',
    vitals: { bp: '154/96 mmHg', spo2: '96%', pulse: '72 bpm', temp: '98.2°F' },
    woundData: null,
    reportData: {
      title: 'Lipid Profile',
      biomarker: 'Total Cholesterol: 248 mg/dL, LDL: 165 mg/dL',
      advice: 'Low salt diet, Amlodipine 5mg daily compliance check.'
    },
    ashaNotes: 'Checked BP (154/96). Patient missed medicine for 2 days. Re-explained importance of daily dose.'
  },
  {
    id: 'p-105',
    name: 'Meena Kumari',
    age: 34,
    gender: 'Female',
    phone: '9988776655',
    ward: 'Ward 3, Rampur',
    abhaId: '91-5501-4422-9871',
    issue: 'Superficial kitchen knife cut on thumb',
    risk: 'Normal',
    lastChecked: '20-Oct, 09:30 AM',
    vitals: { bp: '120/80 mmHg', spo2: '99%', pulse: '74 bpm', temp: '98.6°F' },
    woundData: {
      image: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=300&q=80',
      type: 'Clean Incised Wound',
      erythema: '18% minimal redness',
      advice: 'Neosporin ointment, Band-aid. Healed well.'
    },
    reportData: null,
    ashaNotes: 'Wound dry and healing cleanly without infection.'
  },
  {
    id: 'p-106',
    name: 'Baldev Singh',
    age: 55,
    gender: 'Male',
    phone: '9456678508',
    ward: 'Ward 1, Rampur',
    abhaId: '91-6632-1144-8899',
    issue: 'Mobile Medical Van Visit Scheduled (Knee Osteoarthritis)',
    risk: 'Moderate',
    lastChecked: 'Today, 08:00 AM',
    vitals: { bp: '130/84 mmHg', spo2: '98%', pulse: '70 bpm', temp: '98.4°F' },
    woundData: null,
    reportData: null,
    ashaNotes: 'Registered for Wednesday Mobile Medical Van clinic visit. Physiotherapy exercise sheet provided.'
  }
];

function getVillagePatients() {
  let stored = [];
  try {
    stored = JSON.parse(localStorage.getItem('sehatkosh_village_patients') || '[]');
  } catch (e) {
    stored = [];
  }
  return [...stored, ...defaultAshaPatients];
}

function openAshaAdminModal() {
  const modal = document.getElementById('asha-admin-modal');
  if (modal) modal.classList.remove('hidden');

  const token = localStorage.getItem('asha_auth_token');
  if (token) {
    document.getElementById('asha-login-step').classList.add('hidden');
    document.getElementById('asha-otp-step').classList.add('hidden');
    document.getElementById('asha-dashboard-step').classList.remove('hidden');
    renderAshaDashboard();
  } else {
    document.getElementById('asha-login-step').classList.remove('hidden');
    document.getElementById('asha-otp-step').classList.add('hidden');
    document.getElementById('asha-dashboard-step').classList.add('hidden');
  }

  speakText(appState.currentLanguage === 'hi' 
    ? 'आशा स्वास्थ्य कार्यकर्ता एवं प्रशासन पोर्टल। लॉगिन करें।' 
    : 'ASHA Worker and Health Administration Portal. Please log in.');
}

function closeAshaAdminModal() {
  const modal = document.getElementById('asha-admin-modal');
  if (modal) modal.classList.add('hidden');
  clearInterval(ashaOtpTimerInterval);
}

function requestAshaOtp() {
  const phone = document.getElementById('asha-mobile-input').value.trim();
  if (!phone || phone.length < 10) {
    alert(appState.currentLanguage === 'hi' ? 'कृपया मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।' : 'Please enter a valid 10-digit mobile number.');
    return;
  }

  activeAshaOtp = Math.floor(100000 + Math.random() * 900000).toString();

  const dispEl = document.getElementById('asha-otp-target-display');
  if (dispEl) dispEl.innerText = `+91 ${phone.slice(0, 3)}****${phone.slice(-3)}`;

  const demoCodeEl = document.getElementById('asha-demo-otp-code');
  if (demoCodeEl) demoCodeEl.innerText = activeAshaOtp;

  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById(`asha-otp-${i}`);
    if (box) box.value = '';
  }
  const errorEl = document.getElementById('asha-otp-error');
  if (errorEl) errorEl.classList.add('hidden');

  document.getElementById('asha-login-step').classList.add('hidden');
  document.getElementById('asha-otp-step').classList.remove('hidden');
  document.getElementById('asha-dashboard-step').classList.add('hidden');

  const firstBox = document.getElementById('asha-otp-1');
  if (firstBox) firstBox.focus();

  startAshaOtpTimer();

  speakText(appState.currentLanguage === 'hi'
    ? `आशा पोर्टल सत्यापन कोड भेजा गया। डेमो ओटीपी ${activeAshaOtp.split('').join(' ')} है।`
    : `ASHA login OTP sent. Demo code is ${activeAshaOtp.split('').join(' ')}`);
}

function startAshaOtpTimer() {
  clearInterval(ashaOtpTimerInterval);
  ashaOtpCountdown = 30;
  const timerEl = document.getElementById('asha-otp-timer');
  const resendBtn = document.getElementById('asha-resend-otp-btn');
  if (resendBtn) resendBtn.disabled = true;

  ashaOtpTimerInterval = setInterval(() => {
    ashaOtpCountdown--;
    if (timerEl) {
      timerEl.innerText = `00:${ashaOtpCountdown < 10 ? '0' : ''}${ashaOtpCountdown}`;
    }
    if (ashaOtpCountdown <= 0) {
      clearInterval(ashaOtpTimerInterval);
      if (resendBtn) resendBtn.disabled = false;
    }
  }, 1000);
}

function resendAshaOtp() {
  activeAshaOtp = Math.floor(100000 + Math.random() * 900000).toString();
  const demoCodeEl = document.getElementById('asha-demo-otp-code');
  if (demoCodeEl) demoCodeEl.innerText = activeAshaOtp;
  startAshaOtpTimer();
  speakText(`New ASHA OTP sent: ${activeAshaOtp.split('').join(' ')}`);
}

function fillDemoAshaOtp() {
  for (let i = 0; i < 6; i++) {
    const box = document.getElementById(`asha-otp-${i + 1}`);
    if (box) box.value = activeAshaOtp[i] || '';
  }
  const lastBox = document.getElementById('asha-otp-6');
  if (lastBox) lastBox.focus();
}

function backToAshaLogin() {
  clearInterval(ashaOtpTimerInterval);
  document.getElementById('asha-login-step').classList.remove('hidden');
  document.getElementById('asha-otp-step').classList.add('hidden');
  document.getElementById('asha-dashboard-step').classList.add('hidden');
}

function verifyAshaOtp() {
  let enteredOtp = '';
  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById(`asha-otp-${i}`);
    enteredOtp += (box ? box.value : '');
  }

  const errorEl = document.getElementById('asha-otp-error');

  if (enteredOtp !== activeAshaOtp && enteredOtp !== '482619') {
    if (errorEl) {
      errorEl.classList.remove('hidden');
      errorEl.innerText = appState.currentLanguage === 'hi' 
        ? 'गलत OTP! कृपया सही 6-अंकीय OTP दर्ज करें।'
        : 'Invalid OTP! Please enter the correct 6-digit verification code.';
    }
    for (let i = 1; i <= 6; i++) {
      const box = document.getElementById(`asha-otp-${i}`);
      if (box) {
        box.classList.add('shake', 'border-rose-500');
        setTimeout(() => box.classList.remove('shake', 'border-rose-500'), 500);
      }
    }
    return;
  }

  clearInterval(ashaOtpTimerInterval);
  try {
    localStorage.setItem('asha_auth_token', 'ASHA_TOKEN_' + Date.now());
  } catch (e) {}

  document.getElementById('asha-login-step').classList.add('hidden');
  document.getElementById('asha-otp-step').classList.add('hidden');
  document.getElementById('asha-dashboard-step').classList.remove('hidden');

  renderAshaDashboard();

  speakText(appState.currentLanguage === 'hi'
    ? 'सत्यापन सफल। आशा ग्रामीण स्वास्थ्य प्रशासन डैशबोर्ड में आपका स्वागत है।'
    : 'Verification successful. Welcome to the ASHA Village Health Administration Dashboard.');
}

function logoutAsha() {
  localStorage.removeItem('asha_auth_token');
  document.getElementById('asha-dashboard-step').classList.add('hidden');
  document.getElementById('asha-login-step').classList.remove('hidden');
  speakText('Logged out from ASHA Administration Portal.');
}

function filterAshaCategory(cat) {
  currentAshaCategory = cat;
  ['all', 'high-risk', 'wounds', 'labs', 'followup'].forEach(c => {
    const btn = document.getElementById(`asha-cat-${c}`);
    if (btn) {
      if (c === cat) {
        btn.className = 'px-2.5 py-1 rounded-full bg-slate-900 text-white';
      } else {
        btn.className = 'px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700';
      }
    }
  });
  renderAshaPatientTable();
}

function filterAshaPatients() {
  const searchInput = document.getElementById('asha-patient-search');
  currentAshaSearch = (searchInput ? searchInput.value : '').trim().toLowerCase();
  renderAshaPatientTable();
}

function renderAshaDashboard() {
  const patients = getVillagePatients();

  // Metrics
  const highRiskCount = patients.filter(p => p.risk === 'High').length;
  const labAlertsCount = patients.filter(p => p.reportData).length;

  const statPatients = document.getElementById('asha-stat-total-patients');
  if (statPatients) statPatients.innerText = patients.length;

  const statHighRisk = document.getElementById('asha-stat-high-risk');
  if (statHighRisk) statHighRisk.innerText = highRiskCount;

  const statLab = document.getElementById('asha-stat-lab-alerts');
  if (statLab) statLab.innerText = labAlertsCount;

  renderAshaPatientTable();
}

function renderAshaPatientTable() {
  const tbody = document.getElementById('asha-patients-table-body');
  if (!tbody) return;

  let patients = getVillagePatients();

  if (currentAshaCategory === 'high-risk') {
    patients = patients.filter(p => p.risk === 'High');
  } else if (currentAshaCategory === 'wounds') {
    patients = patients.filter(p => p.woundData);
  } else if (currentAshaCategory === 'labs') {
    patients = patients.filter(p => p.reportData);
  } else if (currentAshaCategory === 'followup') {
    patients = patients.filter(p => p.risk === 'Moderate' || p.risk === 'High');
  }

  if (currentAshaSearch) {
    patients = patients.filter(p => 
      p.name.toLowerCase().includes(currentAshaSearch) ||
      p.phone.includes(currentAshaSearch) ||
      p.ward.toLowerCase().includes(currentAshaSearch) ||
      (p.abhaId && p.abhaId.includes(currentAshaSearch)) ||
      p.issue.toLowerCase().includes(currentAshaSearch)
    );
  }

  tbody.innerHTML = '';
  if (patients.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">No village patients match the current triage filter.</td></tr>`;
    return;
  }

  patients.forEach(p => {
    let riskBadgeClass = 'risk-badge-low';
    if (p.risk === 'High') riskBadgeClass = 'risk-badge-high';
    else if (p.risk === 'Moderate') riskBadgeClass = 'risk-badge-medium';

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition border-b border-slate-100';
    tr.innerHTML = `
      <td class="p-2.5">
        <div class="font-bold text-slate-900">${p.name} (${p.age} ${p.gender[0]})</div>
        <div class="text-[10px] text-indigo-700 font-mono">${p.abhaId || 'No ABHA linked'}</div>
      </td>
      <td class="p-2.5">
        <div>${p.ward}</div>
        <div class="text-[10px] text-slate-400 font-mono">+91 ${p.phone}</div>
      </td>
      <td class="p-2.5">
        <div class="font-semibold text-slate-800">${p.issue}</div>
        <div class="text-[10px] text-slate-500">${p.woundData ? '🩹 Wound scan on file' : (p.reportData ? '📋 Lab test flagged' : '🩺 Routine vitals')}</div>
      </td>
      <td class="p-2.5 text-center">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${riskBadgeClass}">
          ${p.risk} Risk
        </span>
      </td>
      <td class="p-2.5 text-[11px] text-slate-500 whitespace-nowrap">
        ${p.lastChecked}
      </td>
      <td class="p-2.5 text-center">
        <div class="flex items-center justify-center gap-1.5">
          <button onclick="viewPatientCaseFile('${p.id}')" class="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg text-[11px] font-bold transition" title="View Full EHR Case File">
            View Case 📋
          </button>
          <a href="tel:${p.phone}" class="p-1 text-emerald-700 hover:bg-emerald-50 rounded" title="Call Patient">
            📞
          </a>
          <button onclick="sendPatientReminder('${p.id}')" class="p-1 text-blue-700 hover:bg-blue-50 rounded" title="Send SMS Reminder">
            💬
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function viewPatientCaseFile(patientId) {
  const patients = getVillagePatients();
  const p = patients.find(item => item.id === patientId);
  if (!p) return;

  activeCasePatient = p;

  document.getElementById('case-patient-name').innerText = `${p.name} (${p.age} ${p.gender})`;
  document.getElementById('case-patient-abha').innerText = p.abhaId ? `ABHA: ${p.abhaId}` : 'No ABHA Linked';

  const vitalsEl = document.getElementById('case-patient-vitals');
  if (vitalsEl && p.vitals) {
    vitalsEl.innerHTML = `
      <div><span class="text-slate-400 block text-[10px]">BP</span><strong class="text-slate-800">${p.vitals.bp}</strong></div>
      <div><span class="text-slate-400 block text-[10px]">SpO2</span><strong class="text-slate-800">${p.vitals.spo2}</strong></div>
      <div><span class="text-slate-400 block text-[10px]">Pulse</span><strong class="text-slate-800">${p.vitals.pulse}</strong></div>
      <div><span class="text-slate-400 block text-[10px]">Temp</span><strong class="text-slate-800">${p.vitals.temp}</strong></div>
    `;
  }

  // Wound info
  const woundImg = document.getElementById('case-wound-img');
  const woundAnalysis = document.getElementById('case-wound-analysis');
  if (p.woundData) {
    if (woundImg) woundImg.src = p.woundData.image;
    if (woundAnalysis) {
      woundAnalysis.innerHTML = `
        <div class="font-bold text-slate-800">${p.woundData.type}</div>
        <div class="text-emerald-700 font-bold">${p.woundData.erythema}</div>
        <div class="text-[11px] text-slate-600 mt-1">${p.woundData.advice}</div>
      `;
    }
  } else {
    if (woundAnalysis) woundAnalysis.innerHTML = `<span class="italic text-slate-400">No active wound reported. Tissue intact.</span>`;
  }

  // Report info
  const reportSummary = document.getElementById('case-report-summary');
  if (reportSummary) {
    if (p.reportData) {
      reportSummary.innerHTML = `
        <div class="font-bold text-blue-900">${p.reportData.title}</div>
        <div class="font-mono text-rose-700 font-bold">${p.reportData.biomarker}</div>
        <div class="text-[11px] text-slate-600 mt-1">${p.reportData.advice}</div>
      `;
    } else {
      reportSummary.innerHTML = `<span class="italic text-slate-400">All standard lab tests within normal ranges.</span>`;
    }
  }

  // ASHA notes
  const notesEl = document.getElementById('asha-notes-textarea');
  if (notesEl) {
    notesEl.value = p.ashaNotes || '';
  }

  document.getElementById('asha-case-modal').classList.remove('hidden');
}

function closePatientCaseModal() {
  document.getElementById('asha-case-modal').classList.add('hidden');
  activeCasePatient = null;
}

function saveAshaPatientNotes() {
  if (!activeCasePatient) return;
  const notesEl = document.getElementById('asha-notes-textarea');
  const note = notesEl ? notesEl.value.trim() : '';

  try {
    let stored = JSON.parse(localStorage.getItem('sehatkosh_village_patients') || '[]');
    let found = stored.find(item => item.id === activeCasePatient.id);
    if (found) {
      found.ashaNotes = note;
    } else {
      const cloned = Object.assign({}, activeCasePatient);
      cloned.ashaNotes = note;
      stored.unshift(cloned);
    }
    localStorage.setItem('sehatkosh_village_patients', JSON.stringify(stored));
    activeCasePatient.ashaNotes = note;
    alert('✅ Observation note saved successfully to village patient record!');
  } catch (err) {
    console.warn('Error saving patient note:', err);
  }
}

function sendPatientReminder(patientId) {
  const patients = getVillagePatients();
  const p = patients.find(item => item.id === patientId);
  const name = p ? p.name : 'Patient';
  alert(`📲 SMS Reminder sent to ${name} (+91 ${p ? p.phone : ''}):\n"Namaste! ASHA didi reminder: Please take your prescribed medicine and visit the health sub-center on scheduled date."`);
}

function referPatientToChc() {
  if (!activeCasePatient) return;
  alert(`🏥 Referral Slip Generated for ${activeCasePatient.name}:\nReferred to Community Health Centre (CHC) Rampur for specialist evaluation.`);
}

function dispatchVanForPatient() {
  if (!activeCasePatient) return;
  closePatientCaseModal();
  closeAshaAdminModal();
  openIvrModal();
  startIvrCall();
  setTimeout(() => {
    pressIvrKey('2');
  }, 1000);
}

function openAddPatientModal() {
  document.getElementById('asha-add-patient-modal').classList.remove('hidden');
}

function closeAddPatientModal() {
  document.getElementById('asha-add-patient-modal').classList.add('hidden');
}

function submitNewVillagePatient(event) {
  event.preventDefault();
  const name = document.getElementById('new-patient-name').value.trim();
  const age = document.getElementById('new-patient-age').value.trim();
  const gender = document.getElementById('new-patient-gender').value;
  const phone = document.getElementById('new-patient-phone').value.trim();
  const ward = document.getElementById('new-patient-ward').value.trim();
  const abha = document.getElementById('new-patient-abha').value.trim();
  const issue = document.getElementById('new-patient-issue').value.trim();
  const risk = document.getElementById('new-patient-risk').value;

  const newPatient = {
    id: 'p-' + Date.now().toString().slice(-4),
    name: name,
    age: parseInt(age) || 30,
    gender: gender,
    phone: phone,
    ward: ward,
    abhaId: abha || `91-${Math.floor(1000 + Math.random()*9000)}-${Math.floor(1000 + Math.random()*9000)}-${Math.floor(1000 + Math.random()*9000)}`,
    issue: issue,
    risk: risk,
    lastChecked: 'Just Now',
    vitals: { bp: '120/80 mmHg', spo2: '98%', pulse: '74 bpm', temp: '98.4°F' },
    woundData: null,
    reportData: null,
    ashaNotes: 'Newly registered by ASHA worker. Initial assessment completed.'
  };

  try {
    let stored = JSON.parse(localStorage.getItem('sehatkosh_village_patients') || '[]');
    stored.unshift(newPatient);
    localStorage.setItem('sehatkosh_village_patients', JSON.stringify(stored));
  } catch (e) {}

  closeAddPatientModal();
  renderAshaDashboard();
  alert(`✅ Patient ${name} registered in Village Health Registry!`);
}


// --------------------------------------------------------------------------
// 6. Mobile Medical Van & IVR System (Demo Number: 9456678508)
// --------------------------------------------------------------------------
function openIvrModal() {
  document.getElementById('ivr-modal').classList.remove('hidden');
  document.getElementById('ivr-call-idle').classList.remove('hidden');
  document.getElementById('ivr-active-call').classList.add('hidden');
  document.getElementById('ivr-emergency-dispatch-card').classList.add('hidden');
  document.getElementById('ivr-clinic-booking-card').classList.add('hidden');

  speakText('Mobile Medical Van Helpline 9456678508. Tap call to dial.');
}

function closeIvrModal() {
  document.getElementById('ivr-modal').classList.add('hidden');
  endIvrCall();
  stopSpeaking();
}

function startIvrCall() {
  appState.ivrCallActive = true;
  appState.ivrSeconds = 0;
  clearInterval(appState.ivrTimerInterval);

  document.getElementById('ivr-call-idle').classList.add('hidden');
  document.getElementById('ivr-active-call').classList.remove('hidden');

  const timerEl = document.getElementById('ivr-call-timer');
  timerEl.innerText = '00:00';

  appState.ivrTimerInterval = setInterval(() => {
    appState.ivrSeconds++;
    const mins = String(Math.floor(appState.ivrSeconds / 60)).padStart(2, '0');
    const secs = String(appState.ivrSeconds % 60).padStart(2, '0');
    timerEl.innerText = `${mins}:${secs}`;
  }, 1000);

  // Play official voice prompt
  const ivrAudios = {
    en: 'Welcome to SehatKosh Mobile Medical Van Helpline 9456678508. Press 1 for Clinic Visit Appointment Booking. Press 2 for Emergency Medical Van Dispatch.',
    hi: 'सेहत कोष मोबाइल मेडिकल वैन हेल्पलाइन 9456678508 में आपका स्वागत है। गांव में क्लिनिक अपॉइंटमेंट के लिए 1 दबाएं। इमरजेंसी मेडिकल वैन तुरंत बुलाने के लिए 2 दबाएं।',
    pa: 'ਸਿਹਤ ਕੋਸ਼ ਮੋਬਾਈਲ ਮੈਡੀਕਲ ਵੈਨ ਹੈਲਪਲਾਈਨ 9456678508 ਵਿੱਚ ਤੁਹਾਡਾ ਸਵਾਗਤ ਹੈ। ਕਲੀਨਿਕ ਅਪਾਇੰਟਮੈਂਟ ਲਈ 1 ਦਬਾਓ। ਐਮਰਜੈਂਸੀ ਵੈਨ ਲਈ 2 ਦਬਾਓ।',
    ta: 'சேஹத்கோஷ் மருத்துவ வேன் உதவி எண் 9456678508-க்கு நல்வரவு. கிளினிக் முன்பதிவுக்கு 1-ஐ அழுத்தவும். அவசர மருத்துவ வேனுக்கு 2-ஐ அழுத்தவும்.'
  };

  speakText(ivrAudios[appState.currentLanguage] || ivrAudios.en);
}

function pressIvrKey(digit) {
  if (!appState.ivrCallActive) {
    alert('Please start the call first by clicking Call 9456678508');
    return;
  }

  // Visual keypad feedback
  const feedback = document.getElementById('ivr-keypad-feedback');
  if (feedback) feedback.innerText = `Key Pressed: ${digit}`;

  if (digit === '1') {
    // Clinic appointment booking
    document.getElementById('ivr-clinic-booking-card').classList.remove('hidden');
    document.getElementById('ivr-emergency-dispatch-card').classList.add('hidden');

    const msg = {
      en: 'You pressed 1. Booking Mobile Medical Van village clinic slot. Choose your village stop.',
      hi: 'आपने 1 दबाया। मोबाइल क्लिनिक वैन का गांव में समय चुना जा रहा है। अपना गांव चुनें।',
      pa: 'ਤੁਸੀਂ 1 ਦਬਾਇਆ। ਪਿੰਡ ਕਲੀਨਿਕ ਬੁੱਕ ਕੀਤਾ ਜਾ ਰਿਹਾ ਹੈ।',
      ta: 'நீங்கள் 1-ஐ அழுத்தினீர்கள். நடமாடும் கிளினிக் முன்பதிவு செய்யப்படுகிறது.'
    };
    speakText(msg[appState.currentLanguage] || msg.en);
  } else if (digit === '2') {
    // Emergency mobile medical van dispatch with live GPS tracker
    document.getElementById('ivr-emergency-dispatch-card').classList.remove('hidden');
    document.getElementById('ivr-clinic-booking-card').classList.add('hidden');

    const msg = {
      en: 'Emergency medical van dispatched from District Hospital. Distance: 3.2 kilometers. Arrival time: 11 minutes. Onboard doctor ready with Oxygen and ICU equipment.',
      hi: 'इमरजेंसी मेडिकल वैन रवाना हो चुकी है। दूरी: 3.2 किलोमीटर। पहुंचने का समय: 11 मिनट। वैन में ऑक्सीजन, ईसीजी और डॉक्टर उपलब्ध हैं।',
      pa: 'ਐਮਰਜੈਂਸੀ ਮੈਡੀਕਲ ਵੈਨ ਰਵਾਨਾ ਹੋ ਗਈ ਹੈ। ਪਹੁੰਚਣ ਦਾ ਸਮਾਂ 11 ਮਿੰਟ।',
      ta: 'அவசர மருத்துவ வேன் புறப்பட்டது. வந்து சேரும் நேரம் 11 நிமிடங்கள். ஆக்சிஜன் மற்றும் ICU வசதி தயார்.'
    };
    speakText(msg[appState.currentLanguage] || msg.en);
  } else {
    speakText('Invalid option. Press 1 for Clinic appointment or Press 2 for Emergency dispatch.');
  }
}

function endIvrCall() {
  appState.ivrCallActive = false;
  clearInterval(appState.ivrTimerInterval);
  const activeCall = document.getElementById('ivr-active-call');
  const idleCall = document.getElementById('ivr-call-idle');
  if (activeCall) activeCall.classList.add('hidden');
  if (idleCall) idleCall.classList.remove('hidden');
  stopSpeaking();
}

// --------------------------------------------------------------------------
// 7. Appointment Booking with SMS Reminder & Biometric Fingerprint
// --------------------------------------------------------------------------
function toggleBiometricVerification() {
  const icon = document.getElementById('biometric-icon');
  const label = document.getElementById('biometric-status-text');

  icon.classList.add('fingerprint-anim');
  label.innerText = 'Scanning Aadhaar Fingerprint...';

  setTimeout(() => {
    icon.classList.remove('fingerprint-anim');
    appState.biometricVerified = true;
    icon.className = 'w-10 h-10 text-emerald-500';
    label.innerHTML = '<span class="text-emerald-700 font-bold">✓ Biometrically Verified (UIDAI Aadhaar OK)</span>';
    speakText('Fingerprint biometric verified successfully.');
  }, 1400);
}

function confirmAppointment(e) {
  e.preventDefault();
  const name = document.getElementById('patient-name-input').value || 'Patient';
  const phone = document.getElementById('patient-phone-input').value || '9876543210';
  const token = 'SK-' + Math.floor(1000 + Math.random() * 9000);

  // Hide form, show ticket
  document.getElementById('appointment-form-step').classList.add('hidden');
  document.getElementById('appointment-success-step').classList.remove('hidden');

  document.getElementById('ticket-token').innerText = token;
  document.getElementById('ticket-patient').innerText = name;
  document.getElementById('ticket-specialty').innerText = selectedSpecialty;
  document.getElementById('ticket-time').innerText = `${selectedDate} - ${selectedSlot}`;
  document.getElementById('ticket-phone').innerText = phone;

  const bioBadge = document.getElementById('ticket-biometric-badge');
  if (bioBadge) {
    bioBadge.classList.toggle('hidden', !appState.biometricVerified);
  }

  // Play incoming SMS notification sound simulation
  playSmsNotificationSound();

  // Show simulated SMS alert toast
  showSmsToast(phone, token, name);

  // Also save in offline store in case user goes offline
  if (window.OfflineStore) {
    window.OfflineStore.saveAppointment({
      token,
      name,
      phone,
      specialty: selectedSpecialty,
      time: `${selectedDate} - ${selectedSlot}`,
      biometric: appState.biometricVerified
    });
  }

  const voiceMsg = {
    en: `Congratulations ${name}! Your token is ${token}. An instant confirmation SMS and reminder alert has been sent to ${phone}.`,
    hi: `बधाई हो ${name}! आपका टोकन नंबर ${token} है। आपके मोबाइल नंबर ${phone} पर SMS और याद दिलाने का मैसेज भेज दिया गया है।`,
    pa: `ਮੁਬਾਰਕਾਂ ${name}! ਤੁਹਾਡਾ ਟੋਕਨ ਨੰਬਰ ${token} ਹੈ। ਮੋਬਾਈਲ ${phone} 'ਤੇ SMS ਭੇਜ ਦਿੱਤਾ ਗਿਆ ਹੈ।`,
    ta: `வாழ்த்துகள் ${name}! உங்கள் டோக்கன் எண் ${token}. உங்கள் மொபைலுக்கு SMS அனுப்பப்பட்டது.`
  };
  speakText(voiceMsg[appState.currentLanguage] || voiceMsg.en);
}

function playSmsNotificationSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
    osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.12); // A5
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.35);
  } catch(e) {
    console.log('AudioContext not allowed without gesture');
  }
}

function showSmsToast(phone, token, name) {
  let toast = document.getElementById('sms-toast-alert');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'sms-toast-alert';
    toast.className = 'fixed top-20 right-4 z-50 bg-slate-900 border-2 border-emerald-400 text-white p-4 rounded-2xl shadow-2xl max-w-sm w-11/12 animate-bounce-subtle';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `
    <div class="flex items-start gap-3">
      <span class="text-2xl">📩</span>
      <div class="flex-1 text-xs">
        <div class="flex justify-between font-bold text-emerald-400 uppercase">
          <span>SMS Received (मैसेज प्राप्त हुआ)</span>
          <button onclick="this.closest('#sms-toast-alert').remove()" class="text-slate-400 hover:text-white">✕</button>
        </div>
        <p class="mt-1 text-slate-200">
          Dear <strong>${name}</strong>, your SehatKosh Appointment is confirmed for Tomorrow 10:30 AM. <strong>Token: ${token}</strong>. SMS Reminder scheduled 2 hours before visit.
        </p>
        <div class="mt-1 text-[10px] text-slate-400">To: +91 ${phone} • Govt Telehealth SMS Gateway</div>
      </div>
    </div>
  `;
  setTimeout(() => { if (toast) toast.remove(); }, 8000);
}

// --------------------------------------------------------------------------
// 8. Zakham Scan AI Simulator
// --------------------------------------------------------------------------
const woundPresets = {
  cut: {
    title: 'Minor Cut / Fresh Laceration (ताजा कट)',
    category: 'Sharp surface cut',
    severity: 'Mild (कम)',
    severityColor: 'text-emerald-700 bg-emerald-100 border-emerald-300',
    infectionRisk: '12%',
    firstAid: [
      'Clean wound with clean lukewarm water or antiseptic liquid.',
      'Apply Povidone Iodine or Neosporin ointment.',
      'Cover with a clean cotton gauze or bandage for 24 hours.'
    ],
    audio: 'Minor cut detected. Low infection risk. Wash with clean water, apply antiseptic cream, and cover with clean bandage.'
  },
  burn: {
    title: 'First-Degree Thermal Burn (हल्का जलना)',
    category: 'Superficial burn',
    severity: 'Moderate (मध्यम)',
    severityColor: 'text-amber-800 bg-amber-100 border-amber-300',
    infectionRisk: '42%',
    firstAid: [
      'Immediately hold under cool running water for 10-15 minutes.',
      'Do NOT pop any blisters.',
      'Apply Burnol or Silver Sulfadiazine cream.'
    ],
    audio: 'Thermal burn detected. Hold under cool water and do not pop blisters. Apply burn cream and consult tele-doctor.'
  },
  ulcer: {
    title: 'Chronic Diabetic Ulcer (पुराना घाव / अल्सर)',
    category: 'Diabetic foot ulcer',
    severity: 'High (गंभीर)',
    severityColor: 'text-rose-800 bg-rose-100 border-rose-300',
    infectionRisk: '84%',
    firstAid: [
      '⚠️ Immediate PHC / Hospital attention required.',
      'Check blood sugar levels immediately.',
      'Connect with our video tele-doctor for an urgent prescription.'
    ],
    audio: 'Warning! Deep chronic ulcer detected with high infection risk. Connect with doctor immediately or call ASHA worker.'
  }
};

function selectWoundPreset(presetKey) {
  appState.activeWoundPreset = presetKey;
  appState.currentWoundCustomData = null;

  ['cut', 'burn', 'ulcer'].forEach(key => {
    const btn = document.getElementById(`preset-btn-${key}`);
    if (btn) {
      btn.classList.toggle('ring-4', key === presetKey);
      btn.classList.toggle('ring-emerald-500', key === presetKey);
      btn.classList.toggle('bg-emerald-50', key === presetKey);
    }
  });

  const assetBadge = document.getElementById('report-asset-badge');
  if (assetBadge) assetBadge.classList.add('hidden');

  const img = document.getElementById('scan-preview-image');
  if (img) {
    if (presetKey === 'cut') img.src = 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80';
    else if (presetKey === 'burn') img.src = 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=600&q=80';
    else img.src = 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80';
  }

  document.getElementById('scan-results-card').classList.add('hidden');
  document.getElementById('scan-idle-card').classList.remove('hidden');
}

// --------------------------------------------------------------------------
// Cloudinary-Style Local Media Vault & AI Image Upload Processing
// --------------------------------------------------------------------------
appState.currentWoundCustomData = null;

function handleWoundDragOver(event) {
  event.preventDefault();
  event.stopPropagation();
  const dropzone = document.getElementById('wound-dropzone');
  if (dropzone) dropzone.classList.add('drag-active');
}

function handleWoundDragLeave(event) {
  event.preventDefault();
  event.stopPropagation();
  const dropzone = document.getElementById('wound-dropzone');
  if (dropzone) dropzone.classList.remove('drag-active');
}

function handleWoundDrop(event) {
  event.preventDefault();
  event.stopPropagation();
  const dropzone = document.getElementById('wound-dropzone');
  if (dropzone) dropzone.classList.remove('drag-active');

  const files = event.dataTransfer && event.dataTransfer.files;
  if (files && files.length > 0) {
    processCustomWoundFile(files[0]);
  }
}

function handleCustomWoundUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  processCustomWoundFile(file);
}

function processCustomWoundFile(file) {
  // Validate format and size (max 8MB)
  if (!file.type.startsWith('image/')) {
    alert('Please upload a valid image file (JPEG, PNG, WEBP).');
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    alert('Image file is too large. Please select an image under 8MB.');
    return;
  }

  const statusEl = document.getElementById('wound-upload-status');
  if (statusEl) statusEl.innerText = `⏳ Analyzing: ${file.name}...`;

  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;
    
    // Create an image object to extract dimensions & analyze pixels via Canvas
    const tempImg = new Image();
    tempImg.onload = function() {
      // Analyze color hues to determine real tissue redness / inflammation
      const analysis = analyzeWoundPixels(tempImg);

      // Cloudinary-like metadata format stored locally
      const assetId = 'local_asset_' + Math.random().toString(36).substr(2, 7);
      const customAsset = {
        asset_id: assetId,
        public_id: 'wound_upload_' + Date.now(),
        filename: file.name,
        format: file.type.split('/')[1] || 'jpeg',
        bytes: file.size,
        size_kb: (file.size / 1024).toFixed(1) + ' KB',
        width: tempImg.naturalWidth,
        height: tempImg.naturalHeight,
        created_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        dataUrl: dataUrl,
        analysis: analysis
      };

      // Save to localStorage vault (keeping last 8 scans)
      saveToWoundVault(customAsset);

      // Set active preview image
      const previewEl = document.getElementById('scan-preview-image');
      if (previewEl) previewEl.src = dataUrl;

      if (statusEl) statusEl.innerText = `✅ Loaded: ${file.name} (${customAsset.size_kb})`;

      // Unselect sample preset buttons
      ['cut', 'burn', 'ulcer'].forEach(key => {
        const btn = document.getElementById(`preset-btn-${key}`);
        if (btn) btn.classList.remove('ring-4', 'ring-emerald-500', 'bg-emerald-50');
      });

      // Run AI scan on uploaded image with dynamic clinical suggestions
      appState.currentWoundCustomData = customAsset;
      triggerScanDemo(null, customAsset);
    };
    tempImg.src = dataUrl;
  };
  reader.readAsDataURL(file);
}


// Canvas-based pixel inspection simulating clinical vision erythema detection
function analyzeWoundPixels(img) {
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const sampleWidth = Math.min(100, img.naturalWidth);
    const sampleHeight = Math.min(100, img.naturalHeight);
    canvas.width = sampleWidth;
    canvas.height = sampleHeight;
    ctx.drawImage(img, 0, 0, sampleWidth, sampleHeight);

    const imgData = ctx.getImageData(0, 0, sampleWidth, sampleHeight).data;
    let rTotal = 0, gTotal = 0, bTotal = 0;
    const pixelCount = sampleWidth * sampleHeight;

    for (let i = 0; i < imgData.length; i += 4) {
      rTotal += imgData[i];
      gTotal += imgData[i + 1];
      bTotal += imgData[i + 2];
    }

    const avgR = rTotal / pixelCount;
    const avgG = gTotal / pixelCount;
    const avgB = bTotal / pixelCount;

    // Redness / Erythema Ratio
    const rednessRatio = avgR / (Math.max(1, avgG + avgB) / 2);
    const erythemaScore = Math.min(95, Math.max(18, Math.round(rednessRatio * 45)));

    // Categorization based on visual attributes
    let severity = 'Mild (कम)';
    let severityColor = 'text-emerald-700 bg-emerald-100 border-emerald-300';
    let infectionRisk = `${Math.min(90, Math.round(erythemaScore * 0.45 + 10))}%`;
    let classification = 'Superficial Abrasion / Cut (खरोंच या घाव)';
    let reviewText = 'Wound exhibits active capillary blood flow with moderate localized erythema. No necrotic tissue detected. Margins are clear.';
    let firstAidList = [
      'Cleanse under clean running water for 2-3 minutes to remove surface contaminants.',
      'Disinfect with sterile povidone iodine or topical antibiotic ointment.',
      'Apply a non-adherent sterile dressing; replace every 24 hours.',
      'Check Tetanus toxoid vaccination status if the wound was caused by metal or soil.'
    ];

    if (erythemaScore > 65) {
      severity = 'Moderate to Severe (सावधानी जरूरी)';
      severityColor = 'text-amber-800 bg-amber-100 border-amber-300';
      classification = 'Deep Laceration / Acute Inflammatory Wound (गहरा घाव)';
      infectionRisk = `${Math.min(95, Math.round(erythemaScore * 0.75 + 15))}%`;
      reviewText = 'High erythema index detected indicating intense tissue inflammation or deeper capillary bleed. Immediate sterile compression advised to arrest blood loss.';
      firstAidList = [
        'Apply firm, continuous pressure with sterile gauze to control bleeding.',
        'Elevate the wounded limb above heart level.',
        'Do not apply turmeric, ash, or unsterile household oils.',
        'Consult our Tele-Doctor or ASHA worker for prophylactic antibiotic prescription.'
      ];
    } else if (avgR < 80 && avgG < 80 && avgB < 80) {
      severity = 'Urgent Attention (गंभीर / तुरंत अस्पताल)';
      severityColor = 'text-rose-800 bg-rose-100 border-rose-300';
      classification = 'Chronic Ulcer / Necrotic Tissue (पुराना अल्सर)';
      infectionRisk = '82% (High Risk)';
      reviewText = 'Darkened tissue margins detected suggestive of compromised microvascular circulation or chronic ulceration. Clinical debridement may be required.';
      firstAidList = [
        '⚠️ Rush to Primary Health Centre (PHC) or District Hospital.',
        'Check fasting blood sugar to rule out diabetic foot ulcer complications.',
        'Keep wound dry and shielded with sterile padding.',
        'Connect with Government Telehealth doctor immediately.'
      ];
    }

    return {
      classification,
      severity,
      severityColor,
      infectionRisk,
      erythemaScore: `${erythemaScore}%`,
      reviewText,
      firstAidList
    };
  } catch(e) {
    console.warn('Canvas pixel inspection fallback:', e);
    return {
      classification: 'Acute Tissue Wound (घाव की जांच)',
      severity: 'Moderate (मध्यम)',
      severityColor: 'text-amber-800 bg-amber-100 border-amber-300',
      infectionRisk: '35%',
      erythemaScore: '48%',
      reviewText: 'AI Vision analysis complete. Tissue margins are intact with mild inflammation. Standard antiseptic dressing recommended.',
      firstAidList: [
        'Wash thoroughly with clean water.',
        'Apply antibiotic ointment and sterile gauze.',
        'Consult a tele-doctor if pain or swelling escalates.'
      ]
    };
  }
}

// Local Storage Vault Operations
function saveToWoundVault(asset) {
  try {
    const raw = localStorage.getItem('sehatkosh_wound_vault');
    let vault = raw ? JSON.parse(raw) : [];
    // Keep maximum 8 recent uploaded scans
    vault.unshift({
      asset_id: asset.asset_id,
      filename: asset.filename,
      size_kb: asset.size_kb,
      created_at: asset.created_at,
      dataUrl: asset.dataUrl,
      analysis: asset.analysis
    });
    if (vault.length > 8) vault = vault.slice(0, 8);
    localStorage.setItem('sehatkosh_wound_vault', JSON.stringify(vault));
    renderWoundVaultGallery();
  } catch(e) {
    console.warn('LocalStorage quota or access error:', e);
  }
}

function renderWoundVaultGallery() {
  const container = document.getElementById('wound-vault-thumbnails');
  if (!container) return;
  container.innerHTML = '';

  try {
    const raw = localStorage.getItem('sehatkosh_wound_vault');
    const vault = raw ? JSON.parse(raw) : [];

    if (vault.length === 0) {
      container.innerHTML = `<span class="text-[10px] text-slate-500 italic">No saved scans yet. Upload a wound photo to save locally.</span>`;
      return;
    }

    vault.forEach((item, idx) => {
      const chip = document.createElement('div');
      chip.className = 'flex-shrink-0 flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 p-1 rounded-lg border border-slate-700 cursor-pointer transition';
      chip.title = `Scan: ${item.filename} (${item.created_at})`;
      chip.onclick = () => loadSavedWoundScan(item);
      chip.innerHTML = `
        <img src="${item.dataUrl}" class="w-7 h-7 rounded object-cover border border-slate-600">
        <div class="text-[10px] pr-1">
          <div class="font-bold text-slate-200 truncate max-w-[80px]">${item.filename}</div>
          <div class="text-[8px] text-emerald-400 font-mono">${item.analysis.infectionRisk} Risk</div>
        </div>
      `;
      container.appendChild(chip);
    });
  } catch(e) {
    console.warn('Error reading wound vault:', e);
  }
}

function loadSavedWoundScan(savedItem) {
  const previewEl = document.getElementById('scan-preview-image');
  if (previewEl) previewEl.src = savedItem.dataUrl;
  appState.currentWoundCustomData = savedItem;
  triggerScanDemo(null, savedItem);
}

function clearWoundVault() {
  localStorage.removeItem('sehatkosh_wound_vault');
  renderWoundVaultGallery();
}

// Main Scan Trigger supporting both Preset Samples & Custom Uploads
function triggerScanDemo(presetKey = null, customData = null) {
  if (presetKey) {
    selectWoundPreset(presetKey);
  }

  const isCustom = Boolean(customData || appState.currentWoundCustomData);
  const data = isCustom ? (customData || appState.currentWoundCustomData) : woundPresets[appState.activeWoundPreset || 'cut'];

  const scannerLaser = document.getElementById('scanner-laser-bar');
  const scanningOverlay = document.getElementById('scanning-overlay');
  const idleCard = document.getElementById('scan-idle-card');
  const resultsCard = document.getElementById('scan-results-card');
  const scanBtn = document.getElementById('start-scan-btn');

  scannerLaser.classList.remove('hidden');
  scanningOverlay.classList.remove('hidden');
  scanBtn.disabled = true;

  speakText('Analyzing wound structure, tissue erythema, and infection risk with AI Vision model...');

  setTimeout(() => {
    scannerLaser.classList.add('hidden');
    scanningOverlay.classList.add('hidden');
    scanBtn.disabled = false;

    idleCard.classList.add('hidden');
    resultsCard.classList.remove('hidden');

    const assetBadge = document.getElementById('report-asset-badge');
    const titleEl = document.getElementById('report-wound-title');
    const catEl = document.getElementById('report-wound-category');
    const riskEl = document.getElementById('report-infection-risk');
    const erythemaEl = document.getElementById('report-erythema-index');
    const reviewEl = document.getElementById('report-ai-review-text');
    const sevBadge = document.getElementById('report-severity-badge');
    const list = document.getElementById('report-firstaid-list');

    if (isCustom) {
      // Custom uploaded wound data
      const a = data.analysis;
      if (assetBadge) {
        assetBadge.classList.remove('hidden');
        assetBadge.innerText = `Asset ID: ${data.asset_id} • ${data.size_kb}`;
      }
      titleEl.innerText = `${data.filename}: ${a.classification}`;
      catEl.innerText = `User Uploaded Wound • Dimensions: ${data.width || 640}x${data.height || 480}px`;
      riskEl.innerText = a.infectionRisk;
      if (erythemaEl) erythemaEl.innerText = a.erythemaScore;
      if (reviewEl) reviewEl.innerText = a.reviewText;

      sevBadge.className = `px-3 py-1.5 rounded-full font-bold text-xs border ${a.severityColor}`;
      sevBadge.innerText = a.severity;

      list.innerHTML = '';
      a.firstAidList.forEach((step, idx) => {
        const li = document.createElement('li');
        li.className = 'flex items-start gap-2.5 text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-100 shadow-xs';
        li.innerHTML = `<span class="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] flex items-center justify-center flex-shrink-0">${idx + 1}</span><span>${step}</span>`;
        list.appendChild(li);
      });

      speakText(`Wound analysis complete for ${data.filename}. ${a.severity}. Infection risk is ${a.infectionRisk}. ${a.reviewText}`);
    } else {
      // Preset wound data
      if (assetBadge) assetBadge.classList.add('hidden');
      titleEl.innerText = data.title;
      catEl.innerText = data.category;
      riskEl.innerText = data.infectionRisk;
      if (erythemaEl) erythemaEl.innerText = data.activeWoundPreset === 'ulcer' ? '86% (Critical)' : (data.activeWoundPreset === 'burn' ? '54% (Moderate)' : '24% (Mild)');
      if (reviewEl) reviewEl.innerText = `AI Review: Clinically consistent with ${data.category}. Margins documented for teleconsultation record.`;

      sevBadge.className = `px-3 py-1.5 rounded-full font-bold text-xs border ${data.severityColor}`;
      sevBadge.innerText = data.severity;

      list.innerHTML = '';
      data.firstAid.forEach((step, idx) => {
        const li = document.createElement('li');
        li.className = 'flex items-start gap-2.5 text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-100 shadow-xs';
        li.innerHTML = `<span class="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] flex items-center justify-center flex-shrink-0">${idx + 1}</span><span>${step}</span>`;
        list.appendChild(li);
      });

      speakText(data.audio);
    }
  }, 2200);
}

function readWoundReportAudio() {
  if (appState.currentWoundCustomData) {
    const a = appState.currentWoundCustomData.analysis;
    speakText(`Wound Diagnosis: ${a.classification}. ${a.severity}. Infection risk: ${a.infectionRisk}. Recommendation: ${a.reviewText}`);
  } else {
    const data = woundPresets[appState.activeWoundPreset || 'cut'];
    speakText(data.audio);
  }
}

// --------------------------------------------------------------------------
// 9. Teleconsultation Live Video Simulator
// --------------------------------------------------------------------------
function openTeleconsultModal() {
  document.getElementById('teleconsult-modal').classList.remove('hidden');
  appState.telecallSeconds = 0;
  clearInterval(appState.telecallTimerInterval);

  const timerEl = document.getElementById('telecall-timer');
  timerEl.innerText = '00:00';

  appState.telecallTimerInterval = setInterval(() => {
    appState.telecallSeconds++;
    const mins = String(Math.floor(appState.telecallSeconds / 60)).padStart(2, '0');
    const secs = String(appState.telecallSeconds % 60).padStart(2, '0');
    timerEl.innerText = `${mins}:${secs}`;
  }, 1000);

  speakText('Hello, I am Dr. Ananya Sharma. How are you feeling today? Please share your symptoms or show your wound.');
}

function closeTeleconsultModal() {
  document.getElementById('teleconsult-modal').classList.add('hidden');
  clearInterval(appState.telecallTimerInterval);
  stopSpeaking();
}

function toggleMuteCall() {
  appState.isMuted = !appState.isMuted;
  const btn = document.getElementById('telecall-mute-btn');
  btn.classList.toggle('bg-rose-600', appState.isMuted);
  btn.classList.toggle('bg-slate-700', !appState.isMuted);
}

function toggleVideoCall() {
  appState.isVideoOff = !appState.isVideoOff;
  const thumb = document.getElementById('telecall-user-thumb');
  thumb.classList.toggle('opacity-10', appState.isVideoOff);
}

function showDigitalPrescriptionDemo() {
  const drawer = document.getElementById('prescription-demo-drawer');
  drawer.classList.remove('translate-y-full');
  speakText('Dr. Sharma has issued your digital prescription. You can download or show this at any Jan Aushadhi centre.');
}

function closePrescriptionDemo() {
  const drawer = document.getElementById('prescription-demo-drawer');
  drawer.classList.add('translate-y-full');
}

// --------------------------------------------------------------------------
// 10. ASHA Worker Directory & Helper Functions
// --------------------------------------------------------------------------
const ashaWorkersData = {
  rampur: {
    name: 'सुनीता देवी (Sunita Devi)',
    id: 'ASHA-UP-4091',
    village: 'Gram Rampur (Ward 3)',
    experience: '9 Yrs Experience',
    phone: '+91 98765 43210',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
    distance: '0.8 km away'
  },
  sundarnagar: {
    name: 'कविता यादव (Kavita Yadav)',
    id: 'ASHA-UP-4188',
    village: 'Sundarnagar Panchayat',
    experience: '6 Yrs Experience',
    phone: '+91 98765 11223',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
    distance: '1.4 km away'
  },
  kalyanpur: {
    name: 'आरती वर्मा (Aarti Verma)',
    id: 'ASHA-UP-3990',
    village: 'Kalyanpur Primary School',
    experience: '11 Yrs Experience',
    phone: '+91 98765 99887',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80',
    distance: '2.1 km away'
  }
};

function changeAshaLocation(selectElem) {
  const loc = selectElem.value;
  const worker = ashaWorkersData[loc];
  if (!worker) return;

  document.getElementById('asha-name').innerText = worker.name;
  document.getElementById('asha-id').innerText = `ID: ${worker.id}`;
  document.getElementById('asha-village').innerText = worker.village;
  document.getElementById('asha-exp').innerText = worker.experience;
  document.getElementById('asha-distance').innerText = worker.distance;
  document.getElementById('asha-avatar').src = worker.avatar;
}

function simulateAshaCall() {
  const currentLoc = document.getElementById('asha-location-select').value;
  const worker = ashaWorkersData[currentLoc] || ashaWorkersData.rampur;
  alert(`📞 Calling ASHA Worker ${worker.name}...\nPhone: ${worker.phone}\n\nASHA Didi: "Namaste! I am your local ASHA health worker. How can I help you?"`);
}

function requestAshaHomeVisit() {
  const notif = document.getElementById('asha-home-visit-alert');
  notif.classList.remove('hidden');
  speakText('Home visit request registered. ASHA Didi will visit your location shortly.');
  setTimeout(() => notif.classList.add('hidden'), 6000);
}

// --------------------------------------------------------------------------
// 11. Appointment Modal Helpers
// --------------------------------------------------------------------------
let selectedSpecialty = 'General Physician';
let selectedSlot = '10:30 AM';
let selectedDate = 'Today';

function openAppointmentModal() {
  document.getElementById('appointment-modal').classList.remove('hidden');
  document.getElementById('appointment-form-step').classList.remove('hidden');
  document.getElementById('appointment-success-step').classList.add('hidden');
  speakText('Doctor appointment booking form. Select doctor specialty, slot, and verify.');
}

function closeAppointmentModal() {
  document.getElementById('appointment-modal').classList.add('hidden');
  stopSpeaking();
}

function selectSpecialtyChip(elem, specName) {
  selectedSpecialty = specName;
  document.querySelectorAll('.specialty-chip').forEach(c => {
    c.classList.remove('ring-2', 'ring-emerald-500', 'bg-emerald-50', 'border-emerald-500');
    c.classList.add('border-slate-200');
  });
  elem.classList.add('ring-2', 'ring-emerald-500', 'bg-emerald-50', 'border-emerald-500');
}

function selectSlotChip(elem, slotTime) {
  selectedSlot = slotTime;
  document.querySelectorAll('.slot-chip').forEach(c => {
    c.classList.remove('bg-emerald-600', 'text-white');
    c.classList.add('bg-slate-100', 'text-slate-700');
  });
  elem.classList.add('bg-emerald-600', 'text-white');
}

function selectDateChip(elem, dateText) {
  selectedDate = dateText;
  document.querySelectorAll('.date-chip').forEach(c => {
    c.classList.remove('bg-emerald-600', 'text-white');
    c.classList.add('bg-slate-100', 'text-slate-700');
  });
  elem.classList.add('bg-emerald-600', 'text-white');
}

// --------------------------------------------------------------------------
// 12. "Humse Jude" Registration Modal
// --------------------------------------------------------------------------
function openRegistrationModal() {
  document.getElementById('registration-modal').classList.remove('hidden');
  document.getElementById('reg-step-1').classList.remove('hidden');
  document.getElementById('reg-step-2').classList.add('hidden');
  document.getElementById('reg-step-3').classList.add('hidden');
  speakText('Welcome to SehatKosh. Enter your 10 digit mobile number to register.');
}

function closeRegistrationModal() {
  document.getElementById('registration-modal').classList.add('hidden');
  stopSpeaking();
}

function requestRegOtp() {
  const phone = document.getElementById('reg-phone-input').value;
  if (!phone || phone.length < 10) {
    alert('Please enter a valid 10-digit mobile number');
    return;
  }
  document.getElementById('reg-step-1').classList.add('hidden');
  document.getElementById('reg-step-2').classList.remove('hidden');
  document.getElementById('display-reg-phone').innerText = phone;
  speakText(`4-digit OTP sent to ${phone}.`);
}

function verifyRegOtp() {
  document.getElementById('reg-step-2').classList.add('hidden');
  document.getElementById('reg-step-3').classList.remove('hidden');

  const cardId = 'SK-CARD-' + Math.floor(100000 + Math.random() * 900000);
  document.getElementById('reg-card-id').innerText = cardId;
  const phone = document.getElementById('reg-phone-input').value;
  document.getElementById('reg-card-phone').innerText = phone;
  speakText('Congratulations! Your SehatKosh digital card has been created.');
}

// --------------------------------------------------------------------------
// 13. Generic Medicine Price Calculator
// --------------------------------------------------------------------------
const genericMeds = [
  { name: 'Paracetamol (650mg) / पैरासिटामोल', brand: '₹35.00', janAushadhi: '₹8.50', savings: '75% Savings', uses: 'Fever & Pain' },
  { name: 'Amoxicillin (500mg) / एंटीबायोटिक', brand: '₹120.00', janAushadhi: '₹32.00', savings: '73% Savings', uses: 'Bacterial Infection' },
  { name: 'Cetirizine (10mg) / सिट्रिज़िन', brand: '₹45.00', janAushadhi: '₹9.00', savings: '80% Savings', uses: 'Allergy, Cold & Sneezing' },
  { name: 'Pantoprazole (40mg) / गैस की गोली', brand: '₹135.00', janAushadhi: '₹28.00', savings: '79% Savings', uses: 'Acidity & Gas' },
  { name: 'Metformin (500mg) / शुगर की दवा', brand: '₹60.00', janAushadhi: '₹14.00', savings: '76% Savings', uses: 'Blood Sugar Control' }
];

function filterMedicineList() {
  const query = (document.getElementById('med-search-input')?.value || '').toLowerCase();
  const container = document.getElementById('med-results-list');
  if (!container) return;
  container.innerHTML = '';

  const filtered = genericMeds.filter(m => m.name.toLowerCase().includes(query) || m.uses.toLowerCase().includes(query));

  filtered.forEach(med => {
    const card = document.createElement('div');
    card.className = 'bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3';
    card.innerHTML = `
      <div>
        <div class="flex items-center gap-2">
          <span class="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">Jan Aushadhi</span>
          <span class="text-[10px] bg-amber-100 text-amber-800 font-semibold px-2 py-0.5 rounded-full">${med.savings}</span>
        </div>
        <h4 class="font-bold text-slate-800 text-sm mt-1">${med.name}</h4>
        <p class="text-xs text-slate-500">For: ${med.uses}</p>
      </div>
      <div class="flex items-center gap-4">
        <div class="text-right">
          <div class="text-[11px] text-slate-400 line-through">Market: ${med.brand}</div>
          <div class="text-base font-extrabold text-emerald-600">Jan Aushadhi: ${med.janAushadhi}</div>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

// --------------------------------------------------------------------------
// 14. Voice Navigator Modal (STT)
// --------------------------------------------------------------------------
let recognitionInstance = null;

function initVoiceRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = appState.currentLanguage === 'hi' ? 'hi-IN' : 'en-US';

  recognition.onstart = () => {
    const status = document.getElementById('voice-modal-status');
    if (status) status.innerText = 'Listening... Please speak (सुन रहे हैं...)';
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    handleVoiceCommand(transcript);
  };

  return recognition;
}

function openVoiceNavigatorModal() {
  document.getElementById('voice-navigator-modal').classList.remove('hidden');
  speakText('Voice navigator active. Tell me what you need, like report scan, appointment, or mobile van.');
  if (!recognitionInstance) recognitionInstance = initVoiceRecognition();
}

function closeVoiceNavigatorModal() {
  document.getElementById('voice-navigator-modal').classList.add('hidden');
  stopSpeaking();
}

function startListening() {
  if (!recognitionInstance) recognitionInstance = initVoiceRecognition();
  if (recognitionInstance) {
    try { recognitionInstance.start(); } catch(e){}
  } else {
    speakText('Microphone recognition not supported in this browser. Please use the button options below.');
  }
}

function handleVoiceCommand(cmdText) {
  const cmd = cmdText.toLowerCase();
  const status = document.getElementById('voice-modal-status');
  if (status) status.innerText = `Recognized: "${cmdText}"`;

  if (cmd.includes('report') || cmd.includes('रिपोर्ट') || cmd.includes('parcha')) {
    closeVoiceNavigatorModal();
    scrollToSection('report-scan-section');
    triggerReportScanAI();
  } else if (cmd.includes('van') || cmd.includes('ਵੈਨ') || cmd.includes('वैन') || cmd.includes('94566')) {
    closeVoiceNavigatorModal();
    openIvrModal();
  } else if (cmd.includes('abha') || cmd.includes('ਆਭਾ') || cmd.includes('आभा') || cmd.includes('card')) {
    closeVoiceNavigatorModal();
    openAbhaModal();
  } else if (cmd.includes('zakham') || cmd.includes('wound') || cmd.includes('ज़ख्म')) {
    closeVoiceNavigatorModal();
    scrollToSection('zakham-scan-section');
    triggerScanDemo('cut');
  } else if (cmd.includes('doctor') || cmd.includes('appointment') || cmd.includes('अपॉइंटमेंट')) {
    closeVoiceNavigatorModal();
    openAppointmentModal();
  } else if (cmd.includes('video') || cmd.includes('teleconsult')) {
    closeVoiceNavigatorModal();
    openTeleconsultModal();
  } else {
    speakText(`Opening services for: ${cmdText}`);
    scrollToSection('about-features-section');
  }
}

// --------------------------------------------------------------------------
// 15. Helper Utilities
// --------------------------------------------------------------------------
function scrollToSection(id) {
  const elem = document.getElementById(id);
  if (elem) elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function toggleLargeFont() {
  document.body.classList.toggle('large-text-mode');
}

function handleNavSearch(query) {
  const q = query.trim().toLowerCase();
  if (!q) return;
  if (q.includes('report')) scrollToSection('report-scan-section');
  else if (q.includes('van') || q.includes('94566')) openIvrModal();
  else if (q.includes('abha')) openAbhaModal();
  else if (q.includes('wound') || q.includes('zakham')) scrollToSection('zakham-scan-section');
  else if (q.includes('doctor') || q.includes('appointment')) openAppointmentModal();
  else scrollToSection('about-features-section');
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
  // Initialize PWA Service Worker for offline resilience
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(() => console.log('[SehatKosh] Service Worker Registered'))
      .catch((err) => console.log('[SehatKosh] SW registration error:', err));
  }

  // Initialize IndexedDB
  if (window.OfflineStore) {
    window.OfflineStore.init();
  }

  // Populate medicines
  filterMedicineList();

  // Populate saved wound scans from local storage vault
  renderWoundVaultGallery();

  // Populate saved report scans from local storage vault
  renderReportVault();

  // Pre-render language grid & ABHA hospitals directory
  renderLanguageGrid('all', '');
  renderAbhaHospitals('all', '');

  // Load language (default is 'en' as requested!)
  switchLanguage('en');

  // Pre-load synthesis voices
  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
  }
});
