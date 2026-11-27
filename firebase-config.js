// Firebase Configuration for "Cash & Crime"
// Trage hier deine Daten aus der Firebase Console ein:
// Project Settings -> Your apps -> Web app (</>) -> firebaseConfig
//
// Solange apiKey auf "DEIN_API_KEY" steht, läuft das Spiel automatisch
// im lokalen Klassen-Demo-Modus (mit simulierten Mitschülern zum Testen).

export const firebaseConfig = {
  apiKey: "AIzaSyB_isRG5uDBNvOwLrR6QkVnTWNcimB2E9U",
  authDomain: "cash-and-crime.firebaseapp.com",
  projectId: "cash-and-crime",
  storageBucket: "cash-and-crime.firebasestorage.app",
  messagingSenderId: "792880163697",
  appId: "1:792880163697:web:22d7fd92092be7cac7a4d0",
  measurementId: "G-CQ6B6M86RX"
};

export function isFirebaseConfigured() {
  return (
    firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== "DEIN_API_KEY" &&
    firebaseConfig.projectId !== "DEIN_PROJEKT_ID"
  );
}
