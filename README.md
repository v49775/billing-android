# Shivneri Tours & Travels - Billing App (React Native / Expo SDK 58 + SQLite)

Offline-first Android billing application with on-device SQLite storage (`expo-sqlite`), exact A4 printed invoice layout, PDF export/WhatsApp/Email sharing, and custom app icons.

## Commands to Run Locally & Build APK

```cmd
# 1. Install dependencies
npm install

# 2. Run locally with Expo Go
npx expo start -c

# 3. Build standalone Android APK via EAS
git init
git add .
git commit -m "Shivneri Billing v1.0 with app icons"
eas build -p android --profile preview
```
