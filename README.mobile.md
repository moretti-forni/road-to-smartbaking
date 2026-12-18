# RoadToSmartBaking mobile app

One Capacitor app ships to iOS and Android. It packages a React Router build from shared project code and uses the existing HTTPS API. The iOS bundle ID is `com.morettiforni.roadtosmartbaking.ios`. The Android application ID is `com.morettiforni.roadtosmartbaking`.

## Setup

- Use Node 22.13+ and run `npm ci` from the repository root.
- **iOS:** Use a Mac with Xcode 26+ and an iOS simulator or signed device. Open `ios/App/App.xcodeproj` in Xcode.
- **Android:** Use Android Studio with SDK 36 and an emulator or device. Open the `android/` directory in Android Studio. The project targets API 36 and supports API 24+.

## Build and run against dev

For local mobile builds, add `MOBILE_API_BASE_URL=https://dev.roadtosmartbaking.com/api/v1` to `.env.local` to leave the web API unchanged. An explicit `NEXT_PUBLIC_API_BASE_URL` takes precedence.

Run these commands from the repository root. The API and media URLs are embedded at build time. Run the sync again whenever either URL changes.

```sh
export NEXT_PUBLIC_API_BASE_URL=https://dev.roadtosmartbaking.com/api/v1
export NEXT_PUBLIC_MEDIA_BASE_URL=https://d3qfdqu26x4ym8.cloudfront.net

npm run mobile:sync
```

| Command                  | What it does                                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `npm run mobile:build`   | Generates the static web bundle in `build/client/`.                                                             |
| `npm run mobile:sync`    | Builds the bundle and syncs it to both native projects. It already runs the build, so you can run it by itself. |
| `npm run mobile:ios`     | Builds, syncs, and launches the iOS app on a simulator or device.                                               |
| `npm run mobile:android` | Builds, syncs, and launches the Android app on an emulator or device.                                           |
| `npx cap open ios`       | Opens the iOS project in Xcode after sync.                                                                      |
| `npx cap open android`   | Opens the Android project in Android Studio after sync.                                                         |

Edit shared code in `src/`, native routing adapters in `mobile-source/`, and platform settings in `ios/` or `android/`. The build regenerates `mobile/`. Keep database credentials and AWS secrets on the server.

## API access and shared media

| Build                     | API base URL                               |
| ------------------------- | ------------------------------------------ |
| Internal device testing   | `https://dev.roadtosmartbaking.com/api/v1` |
| App Store and Google Play | `https://www.roadtosmartbaking.com/api/v1` |

Both builds use the same published media library at `https://d3qfdqu26x4ym8.cloudfront.net`. The API host determines where listing requests and reports are stored. Keep dev uploads disabled while dev uses the shared media library.

The current Capacitor defaults are `capacitor://localhost` on iOS and `https://localhost` on Android. Confirm them on the devices, then add the exact origins to **dev**'s Amplify `RTSM_ALLOWED_ORIGINS` setting. Preserve any existing entries, separate origins with commas, and redeploy dev. Repeat on `main` when preparing the production-connected build. A `403` preflight means the origin is blocked. For an allowed origin, expect `204` and a matching `Access-Control-Allow-Origin` response header.

```sh
for origin in capacitor://localhost https://localhost; do
  curl -i -X OPTIONS 'https://dev.roadtosmartbaking.com/api/v1/requests' \
    -H "Origin: $origin" \
    -H 'Access-Control-Request-Method: POST' \
    -H 'Access-Control-Request-Headers: content-type'
done
```

## Device smoke test

On both platforms, verify that the app opens and that Italian and English navigation, venue search and map, saved venues after restart, story details, shared images, privacy links, and network error recovery work. Submit one synthetic listing request against dev, verify it lands only in `morettihub-dev`, then remove it. Check that production builds use the production API and that the consumer app does not expose Studio. The current mobile route map still includes `/admin`, so review that route before submission.

The dev bundle currently builds with a warning about an unresolved `/media/68985c0964a0da603cfc.jpg` CSS reference. Check the affected image on devices before release.

## Prepare both store builds

1. From a reviewed release commit, set `NEXT_PUBLIC_API_BASE_URL=https://www.roadtosmartbaking.com/api/v1`, keep the shared media URL, and run `npm run mobile:sync` again.
2. **iOS:** Set the signing team and increment version/build in Xcode. Archive the app and upload the signed build to App Store Connect. Use TestFlight for beta testing. [Apple submission requirements](https://developer.apple.com/news/upcoming-requirements/)
3. **Android:** Increment `versionCode` and update `versionName` in `android/app/build.gradle`. Generate a signed Android App Bundle (`.aab`) in Android Studio and upload it to a Play testing track before submitting to production. Check the account's testing requirements early. [Google Play target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878) · [Testing rules for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
4. Prepare store screenshots, age ratings, privacy disclosures and a public privacy policy that match the build and its listing form. Give reviewers clear steps to try venue search, saved places and stories. [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
5. Submit both versions in parallel. Choose manual release on iOS if coordinating a launch. Google Play Managed publishing is unavailable for an app's first publication, so confirm both listings are live before announcing. [Apple manual release](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/select-an-app-store-version-release-option) · [Google Play publishing controls](https://support.google.com/googleplay/android-developer/answer/9859654)

### Build the signed Android bundle from the terminal

Keep the upload keystore outside Git. Set these values privately in `~/.gradle/gradle.properties`:

- `MYAPP_UPLOAD_STORE_FILE` accepts an absolute path. A relative path is resolved from `android/app/`.
- `MYAPP_UPLOAD_KEY_ALIAS` is the alias registered for the upload key.
- `MYAPP_UPLOAD_STORE_PASSWORD` and `MYAPP_UPLOAD_KEY_PASSWORD` are the local signing passwords.

After syncing the production assets, run:

```sh
cd android
./gradlew :app:bundleRelease
jarsigner -verify app/build/outputs/bundle/release/app-release.aab
```

The build signs the bundle when all four upload properties are set. Before uploading, confirm that `jarsigner` reports `jar verified` and use the `app-release.aab` from `android/app/build/outputs/bundle/release/`.
