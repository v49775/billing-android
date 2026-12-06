# Shivneri Tours & Travels - Billing App (React Native / Expo SDK 58 + SQLite)

Offline-first Android billing application with on-device SQLite storage (`expo-sqlite`) and exact A4 invoice PDF layout matching your printed bill format.

## Commands to Run Locally

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start Expo dev server (scan QR code with Expo Go on Android)
npx expo start -c

# 3. Build a standalone Android APK (via EAS Build)
npm install -g eas-cli
eas build -p android --profile preview
```
