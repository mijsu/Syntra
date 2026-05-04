# Syntra - VS Code Copilot Instructions

> **Purpose**: This file tells GitHub Copilot everything it needs to know about the Syntra project, how to build it, and how to install the APK to a physical Android device connected via USB debugging.

---

## 1. Project Overview

**Syntra** is an AI-powered personal assistant app built as a Next.js 16 web application wrapped with **Capacitor** for native Android deployment. It features:

- AI chatbot with Deep Context Mode (8-layer context engine)
- Smart planner with tasks, reminders, and recurring schedules
- Voice input (speech-to-text) and voice output (text-to-speech)
- Local-first architecture using IndexedDB (Dexie) for offline data
- Prisma ORM with SQLite for server-side persistence
- Native Android notifications for reminders, tasks, and planner events
- Haptic feedback and splash screen on Android

**Package ID**: `com.syntra.assistant`
**App Name**: `Syntra`

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui (New York style) |
| State (Client) | Zustand |
| State (Server) | TanStack Query |
| Database (Server) | Prisma ORM + SQLite |
| Database (Client/Offline) | Dexie (IndexedDB) |
| Native Wrapper | Capacitor 8 |
| Android Build | Gradle 8.14.3 + AGP 8.13.0 |
| Notifications (Local) | `@capacitor/local-notifications` |
| Notifications (Push/FCM) | `@capacitor/push-notifications` |
| Haptics | `@capacitor/haptics` |
| Splash Screen | `@capacitor/splash-screen` |
| Status Bar | `@capacitor/status-bar` |
| AI/LLM | z-ai-web-dev-sdk (backend only) |
| Runtime | Bun |
| Icons | Lucide React |

---

## 3. Project Structure

```
my-project/
├── .github/
│   └── copilot-instructions.md    ← THIS FILE
├── android/                        ← Capacitor Android project
│   ├── app/
│   │   ├── build.gradle            ← App-level Gradle config
│   │   ├── google-services.json    ← FCM config (if push enabled)
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       ├── java/com/syntra/assistant/
│   │       │   ├── MainActivity.java        ← Notification channels + Capacitor bridge
│   │       │   └── SyntraNotificationReceiver.java  ← Boot receiver
│   │       └── res/               ← Icons, splash, layouts
│   ├── build.gradle               ← Root Gradle config
│   ├── variables.gradle           ← SDK versions (compileSdk, targetSdk, minSdk)
│   ├── settings.gradle
│   └── gradlew                    ← Gradle wrapper (use this to build)
├── prisma/
│   └── schema.prisma              ← Server DB schema
├── public/                        ← Static assets (icons, firebase-messaging-sw.js)
├── src/
│   ├── app/
│   │   ├── page.tsx               ← Main app entry (single-page app)
│   │   ├── layout.tsx             ← Root layout with ThemeProvider
│   │   ├── globals.css
│   │   └── api/                   ← Backend API routes
│   ├── components/
│   │   ├── chatbot/               ← All Syntra UI screens
│   │   ├── ui/                    ← shadcn/ui components
│   │   └── theme-provider.tsx
│   ├── hooks/
│   │   ├── use-capacitor-init.ts  ← Initializes native features on app start
│   │   ├── use-notifications.ts   ← Notification permission + scheduling hook
│   │   ├── use-ai.ts
│   │   └── ...
│   └── lib/
│       ├── capacitor-notifications.ts  ← Native notification service (core)
│       ├── notifications.ts            ← Browser fallback notification service
│       ├── offline-db.ts              ← Dexie IndexedDB schema + helpers
│       ├── ai-service.ts              ← AI prompt builder
│       ├── syntra-context-engine.ts    ← 8-layer context aggregation
│       └── db.ts                      ← Prisma client
├── capacitor.config.ts            ← Capacitor configuration
├── next.config.ts                 ← Next.js config (export mode for Capacitor)
├── package.json
└── tsconfig.json
```

---

