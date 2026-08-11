# ParivarVault 🔐📁

**ParivarVault** is a premium, offline-first, privacy-focused family document organizer built with React Native. It enables Indian families to securely store, organize, and manage critical documents (Aadhaar, PAN, Passports, Property Papers, Medical Records, etc.) entirely on-device with zero cloud tracking or server dependencies.

---

## 🌟 Key Highlights & Architecture

- **100% Offline & Privacy-First**: All documents, images, and metadata are stored locally on the device using high-performance MMKV storage and the native filesystem (`react-native-fs`). No servers, no analytics, no data leaks.
- **Bank-Grade Security**: Supports PIN and Biometric authentication with configurable auto-lock timeouts and an **Emergency SOS Access Mode** (read-only vault accessible via a secondary PIN).
- **On-Device ML OCR**: Uses Google ML Kit (`@react-native-ml-kit/text-recognition`) to scan Aadhaar cards, PAN cards, and ID proofs offline, automatically extracting text, document numbers, names, and dates.
- **Material 3 Design System**: Built with modern Material 3 aesthetics, vibrant navy (`#1A3A6B`) and saffron (`#E85D04`) branding, smooth 60 FPS hardware-accelerated Reanimated micro-interactions, and responsive layouts.
- **Multi-Lingual Indian Localization**: Seamlessly supports 5 languages with native script typography:
  - English (`en` - Outfit)
  - Hindi (`hi` - हिन्दी, Noto Sans Devanagari)
  - Marathi (`mr` - मराठी, Noto Sans Devanagari)
  - Tamil (`ta` - தமிழ், Noto Sans Tamil)
  - Telugu (`te` - తెలుగు, Noto Sans Telugu)

---

## 🚀 Exhaustive Feature List

### 1. Family Member Management (`MembersScreen`, `MemberDetailScreen`, `MemberFormScreen`)
- **Family Profiles**: Add, edit, and categorize family members with predefined relationship badges (Self, Spouse, Father, Mother, Child, Brother, Sister, Grandfather, Grandmother, Other).
- **Custom Avatars**: Pick profile photos from camera/gallery or fall back to colored initials badges.
- **Document Ownership**: Filter and view documents grouped by individual family members.
- **Safe Deletion & Migration**: Safely delete a member with automatic cleanup of their documents or migrate documents to another family member.

### 2. Smart Document Vault & Templates (`VaultScreen`, `DocumentFormScreen`, `DocumentViewerScreen`)
- **14+ Document Categories**: Pre-configured schemas for Indian documents:
  - **IDs & Citizenship**: Aadhaar Card, PAN Card, Passport, Voter ID, Driving Licence, Ration Card.
  - **Assets & Transport**: Property Papers, Vehicle RC, Pollution Certificate (PUC), Vehicle/Health/Life Insurance.
  - **Life & Utilities**: School/Degree Certificate, Medical Record, Electricity Bill, Other.
- **OCR Autofill**: Tap to scan document images using on-device ML Kit OCR to auto-populate fields like Aadhaar Number, PAN Number, Name, and Expiry Date.
- **File & Image Support**: Import PDFs (`@react-native-documents/picker`) or capture high-resolution images.
- **Edge-to-Edge Viewer**: Dedicated viewer with pinch-to-zoom for images (`react-native-image-pan-zoom`) and horizontal scrolling PDF preview (`react-native-pdf`).
- **Expiry Tracking**: Visual badges alert users when documents are **Expiring Soon** (within 90 days) or **Expired**.

### 3. Reminders & Local Push Notifications (`RemindersScreen`)
- **Automated Expiry Alerts**: Automatically tracks documents with upcoming expiration dates.
- **Interactive Filtering**: Sort reminders by Due Date, Recently Added, or Name, and filter by specific family members via bottom sheet chips.
- **Local Notifications**: Schedules offline background reminders using `@notifee/react-native`.

