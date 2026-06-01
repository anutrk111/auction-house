import 'package:flutter_test/flutter_test.dart';
import 'package:investigator_mobile/core/utils/helpers.dart';

void main() {
  group('Login form validation', () {
    test('valid email and password returns true', () {
      expect(validateLoginForm('test@example.com', 'password123'), true);
    });

    test('empty email returns false', () {
      expect(validateLoginForm('', 'password123'), false);
    });

    test('empty password returns false', () {
      expect(validateLoginForm('test@example.com', ''), false);
    });

    test('invalid email returns false', () {
      expect(validateLoginForm('notanemail', 'password123'), false);
    });

    test('short password returns false', () {
      expect(validateLoginForm('test@example.com', '12345'), false);
    });
  });

  group('Corner photo checklist validation', () {
    test('all corners completed returns true', () {
      final required = ['North', 'East', 'South', 'West', 'Road-facing', 'Entrance', 'Boundary'];
      final completed = List<String>.from(required);
      expect(validateCornerPhotoChecklist(completed, required), true);
    });

    test('missing corners returns false', () {
      final required = ['North', 'East', 'South', 'West'];
      final completed = ['North', 'East'];
      expect(validateCornerPhotoChecklist(completed, required), false);
    });

    test('empty completed list returns false', () {
      final required = ['North', 'East'];
      expect(validateCornerPhotoChecklist([], required), false);
    });
  });

  group('Geofence distance calculation', () {
    test('same point returns 0 distance', () {
      final distance = GeofenceHelper.calculateDistance(19.1136, 72.8697, 19.1136, 72.8697);
      expect(distance, closeTo(0, 1));
    });

    test('nearby points are within 50m geofence', () {
      // ~30m offset
      final distance = GeofenceHelper.calculateDistance(19.1136, 72.8697, 19.11387, 72.8697);
      expect(distance, lessThan(50));
    });

    test('far points exceed geofence', () {
      // ~1km offset
      final distance = GeofenceHelper.calculateDistance(19.1136, 72.8697, 19.1200, 72.8800);
      expect(distance, greaterThan(50));
    });

    test('isWithinGeofence returns true for nearby point', () {
      expect(GeofenceHelper.isWithinGeofence(19.1136, 72.8697, 19.1138, 72.8698, 50), true);
    });

    test('isWithinGeofence returns false for far point', () {
      expect(GeofenceHelper.isWithinGeofence(19.1136, 72.8697, 19.1200, 72.8800, 50), false);
    });
  });

  group('Visit report validation', () {
    test('valid report returns true', () {
      expect(validateVisitReport('Property matches listing', 19.1136, 72.8697), true);
    });

    test('empty notes returns false', () {
      expect(validateVisitReport('', 19.1136, 72.8697), false);
    });

    test('null GPS returns false', () {
      expect(validateVisitReport('Good condition', null, null), false);
    });
  });
}