## 4. Android SDK Version Targeting

The project targets the **latest Android version** for modern device compatibility:

| Property | Value | Notes |
|---|---|---|
| `compileSdkVersion` | **36** | Android 16 (latest) |
| `targetSdkVersion` | **36** | Required for Play Store |
| `minSdkVersion` | **24** | Android 7.0+ (covers 99%+ of devices) |
| Gradle Plugin | **8.13.0** | Latest stable AGP |
| Gradle Wrapper | **8.14.3** | Latest stable Gradle |
| Capacitor | **8.x** | Latest major |

These are defined in `android/variables.gradle`:
```groovy
ext {
    minSdkVersion = 24
    compileSdkVersion = 36
    targetSdkVersion = 36
    // ...
}
```

---

## 5. How to Build the APK

### Prerequisites

1. **Android SDK** must be installed (via Android Studio or command-line tools)
2. **ANDROID_HOME** environment variable must be set
3. **Java 17+** must be available
4. **Bun** is the package manager (not npm or yarn)
5. **USB debugging** must be enabled on the target Android device (Developer Options)

### Step-by-Step Build Process

#### Step 1: Build the Next.js static export

```bash
cd /home/z/my-project
BUILD_TARGET=capacitor bun run build
```

This runs `next build` with `output: "export"`, generating static HTML/JS/CSS files in the `out/` directory. The `BUILD_TARGET=capacitor` env var ensures:
- Static export mode (no server-side rendering)
- Images are unoptimized
- Trailing slashes are added for Capacitor compatibility

#### Step 2: Sync web assets to Android project

```bash
npx cap sync android
```

This copies the `out/` directory contents into `android/app/src/main/assets/public/` and updates native plugin configurations.

#### Step 3: Build the Android APK

**Debug APK** (for development/testing on device):
```bash
cd /home/z/my-project/android
./gradlew assembleDebug
```

The APK will be at:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

**Release APK** (for production, requires signing):
```bash
cd /home/z/my-project/android
./gradlew assembleRelease
```

The APK will be at:
```
android/app/build/outputs/apk/release/app-release-unsigned.apk
```

> **Note**: For release builds, you need to configure signing in `capacitor.config.ts` or `android/app/build.gradle`. For USB debug installs, the debug APK is sufficient.

#### Combined One-Liner

```bash
cd /home/z/my-project && \
BUILD_TARGET=capacitor bun run build && \
npx cap sync android && \
cd android && ./gradlew assembleDebug && cd ..
```

---

## 6. How to Install APK to a Physical Android Device (USB Debugging)

### Prerequisites

1. **Enable Developer Options** on the Android device:
   - Go to **Settings → About Phone**
   - Tap **Build Number** 7 times
   - Developer Options will appear in Settings

2. **Enable USB Debugging**:
   - Go to **Settings → Developer Options**
   - Toggle **USB Debugging** ON
   - (Optional) Toggle **Install via USB** ON

3. **Connect the device** to the laptop via USB cable

4. **Accept the RSA key** prompt on the device when first connected

### Install Using adb

```bash
# Step 1: Verify the device is connected
adb devices
# Should show something like:
# List of devices attached
# ABC123456789    device

# Step 2: Install the debug APK
adb install -r /home/z/my-project/android/app/build/outputs/apk/debug/app-debug.apk
# -r flag = replace existing app (useful for updates)

# Step 3: Launch the app on the device
adb shell am start -n com.syntra.assistant/.MainActivity
```

### Install Using Gradle (Direct Deploy)

Alternatively, you can build and install in one step:

```bash
cd /home/z/my-project/android
./gradlew installDebug
```

This builds the debug APK and installs it to the connected device automatically.

### Full Build + Install One-Liner

```bash
cd /home/z/my-project && \
BUILD_TARGET=capacitor bun run build && \
npx cap sync android && \
cd android && ./gradlew installDebug && cd ..
```

### Troubleshooting adb