### 4. Advanced Search & Quick Filtering (`SearchScreen`, `SearchFilterSheet`)
- **Instant Keyword Search**: Search across document titles, member names, and custom document fields.
- **Smart Query Suggestions**: Quick shortcuts for `"expiring"`, `"expired"`, or searching by the last 4 digits of Aadhaar/PAN.
- **Multi-Dimension Filter Sheet**: Refine results by:
  - **Type**: Members vs. Documents.
  - **Category**: Interactive category filter chips.
  - **Family Member**: Filter by specific family members.
- **Search History**: Persisted recent searches with 1-tap execution and clear-all support.

### 5. Bulk Operations & Multi-Selection (`BulkActionBar`, `BulkShareSheet`, `BulkProgressSheet`)
- **Multi-Select Vault**: Long-press any document card to enter selection mode across Vault or Search screens.
- **Bulk Share**: Share multiple documents individually or bundle them into an encrypted compressed `.zip` archive.
- **Bulk Move**: Transfer selected documents from one family member to another in a single tap.
- **Bulk Export/Delete**: Export selected documents directly to device Downloads or batch delete them with confirmation.

### 6. Material 3 UI/UX & Micro-Interactions (60 FPS)
- **Page Transitions**: Standardized 220ms native slide-from-right screen transitions across all stack navigators.
- **Interactive Cards (`SelectableCard`)**: Hardware-accelerated `0.98` scale touch feedback on press without bounce or layout shifts.
- **Primary Buttons (`PrimaryButton`)**: Material ripple feedback and smooth scale animation.
- **Animated Navigation Pills (`BottomNavigationItem`)**: Active tab background pill expands smoothly (`32dp → 48dp`) with color interpolation over 180ms.
- **Floating Action Button (`FloatingActionButton`)**: Scales to `0.94` on tap and rotates 20° when opening the creation workflow.
- **Swipe-to-Dismiss Sheets (`BottomSheetContainer`)**: PanResponder-powered drag handle allowing smooth swipe-down gesture dismissal.
- **Floating Snackbars (`AppSnackbar`)**: Lightweight floating notification snackbars with top slide-down and fade entrance.
- **Low-CPU Skeleton Shimmers (`Skeleton`)**: Native layout-preserving opacity pulse placeholders replacing static loading spinners across all screens.
- **Progressive Image Loading (`FadeInImage`, `MemberAvatar`)**: Smooth 200ms image fade-in transitions with initials or skeleton fallbacks while loading.

---

## 🛠️ Technology Stack & Libraries

| Category | Technology / Library |
| :--- | :--- |
| **Core Framework** | React Native `0.86.0`, React `19.2.3` (Android & iOS) |
| **Local Storage** | `react-native-mmkv` (Synchronous Key-Value Storage), `react-native-fs` (File System) |
| **Navigation** | `@react-navigation/native-stack`, `@react-navigation/bottom-tabs` (`v7`) |
| **Animations & UI** | `react-native-reanimated`, `react-native-linear-gradient`, `react-native-safe-area-context`, `react-native-vector-icons` |
| **ML & OCR** | `@react-native-ml-kit/text-recognition` |
| **Document Viewers** | `react-native-pdf`, `react-native-image-pan-zoom` |
| **File & Photo Pickers** | `@react-native-documents/picker`, `react-native-image-picker` |
| **Notifications** | `@notifee/react-native` |
| **Localization (i18n)** | `i18next`, `react-i18next` |
| **Security & Crypto** | `crypto-js` |

---

## 📂 Project Directory Structure

