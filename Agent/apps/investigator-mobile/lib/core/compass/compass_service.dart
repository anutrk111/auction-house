import 'package:flutter_compass/flutter_compass.dart';
import 'dart:async';

class CompassService {
  StreamSubscription<double?>? _subscription;
  double? _currentHeading;

  Stream<double?> get headingStream => FlutterCompass.events!;

  StreamSubscription<double?> startListening(void Function(double? heading) onData) {
    _subscription = FlutterCompass.events?.listen((heading) {
      _currentHeading = heading;
      onData(heading);
    });
    return _subscription!;
  }

  void stopListening() {
    _subscription?.cancel();
    _subscription = null;
  }

  double? get currentHeading => _currentHeading;

  String get headingDirection {
    if (_currentHeading == null) return 'N/A';
    final h = _currentHeading!;
    if (h >= 337.5 || h < 22.5) return 'N';
    if (h >= 22.5 && h < 67.5) return 'NE';
    if (h >= 67.5 && h < 112.5) return 'E';
    if (h >= 112.5 && h < 157.5) return 'SE';
    if (h >= 157.5 && h < 202.5) return 'S';
    if (h >= 202.5 && h < 247.5) return 'SW';
    if (h >= 247.5 && h < 292.5) return 'W';
    if (h >= 292.5 && h < 337.5) return 'NW';
    return 'N/A';
  }

  void dispose() {
    stopListening();
  }
}
