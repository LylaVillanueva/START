# Build and release

Prerequisites: Node.js/npm, an Android SDK with platform tools/build tools, and a compatible JDK. Install dependencies inside `mobile/`, then use `npx expo install --check`, `npm run typecheck`, `npm test`, and `npx expo-doctor` before a device build.

For a locally signed/debug Android build, configure a local Android SDK and run `npm run android` (Expo prebuild + native run). For an installable APK, use Gradle's debug APK task after prebuild (`cd android && ./gradlew assembleDebug`), then install the resulting `android/app/build/outputs/apk/debug/app-debug.apk`. A distributable release APK needs a private signing key and release Gradle configuration; do not commit signing credentials. No APK has been built or device-tested in this environment.

The project targets Expo SDK 58 (React Native 0.88). For free iPhone testing without any build, use Expo Go: see `IPHONE_TESTING.md`. Native iOS builds (`npm run ios`) need a Mac with Xcode and are not required for Expo Go testing. Confirm Expo's SDK-managed versions with `npx expo install --check` before a release. Backup files are unencrypted and must be treated as sensitive personal data.