```bash
# Device not showing up?
adb kill-server && adb start-server

# Check if device is unauthorized
adb devices
# If it shows "unauthorized", check the device for the RSA key prompt

# Uninstall the app first if having install issues
adb uninstall com.syntra.assistant

# View app logs in real-time
adb logcat -s "SyntraNotifications" "Capacitor" "MainActivity"

# View all logcat
adb logcat | grep -i syntra

# Clear app data
adb shell pm clear com.syntra.assistant
```

---

## 7. Notification System Architecture

### How Notifications Work

Syntra uses a **dual-path notification system**:

1. **Capacitor Local Notifications** (`@capacitor/local-notifications`) — primary path on Android
   - Scheduled from JavaScript using `LocalNotifications.schedule()`
   - Supports exact-time scheduling with `{ at: Date }`
   - Survives app backgrounding (uses Android AlarmManager internally)
   - Does NOT survive device reboot (handled by `SyntraNotificationReceiver`)

2. **Browser Web Notifications** — fallback when running in a browser
   - Uses `setTimeout` for scheduling
   - Only works while the app tab is open

### Notification Flow

```
App Start
  → useCapacitorInit() hook initializes native features
  → Requests notification permission (POST_NOTIFICATIONS on Android 13+)
  → Creates notification channels (reminders, tasks, suggestions, general)
  → Registers push notifications (FCM) if google-services.json is present
  → Schedules all pending notifications from IndexedDB

User Creates Reminder/Task
  → Data saved to IndexedDB (Dexie)
  → scheduleAllNotifications() called
  → Cancels all existing scheduled notifications
  → Re-schedules everything from IndexedDB
  → Each reminder gets a notification at its parsed time
  → Each task gets a 15-minute warning + at-time notification
  → Recurring reminders get next 7 occurrences scheduled

Notification Fires on Device
  → Android shows notification with small icon (ic_stat_syntra)
  → Haptic feedback triggered
  → User taps notification → handleNotificationTap() dispatches navigation event

App Resumes from Background
  → App state listener re-schedules all notifications from IndexedDB
  → Ensures no notifications were lost

Device Reboot
  → SyntraNotificationReceiver receives BOOT_COMPLETED
  → Next app open re-schedules all notifications
```

### Notification Channels

Created in `MainActivity.java`:

| Channel ID | Name | Importance | Use Case |
|---|---|---|---|
| `syntra_reminders` | Reminders | HIGH | Time-sensitive reminder alerts |
| `syntra_tasks` | Tasks | DEFAULT | Task due notifications |
| `syntra_suggestions` | AI Suggestions | LOW | Proactive AI tips |
| `syntra_general` | General | DEFAULT | Misc notifications |

### Android Permissions (AndroidManifest.xml)

| Permission | API Level | Purpose |
|---|---|---|
| `POST_NOTIFICATIONS` | 33+ (Android 13+) | Required to show notifications |
| `SCHEDULE_EXACT_ALARM` | 31+ (Android 12+) | Schedule notifications at exact times |
| `USE_EXACT_ALARM` | 33+ | Alternative exact alarm permission |
| `WAKE_LOCK` | All | Wake device for notification delivery |
| `VIBRATE` | All | Vibration on notification |
| `RECEIVE_BOOT_COMPLETED` | All | Reschedule notifications after reboot |

### Key Files for Notifications

| File | Purpose |
|---|---|
| `src/lib/capacitor-notifications.ts` | Core notification service (scheduling, permissions, push init) |
| `src/lib/notifications.ts` | Browser fallback notifications |
| `src/hooks/use-notifications.ts` | React hook for notification state management |
| `src/hooks/use-capacitor-init.ts` | App startup initialization (permissions, channels, push) |
| `android/.../MainActivity.java` | Notification channel creation |
| `android/.../SyntraNotificationReceiver.java` | Boot completed receiver |

---

## 8. Development Workflow

### Running the Web Dev Server

```bash
cd /home/z/my-project
bun run dev
```

