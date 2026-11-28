# Build and release

Prerequisites: Node.js/npm, an Android SDK with platform tools/build tools, and a compatible JDK. Install dependencies inside `mobile/`, then use `npx expo install --check`, `npm run typecheck`, `npm test`, and `npx expo-doctor` before a device build.

For a locally signed/debug Android build, configure a local Android SDK and run `npm run android` (Expo prebuild + native run). For an installable APK, use Gradle's debug APK task after prebuild (`cd android && ./gradlew assembleDebug`), then install the resulting `android/app/build/outputs/apk/debug/app-debug.apk`. A distributable release APK needs a private signing key and release Gradle configuration; do not commit signing credentials. No APK has been built or device-tested in this environment.

The dependency manifest targets Expo SDK 57, chosen to align NativeWind 4's documented stable SDK support ([Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/), [NativeWind installation](https://www.nativewind.dev/docs/getting-started/installation)). Confirm Expo's SDK-managed versions and current release notes before package installation or release. Local backups, when implemented, must be treated as sensitive personal data.
