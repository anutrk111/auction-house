# Buyer Mobile App

Flutter-based mobile app for property buyers on the Auction Platform.

## Prerequisites

- Flutter SDK 3.x
- Dart 3.x
- Android SDK or Xcode (for device builds)

## Setup

```bash
cd apps/buyer-mobile
flutter pub get
```

## Configuration

Create a `.env` or use `--dart-define` flags:

```bash
flutter run --dart-define=API_BASE_URL=http://localhost:4000/v1
```

Available config defines:
- `API_BASE_URL` - Backend API URL (default: http://localhost:4000/v1)
- `WS_BASE_URL` - WebSocket URL (default: ws://localhost:4001)
- `GOOGLE_MAPS_API_KEY` - Google Maps API key
- `ENABLE_BIOMETRIC_LOGIN` - Enable biometric login (default: true)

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

- Splash screen with auto-login check
- Login/Register with email/password
- Biometric login (local_auth trigger only; WebAuthn native signing is a placeholder)
- Property listing with search and filters
- Property detail with gallery and verification badge
- Auction listing (active/upcoming/ended)
- Live auction screen with WebSocket updates
- Bid placement form
- My Bids history
- Payment screen (Razorpay checkout placeholder)
- Payment history
- Certificate listing
- KYC submission form
- Watchlist management
- Notifications list
- Dispute center (list, detail, create)
- Profile management

## Security

- Tokens stored in flutter_secure_storage
- PAN/Aadhaar not stored locally after submission
- No API secrets in client code
- 401 auto-refresh with token rotation
- HTTPS-only in production

## Known Limitations

- WebAuthn native signing is a placeholder - uses local_auth trigger only
- Razorpay checkout is a placeholder - requires razorpay_flutter SDK setup
- 360 viewer is a placeholder
- Full offline support not implemented