Runs Next.js dev server on port 3000.

### Running on Android Device (Live Reload)

```bash
# Terminal 1: Start dev server
bun run dev

# Terminal 2: Run on device with live reload
CAPACITOR_DEV_SERVER_URL=http://10.0.2.2:3000 npx cap run android
# OR use the npm script:
bun run cap:dev
```

> **Note**: For live reload on a physical device, the device and laptop must be on the same network. Use the laptop's LAN IP (not localhost) in `CAPACITOR_DEV_SERVER_URL`. Find your IP with `ip addr` or `ifconfig`.

### Linting

```bash
bun run lint
```

### Database Operations

```bash
bun run db:push      # Push schema changes to SQLite
bun run db:generate  # Generate Prisma client
```

---

## 9. Capacitor Configuration

The `capacitor.config.ts` controls native behavior:

```typescript
{
  appId: 'com.syntra.assistant',
  appName: 'Syntra',
  webDir: 'out',  // Next.js static export directory
  server: {
    url: process.env.CAPACITOR_DEV_SERVER_URL || undefined,
    cleartext: true,  // Allow HTTP in dev mode
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_syntra',
      iconColor: '#8A57FA',
      sound: 'default',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#17181C',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#17181C',
    },
  },
  android: {
    allowMixedContent: true,
  },
}
```

---

## 10. Next.js Configuration for Capacitor

The `next.config.ts` switches between web and Capacitor modes:

```typescript
const isCapacitorBuild = process.env.BUILD_TARGET === "capacitor";

const nextConfig = {
  output: isCapacitorBuild ? "export" : "standalone",
  images: { unoptimized: isCapacitorBuild },
  trailingSlash: isCapacitorBuild ? true : undefined,
};
```

- **Web mode**: `output: "standalone"` (SSR, API routes work)
- **Capacitor mode**: `output: "export"` (static HTML, no API routes on device)

> **Important**: In Capacitor/export mode, API routes do NOT run. All data must be handled client-side (IndexedDB) or through external services.

---

## 11. Offline-First Data Architecture

Syntra uses **Dexie (IndexedDB)** for all client-side data storage:

| Table | Purpose |
|---|---|
| `tasks` | User tasks with date, time, category, priority |
| `reminders` | Reminders with recurring support |
| `conversations` | Chat conversation metadata |
| `messages` | Individual chat messages |
| `profile` | User profile (name, about me, language) |
| `settings` | App settings (notifications, dark mode, voice tone, etc.) |
| `goals` | Life goals with progress tracking |
| `habits` | Habit tracking with streaks |
| `moods` | Daily mood entries |
| `conversationMemories` | AI memory from conversations |
| `globalMemories` | Cross-conversation persistent memories |
| `insightLog` | AI-generated insights and suggestions |
| `contextCache` | Cached context data with TTL |

The server-side Prisma database mirrors some of these models but is only used when running in web server mode.

---

## 12. Important Constraints & Rules

1. **Single Page App**: The app only uses `/` route defined in `src/app/page.tsx`. No other Next.js routes for UI.
2. **Port 3000**: The dev server must run on port 3000.
3. **Bun Preferred, npm Fallback**: Use `bun` when available. On Windows or environments where Bun is not installed, fall back to `npm` and `npx` — the scripts in `package.json` work with both. All `npx cap` and `npx next` commands work identically.
4. **z-ai-web-dev-sdk**: Must only be used in backend (API routes), never in client-side code.
5. **No Server Actions**: Use API routes instead of Next.js server actions.
6. **Capacitor Plugins**: Import dynamically (lazy-loaded) to avoid crashes in browser mode:
   ```typescript
   const { LocalNotifications } = await import('@capacitor/local-notifications');
   ```
