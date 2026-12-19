// Fill these in after you create the services (see the setup steps).
// Leave a value empty and that feature shows a friendly "not set up yet" message instead of crashing.

// Firebase console -> Project settings -> Your apps -> Web app -> SDK setup and configuration
export const FIREBASE = {
  apiKey: 'AIzaSyDXYh4COuUTTrlYY4sjMsMug_6TCnKnozc',
  authDomain: 'timetimer-app.firebaseapp.com',
  projectId: 'timetimer-app',
  storageBucket: 'timetimer-app.firebasestorage.app',
  messagingSenderId: '160199407472',
  appId: '1:160199407472:web:d5a54f6a78cd7e6ec781b5',
};

// Firebase console -> Authentication -> Sign-in method -> Google -> Web SDK configuration -> Web client ID
export const GOOGLE_WEB_CLIENT_ID = '160199407472-eaurinpd3bf3p5kehnlmq3in5ets1fg6.apps.googleusercontent.com';

// RevenueCat dashboard -> Project settings -> API keys -> Google Play public key (starts with goog_)
export const REVENUECAT_ANDROID_KEY = '';

// The entitlement id you create in RevenueCat
export const ENTITLEMENT = 'plus';

// Link people see when you share a timetable
export const APP_LINK = 'https://play.google.com/store/apps/details?id=com.jsoncreation.timetable';

// Polar card/online payments (optional). Leave empty to keep it hidden.
// It is set only for the "direct" build in eas.json, never for the Google Play build. See POLAR-SETUP.md
export const POLAR_BACKEND_URL = process.env.EXPO_PUBLIC_POLAR_BACKEND_URL || '';