```text
src/
├── components/
│   ├── dashboard/         # Home overview activity & alert rows
│   ├── ui/                # Reusable Material 3 design system components
│   │   ├── AnimatedChip.jsx
│   │   ├── AppSnackbar.jsx
│   │   ├── BottomNavigationItem.jsx
│   │   ├── BottomSheetContainer.jsx
│   │   ├── EmptyState.jsx
│   │   ├── FadeInImage.jsx
│   │   ├── FloatingActionButton.jsx
│   │   ├── MemberAvatar.jsx
│   │   ├── MemberListItem.jsx
│   │   ├── PrimaryButton.jsx
│   │   └── Skeleton.jsx
│   ├── BulkActionBar.jsx  # Multi-selection action bar
│   ├── ConfirmModal.jsx   # Standardized M3 confirmation dialog
│   ├── DocumentCard.jsx   # Document tile component
│   ├── MemberCard.jsx     # Member tile component
│   ├── ReminderItem.jsx   # Expiry reminder card
│   └── SelectableCard.jsx # Reanimated interactive card wrapper
├── constants/
│   ├── templates.js       # 14+ Indian document category schemas & rules
│   ├── theme.js           # Navy/Saffron colors, typography, shadows, radii
│   └── toastConfig.js     # Floating snackbar configuration
├── context/
│   └── SelectionContext.js# Global multi-selection state management
├── hooks/
│   ├── useBulkActions.js  # Bulk delete, move, share, export hooks
│   └── useLanguageFont.js # Multi-script dynamic typography hook
├── i18n/
│   ├── index.js           # i18next initialization
│   └── locales/           # Translation JSON files (en, hi, mr, ta, te)
├── navigation/
│   └── index.js           # Stack & Bottom Tab navigators with M3 transitions
├── screens/
│   ├── HomeScreen.js      # Smart dashboard with urgent alerts & stats
│   ├── VaultScreen.js     # Document vault with category filtering
│   ├── MembersScreen.js   # Family member list & management
│   ├── MemberDetailScreen.js # Member-specific document vault
│   ├── MemberFormScreen.js# Add/Edit member profile
│   ├── DocumentFormScreen.js # Add/Edit document with OCR scanner
│   ├── DocumentViewerScreen.js # Edge-to-edge PDF/Image viewer
│   ├── SearchScreen.jsx   # Advanced keyword & filtered search
│   ├── RemindersScreen.js # Expiry reminders & notification schedule
│   ├── SettingsScreen.js  # PIN/Biometric security, languages & backups
│   ├── EmergencyScreen.js # Secondary SOS read-only mode
│   ├── OnboardingScreen.js# First-time user setup
│   └── PinScreen.js       # Lock screen & authentication
├── store/
│   └── index.js           # MMKV persistent store & AppContext
└── utils/
    ├── dashboardUtils.js  # Stat calculators & activity loggers
    ├── dateUtils.js       # Multi-language date formatters
    ├── fs.js              # Native file system wrappers
    ├── ocrUtils.js        # ML Kit OCR text parser & Aadhaar/PAN matcher
    ├── searchUtils.js     # Multi-attribute search engine
    └── shareUtils.js      # Secure file share & ZIP compression
```

---

## ⚡ Getting Started (Local Development)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Metro Bundler
```bash
npm start
```

### 3. Run on Device / Emulator
```bash
# Android
npm run android

# iOS (macOS required)
npm run ios
```

---

## 🤖 Notes for AI Agents & Developers Contributing New Features
When suggesting or developing new features for **ParivarVault**, always adhere to the core design and architectural principles of the app:
1. **Never break Offline-First**: All data must remain on-device. Do not introduce mandatory cloud APIs or external backend servers.
2. **Use MMKV for State & Metadata**: Store user settings, document metadata, and activity logs in `src/store/index.js` using MMKV. Store physical files in `RNFS.DocumentDirectoryPath`.
3. **Respect Material 3 Design & 60 FPS**: Use `react-native-reanimated` (`useSharedValue`, `useAnimatedStyle`, `withTiming`) for any new UI interactions. Avoid heavy blur/glassmorphism or expensive Javascript-thread animations.
4. **Maintain 5-Language i18n Support**: Add new translation keys to all 5 locale files (`en.json`, `hi.json`, `mr.json`, `ta.json`, `te.json`) and use `useLanguageFont()` for any text styles.