7. **Platform Detection**: Always check `isCapacitorNative()` before using native plugins.
8. **API Routes in Capacitor — Fetch Patching**: In the APK (static export), `/api/*` routes don't exist — they return HTML. A **global fetch patch** in `src/lib/capacitor-api.ts` automatically rewrites `fetch('/api/...')` to `fetch('https://your-server/api/...')` when running in Capacitor native mode. The server URL is read from the Zustand `api-config` store. **Do NOT remove this patch.** See Section 18 for details.
9. **Windows Paths**: If the user is running on Windows, use PowerShell/cmd path syntax (`d:\Projects\Syntra`, `.\gradlew`) instead of Unix syntax (`/home/z/`, `./gradlew`).

---

## 13. Quick Reference Commands

| Task | Command |
|---|---|
| Start dev server | `bun run dev` |
| Lint code | `bun run lint` |
| Build for Capacitor | `BUILD_TARGET=capacitor bun run build` |
| Sync to Android | `npx cap sync android` |
| Build debug APK | `cd android && ./gradlew assembleDebug` |
| Build release APK | `cd android && ./gradlew assembleRelease` |
| Build + install debug APK | `cd android && ./gradlew installDebug` |
| Full build + install | See Section 6 one-liner |
| List connected devices | `adb devices` |
| Install APK to device | `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` |
| Launch app on device | `adb shell am start -n com.syntra.assistant/.MainActivity` |
| View app logs | `adb logcat -s SyntraNotifications Capacitor MainActivity` |
| Uninstall from device | `adb uninstall com.syntra.assistant` |
| Clear app data | `adb shell pm clear com.syntra.assistant` |
| Open in Android Studio | `npx cap open android` |

---

## 14. Common Scenarios for Copilot

### "Build and install the APK to my device"

**On Linux/Mac (this sandbox):**
```bash
# 1. Build the Next.js static export
cd /home/z/my-project
BUILD_TARGET=capacitor bun run build

# 2. Sync web assets to Android project
npx cap sync android

# 3. Build and install debug APK to connected device
cd android && ./gradlew installDebug && cd ..

# 4. Launch the app
adb shell am start -n com.syntra.assistant/.MainActivity
```

