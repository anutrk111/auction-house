class AppConfig {
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:4000/v1',
  );

  static const String wsBaseUrl = String.fromEnvironment(
    'WS_BASE_URL',
    defaultValue: 'ws://localhost:4001',
  );

  static const String googleMapsApiKey = String.fromEnvironment(
    'GOOGLE_MAPS_API_KEY',
    defaultValue: '',
  );

  static const String olaMapsApiKey = String.fromEnvironment(
    'OLA_MAPS_API_KEY',
    defaultValue: '',
  );

  static const bool enableOfflineUploadQueue = bool.fromEnvironment(
    'ENABLE_OFFLINE_UPLOAD_QUEUE',
    defaultValue: false,
  );

  static const int geofenceRadiusMeters = 50;
  static const int connectTimeoutMs = 15000;
  static const int receiveTimeoutMs = 15000;
}
