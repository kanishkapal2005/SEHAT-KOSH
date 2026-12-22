/**
 * SehatKosh - IndexedDB & Offline Resilience Manager
 * Enables offline emergency guides, cached ASHA contacts, and offline booking queues.
 */

const DB_NAME = 'SehatKoshOfflineDB';
const DB_VERSION = 1;

let dbInstance = null;

function initOfflineDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      console.warn('IndexedDB not supported; falling back to LocalStorage.');
      resolve(null);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('emergencyFirstAid')) {
        db.createObjectStore('emergencyFirstAid', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('offlineAppointments')) {
        db.createObjectStore('offlineAppointments', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('cachedAbha')) {
        db.createObjectStore('cachedAbha', { keyPath: 'abhaNumber' });
      }
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      console.log('[OfflineDB] IndexedDB connected successfully');
      seedEmergencyFirstAidData();
      resolve(dbInstance);
    };

    request.onerror = (event) => {
      console.error('[OfflineDB] Error connecting IndexedDB:', event.target.error);
      resolve(null);
    };
  });
}

// Seed essential first-aid guides so they are always available even when 100% offline
function seedEmergencyFirstAidData() {
  if (!dbInstance) return;

  const defaultGuides = [
    {
      id: 'cpr',
      title: 'Cardiac Arrest / CPR (दिल का दौरा)',
      steps: [
        'Check responsiveness: tap shoulders and shout loudly.',
        'Call 108 / 104 immediately or ask someone nearby.',
        'Place hands on center of chest and push hard & fast (100-120 beats per minute).',
        'Allow chest to return to normal between pushes.'
      ],
      tel: '108'
    },
    {
      id: 'bleeding',
      title: 'Severe Bleeding (गहरा घाव / खून बहना)',
      steps: [
        'Apply direct, firm pressure with a clean cloth or sterile bandage.',
        'Elevate the injured area above the heart if possible.',
        'Do NOT remove any deeply embedded objects; apply pressure around it.',
        'Keep patient warm and still until ambulance arrives.'
      ],
      tel: '108'
    },
    {
      id: 'snakebite',
      title: 'Snake Bite (सांप का काटना)',
      steps: [
        'Keep the victim calm; restrict movement of the bitten limb.',
        'Do NOT cut the wound, attempt to suck venom, or use a tight tourniquet.',
        'Remove rings, watches, or tight clothing near the bite.',
        'Rush immediately to the nearest Primary Health Centre (PHC) for Anti-Snake Venom.'
      ],
      tel: '104'
    },
    {
      id: 'burns',
      title: 'Severe Burns (गंभीर जलना)',
      steps: [
        'Pour clean, cool running water over the burn for 10-15 minutes (do not use ice).',
        'Do NOT pop any blisters.',
        'Cover loosely with a clean, dry cloth or sterile cling film.',
        'Seek immediate hospital attention.'
      ],
      tel: '108'
    }
  ];

  const tx = dbInstance.transaction('emergencyFirstAid', 'readwrite');
  const store = tx.objectStore('emergencyFirstAid');
  defaultGuides.forEach(guide => store.put(guide));
}

// Queue an appointment offline
function saveAppointmentOffline(appointmentData) {
  return new Promise((resolve) => {
    if (dbInstance) {
      const tx = dbInstance.transaction('offlineAppointments', 'readwrite');
      const store = tx.objectStore('offlineAppointments');
      appointmentData.savedAt = new Date().toISOString();
      appointmentData.synced = false;
      store.add(appointmentData);
      tx.oncomplete = () => resolve(true);
    } else {
      // LocalStorage fallback
      const list = JSON.parse(localStorage.getItem('sehatkosh_offline_appointments') || '[]');
      list.push(appointmentData);
      localStorage.setItem('sehatkosh_offline_appointments', JSON.stringify(list));
      resolve(true);
    }
  });
}

// Export for application use
window.OfflineStore = {
  init: initOfflineDatabase,
  saveAppointment: saveAppointmentOffline
};