**On Windows (user's local machine — PowerShell):**
```powershell
# 1. Build the Next.js static export
Set-Location 'd:\Projects\Syntra'
$env:BUILD_TARGET="capacitor"; npm run build

# 2. Sync web assets to Android project
npx cap sync android

# 3. Build and install debug APK to connected device
Set-Location '.\android'; .\gradlew installDebug; Set-Location ..

# 4. Launch the app
adb shell am start -n com.syntra.assistant/.MainActivity
```

**One-liner (Windows PowerShell):**
```powershell
Set-Location 'd:\Projects\Syntra'; npm install; $env:BUILD_TARGET="capacitor"; npm run build; npx cap sync android; Set-Location '.\android'; .\gradlew installDebug; Set-Location ..
```

### "Update the app on my device after code changes"

Same as above. The `-r` flag in `adb install` or `installDebug` automatically replaces the existing app while preserving data.

### "Check if notifications are working on the device"

```bash
# View notification-related logs
adb logcat -s SyntraNotifications CapacitorNotifications CapacitorInit

# Or broader:
adb logcat | grep -iE "syntra|notification|capacitor"
```

### "The device is not showing up in adb"

```bash
# Restart adb server
adb kill-server && adb start-server

# Check devices
adb devices

# If still not showing:
# 1. Check USB cable is properly connected
# 2. Check USB debugging is enabled in Developer Options
# 3. Check for RSA key prompt on device
# 4. Try a different USB cable/port
# 5. On some devices, set USB connection mode to "File Transfer (MTP)"
```

### "Add a new notification type"

1. Add a new notification channel in `android/app/src/main/java/com/syntra/assistant/MainActivity.java`
2. Add scheduling logic in `src/lib/capacitor-notifications.ts`
3. Call the scheduling function from the appropriate hook or component
4. Rebuild and reinstall the APK

### "Change the app icon"

1. Generate icon files for all densities (mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi)
2. Place them in `android/app/src/main/res/mipmap-*/`
3. Update `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml` if using adaptive icons
4. Rebuild: `cd android && ./gradlew assembleDebug`

---

## 15. Known Build Blockers & Fixes (VERIFIED — encountered during real builds)

These are real issues that were hit during the first APK build. **Read this before building to avoid wasting time.**

### Blocker 1: Firebase google-services.json Placeholder

**Problem**: The file `android/app/google-services.json` exists but contains placeholder/empty credentials. The `android/app/build.gradle` tries to apply the `com.google.gms.google-services` plugin, which fails because the JSON is invalid.

**Current Fix** (already applied in `android/app/build.gradle`):
```groovy
try {
    def servicesJSON = file('google-services.json')
    if (servicesJSON.text) {
        apply plugin: 'com.google.gms.google-services'
    }
} catch(Exception e) {
    logger.info("google-services.json not found, google-services plugin not applied. Push Notifications won't work")
}
```

The `try/catch` ensures the build continues even if google-services.json is invalid or empty. **Do NOT remove this try/catch** unless you have a real Firebase project configured with a valid `google-services.json`.

**If you want real FCM push notifications**: Replace `android/app/google-services.json` with a real one from your Firebase Console project, then the plugin will apply automatically.

**If you don't need FCM**: The app still works perfectly with **Local Notifications** only (reminders, tasks, etc.). Local notifications do NOT require Firebase.

### Blocker 2: Duplicate ic_launcher_background Resource

**Problem**: Android resource conflict — the same resource name `ic_launcher_background` is defined in TWO files:
- `android/app/src/main/res/values/ic_launcher_background.xml` (color value)
- `android/app/src/main/res/drawable/ic_launcher_background.xml` (drawable XML)

This causes a Gradle build error: `Duplicate resources`.

**Fix** (already applied): The `values/ic_launcher_background.xml` file should only contain the color value reference. If the `drawable/ic_launcher_background.xml` defines a drawable with the same name, the `values/` version must be removed or renamed. Check that both files don't declare the same resource name.

**If you see this error again**, remove the duplicate by deleting one of the conflicting files or renaming the resource in one of them.

### Blocker 3: Bun Not Available on Windows

**Problem**: Bun may not be installed on the user's Windows machine, but the instructions reference `bun run build`, `bun run dev`, etc.

**Fix**: All build and install commands work identically with npm:
```bash
# Instead of:
BUILD_TARGET=capacitor bun run build
# Use:
$env:BUILD_TARGET="capacitor"; npm run build   # PowerShell
# OR
set BUILD_TARGET=capacitor && npm run build     # cmd

# Instead of:
bun run dev
# Use:
npm run dev

# Instead of:
npx cap sync android  (this already works with npm)
```

**Always check if Bun is available first**. If `bun --version` fails, use `npm` and `npx`.

### Blocker 4: Dependencies Not Installed

**Problem**: If `node_modules` is missing or stale, the build will fail at the `next build` step.

**Fix**: Always run `npm install` (or `bun install`) before building:
```bash
npm install && $env:BUILD_TARGET="capacitor"; npm run build
```

### Blocker 5: Gradle Wrapper Permission (Linux/Mac)

**Problem**: On Unix systems, `gradlew` may not be executable.

**Fix**:
```bash
chmod +x android/gradlew
```

This is NOT an issue on Windows (`.\gradlew` works without chmod).

---

## 16. Signing the Release APK (Production)

For production distribution, you need a keystore:

1. **Generate a keystore**:
   ```bash
   keytool -genkey -v -keystore syntra-release.keystore -alias syntra -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Configure signing** in `android/app/build.gradle`:
   ```groovy
   android {
       signingConfigs {
           release {
               storeFile file('../../syntra-release.keystore')
               storePassword 'your-store-password'
               keyAlias 'syntra'
               keyPassword 'your-key-password'
           }
       }
       buildTypes {
           release {
               signingConfig signingConfigs.release
               minifyEnabled true
               proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
           }
       }
   }
   ```

3. **Build the signed release APK**:
   ```bash
   cd android && ./gradlew assembleRelease
   ```

4. The signed APK will be at:
   ```
   android/app/build/outputs/apk/release/app-release.apk
   ```

---

## 17. Environment Variables

| Variable | Purpose | When Needed |
|---|---|---|
| `BUILD_TARGET=capacitor` | Switches Next.js to static export mode | Building for Android |
| `CAPACITOR_DEV_SERVER_URL` | Live reload URL (e.g., `http://192.168.1.100:3000`) | Dev on physical device |
| `DATABASE_URL` | Prisma SQLite connection string | Server-side DB access |

---

*Last updated: 2026-05-04 | Syntra v1.0 | Android API 36 (Android 16) | Capacitor 8 | Verified on physical device via USB debugging*

---

## 18. Capacitor API Routing (CRITICAL for APK)

### The Problem

When the app runs as an APK (Capacitor static export), **there are no server-side API routes**. The entire app is static HTML/JS/CSS. When `fetch('/api/chat')` is called, the WebView returns the `index.html` page instead of JSON, causing:

```
Unexpected token '<', "<!DOCTYPE "... is not valid JSON
```

This means ALL AI features (chat, suggestions, task creation, etc.) fail in the APK unless the user configures a remote server URL.

### The Solution

A **global fetch patch** in `src/lib/capacitor-api.ts` intercepts ALL `fetch('/api/...')` calls in Capacitor native mode and rewrites them to use the user's configured server URL:

```
Web mode:    fetch('/api/chat')                     → Same-origin Next.js server
APK mode:    fetch('/api/chat')  → fetch('https://your-server/api/chat')  → Remote Next.js server
```

### How It Works

1. `use-capacitor-init.ts` calls `initializeCapacitorApi()` on app start
2. This patches `window.fetch` to intercept `/api/*` calls
3. The server URL is read from the Zustand `api-config` store (persisted in localStorage)
4. When a user enters their Cloudflare/ngrok/local IP URL in Settings → API Connection:
   - `api-config.ts` calls `setCapacitorServerUrl(url)` to update the patch
   - All subsequent API calls are automatically routed through the remote server

### Required User Setup for APK

To use AI features in the APK, the user MUST:

1. **Run a Next.js dev server** on their laptop: `bun run dev` or `npm run dev`
2. **Expose it via tunnel**: `cloudflared tunnel --url http://localhost:3000` or ngrok
3. **Enter the tunnel URL** in the APK: Settings → API Connection → CUSTOM mode → Paste URL
4. **Click Test Connection** → Should succeed and connect

### Key Files

| File | Role |
|---|---|
| `src/lib/capacitor-api.ts` | Fetch patch, URL resolution, API status checking |
| `src/hooks/use-capacitor-init.ts` | Initializes the patch on app start (Step 1) |
| `src/lib/api-config.ts` | Syncs server URL to patch when user saves connection |

### Common Scenarios

**"Connection Failed" with Cloudflare URL in APK:**
- Make sure the Next.js dev server is running on the laptop
- Make sure the Cloudflare tunnel is active
- Try the URL in a browser first — it should load the Syntra app
- Check that the URL is the ROOT URL (e.g., `https://xxx.trycloudflare.com`), not an API subpath

**"Unexpected token '<'" error in APK:**
- This means the fetch patch isn't working or no server URL is configured
- Check that `use-capacitor-init.ts` is being called (it should be in the main page component)
- Check that the server URL is saved in Settings → API Connection
- Check `adb logcat` for `[CapacitorAPI]` messages

**DEFAULT mode (OpenAI, Gemini, etc.) in APK:**
- DEFAULT mode sends the API key to the server route, which forwards it to the provider
- In APK mode, this requires a running Next.js server as a proxy
- The user MUST configure a server URL even for DEFAULT mode in the APK
