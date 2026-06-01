import 'package:geolocator/geolocator.dart';
import '../../core/config/app_config.dart';

class LocationService {
  Future<bool> requestPermission() async {
    final permission = await Geolocator.requestPermission();
    return permission == LocationPermission.always || permission == LocationPermission.whileInUse;
  }

  Future<Position?> getCurrentLocation() async {
    try {
      return await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
        timeLimit: const Duration(seconds: 15),
      );
    } catch (_) {
      return null;
    }
  }

  double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
    return Geolocator.distanceBetween(lat1, lon1, lat2, lon2);
  }

  bool isWithinGeofence(double userLat, double userLon, double propertyLat, double propertyLon) {
    final distance = calculateDistance(userLat, userLon, propertyLat, propertyLon);
    return distance <= AppConfig.geofenceRadiusMeters;
  }

  Future<LocationServiceStatus> checkServiceStatus() async {
    return await Geolocator.isLocationServiceEnabled()
        ? LocationServiceStatus.enabled
        : LocationServiceStatus.disabled;
  }
}

enum LocationServiceStatus { enabled, disabled }
