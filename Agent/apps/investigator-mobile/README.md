# Investigator Mobile App

Flutter-based mobile app for property investigators on the Auction Platform.

## Prerequisites

- Flutter SDK 3.x
- Dart 3.x
- Android SDK or Xcode (for device builds)

## Setup

```bash
cd apps/investigator-mobile
flutter pub get
```

## Configuration

```bash
flutter run --dart-define=API_BASE_URL=http://localhost:4000/v1
```

Available config defines:
- `API_BASE_URL` - Backend API URL (default: http://localhost:4000/v1)
- `GOOGLE_MAPS_API_KEY` - Google Maps API key
- `OLA_MAPS_API_KEY` - Ola Maps API key
- `ENABLE_OFFLINE_UPLOAD_QUEUE` - Enable offline media queue (default: false, dev-only)
- `GEOFENCE_RADIUS_METERS` - GPS geofence radius (default: 50)

## Build

```bash
flutter build apk --debug
flutter build apk --release
flutter build ios --release
```

## Run Tests

```bash
flutter test
flutter analyze
```

## Features

- Login with role check (investigator only)
- Assignment list with status filters
- Assignment detail with property info and GPS coordinates
- GPS-locked visit start
- Live compass heading
- Camera capture with GPS metadata
- 360° photo capture placeholder
- Corner-wise photo checklist (7 corners)
- Media upload with GPS, compass, timestamp
- Submit verification report
- Visit history
- Earnings overview
- Navigation handoff (Google Maps / Ola Maps)

## GPS Security

- All media captures include GPS latitude/longitude/accuracy
- Geofence check before allowing start/submit
- Compass heading stored with media metadata
- End GPS captured on report submission

## Offline Queue

When `ENABLE_OFFLINE_UPLOAD_QUEUE` is true, failed uploads are queued locally for retry.
Default is false (dev-only). In production, use secure local storage for queue persistence.

## Known Limitations

- Full 360° AR stitching not implemented - uses wide-angle photo placeholder
- Offline upload queue is dev-only (uses in-memory storage)
- Navigation opens via url_launcher; deep links may not be available without maps apps
- Camera service uses image_picker (not native camera controller)
