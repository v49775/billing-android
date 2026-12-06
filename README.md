# Shivneri Tours and Travels — Offline Billing App (React Native / Expo)

An offline-first Android billing and invoice management mobile application built with **React Native (Expo SDK 58)** and **SQLite (`expo-sqlite`)**. Designed for **Shivneri Tours and Travels**, it replicates the exact printed A4 tax invoice layout, automates travel package and GST calculations, and generates shareable A4 PDFs directly on the device without needing internet access or a cloud database.

---

## Features

- **100% Offline Local Storage (`expo-sqlite`):** All bills, bill sequence numbers, company settings, default rates, terms, logo, and proprietor signature are stored locally on the Android device in SQLite (WAL mode).
- **Automated Travel Charge Calculations:**
  - **Local / Airport Drop & Pick Up:** Base minimum charges (8 Hrs / 80 Kms) + extra hours + extra kilometers.
  - **Outstation Package:** Minimum average running kms/day × days × rate/km + extra kilometers.
  - **Mumbai Drop & Pick Up Package:** Lump sum + extra kms + driver allowance/day + late night charges.
  - **Additional Charges & Taxes:** Toll taxes, DA charges, permit charges, parking charges, other charges, discounts, advance deductions, and CGST/SGST splits.
  - **Indian Currency in Words:** Automatic conversion of net balance amounts into Indian Rupees in words (Lakhs/Crores format).
- **Exact A4 Printed Invoice Preview & PDF Export:**
  - Matches the classic printed Shivneri Tours and Travels bill format with company header, logo, party & vehicle grid, usage table, package breakdown, GSTIN/PAN/SAC block, terms & conditions, and proprietor signature.
  - Print directly via Android Print Service (`expo-print`) or share the generated `.pdf` file to **WhatsApp**, **Gmail**, or device storage (`expo-sharing`).
- **Bill Management & Filtering:** Search by bill number, customer name, vehicle number, or date, and filter by **All**, **Today**, **This Week**, **This Month**, or **Custom Range**, with automatic payment status tracking (**Paid**, **Partially Paid**, **Pending**).
- **Full JSON Backup & Restore:** Export all bills and settings into a single `.json` backup file and restore them onto any device.

---

## Project Structure

```text
shivneri-billing-react-native/
├── App.tsx                         # Root navigation, SQLite initialization, and bill state
├── app.json                        # Expo app config, icons, splash screen, Android package ID
├── eas.json                        # Expo EAS build profiles (preview APK & production AAB)
├── package.json                    # Dependencies and scripts (Expo SDK 58)
├── .npmrc                          # Sets legacy-peer-deps=true for clean npm installs
├── assets/
│   ├── icon.png                    # Launcher icon (1024x1024)
│   ├── adaptive-icon.png           # Android adaptive icon foreground (1024x1024)
│   └── splash-icon.png             # Splash screen icon
└── src/
    ├── components/
    │   ├── Dashboard.tsx           # Revenue stats, quick actions, recent bills
    │   ├── BillForm.tsx            # Create/edit bill form with live calculations
    │   ├── BillsList.tsx           # Searchable & filterable list of all bills
    │   ├── BillDetail.tsx          # Printed-style invoice preview + PDF/WhatsApp/Email actions
    │   ├── SettingsScreen.tsx      # Company profile, logo upload, default rates, backup/restore
    │   ├── SignatureScreen.tsx     # Proprietor signature upload & preview
    │   └── ui.tsx                  # Shared theme colors, modals, inputs, and dialogs
    └── lib/
        ├── db.ts                   # SQLite schema, queries, CRUD operations, backup restore
        ├── calc.ts                 # Package, tax, balance, and duration calculation engine
        ├── pdf.ts                  # A4 HTML-to-PDF template generator and native file sharer
        ├── words.ts                # Indian numbering system amount-in-words converter
        └── types.ts                # TypeScript interfaces and default company rates/terms



Running on a New System (Local Development Setup)
1. Prerequisites
Install the following on the new computer:

Node.js (LTS v20 or v22+): https://nodejs.org/

Git: https://git-scm.com/

Expo Go app installed on your Android phone from the Google Play Store (make sure your PC and phone are connected to the same Wi-Fi network).

2. Install Project Dependencies
Open a terminal/Command Prompt inside the project folder (shivneri-billing-react-native) and run:

Bash
npm install
(The included .npmrc file automatically applies legacy-peer-deps=true so all packages install cleanly.)

3. Start the Development Server
Bash
npx expo start -c
A QR code will appear in the terminal.

Open Expo Go on your Android device and scan the QR code to launch the app.

Building the Android .apk File
You can build an installable .apk using Expo EAS Build (cloud build — no Android Studio or Android SDK required on your computer).

1. Install EAS CLI & Log In
Bash
npm install -g eas-cli
eas login
(Log in with your Expo account from https://expo.dev.)

2. Initialize Git (Required by EAS Build)
If the folder is not already a Git repository, initialize and commit the files:

Bash
git init
git config --local user.name "Your Name"
git config --local user.email "your-email@example.com"
git add .
git commit -m "Initial commit"
3. Build the Preview .apk
eas.json is pre-configured with "buildType": "apk" under the preview profile:

Bash
eas build -p android --profile preview
When prompted "Generate a new Android Keystore?", type y (Yes).

Once the cloud build finishes (~5–10 minutes), EAS prints a QR code and a direct .apk download link in your terminal.

(Optional — Local Offline Gradle Build: If you have JDK 17 and Android Studio / Android SDK installed locally with JAVA_HOME and ANDROID_HOME configured, you can alternatively run npx expo prebuild --platform android, then cd android and ./gradlew assembleRelease to output android/app/build/outputs/apk/release/app-release.apk.)

Installing the .apk on an Android Phone
Download the .apk:

Scan the QR code shown by EAS at the end of the build, or open the build link from https://expo.dev on your Android phone's browser and tap Install / Download.

Alternatively, transfer the .apk file to your phone via USB cable or WhatsApp/Google Drive and tap it in your phone's Files / Downloads app.

Allow Unknown App Installation:

When Android prompts "For your security, your phone currently isn't allowed to install unknown apps from this source", tap Settings → toggle Allow from this source ON → press Back.

Complete Installation & First-Time Setup:

Tap Install and open Shivneri Billing from your home screen.

Open Settings to upload your company logo and verify your GSTIN, PAN, SAC, and default package rates.

Open Signature to upload the proprietor's signature image so it appears automatically on all printed and exported PDF bills.


You can also follow [Building an Android APK with React Native Expo](https://www.youtube.com/watch?v=fUS_BjOHi-c) for a visual walkthrough of configuring `eas.json` and downloading the generated `.apk` onto an Android device.