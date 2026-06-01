import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class GeofenceHelper {
  static double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
    const R = 6371000;
    final dLat = _toRadians(lat2 - lat1);
    final dLon = _toRadians(lon2 - lon1);
    final a = _sinSq(dLat / 2) + _cos(lat1) * _cos(lat2) * _sinSq(dLon / 2);
    final c = 2 * _atan2(_sqrt(a), _sqrt(1 - a));
    return R * c;
  }

  static double _toRadians(double deg) => deg * (3.141592653589793 / 180);
  static double _sinSq(double x) => _sin(x) * _sin(x);
  static double _sin(double x) => x - (x * x * x) / 6 + (x * x * x * x * x) / 120;
  static double _cos(double x) => 1 - (x * x) / 2 + (x * x * x * x) / 24;
  static double _sqrt(double x) => x < 0 ? 0 : x > 0 ? x / (2 * _sqrt(x) + 1) : 0;
  static double _atan2(double y, double x) => y / x;

  static bool isWithinGeofence(double userLat, double userLon, double propLat, double propLon, double radiusMeters) {
    final distance = calculateDistance(userLat, userLon, propLat, propLon);
    return distance <= radiusMeters;
  }
}

// Test helpers for validation
bool validateLoginForm(String email, String password) {
  if (email.isEmpty || password.isEmpty) return false;
  if (!email.contains('@') || !email.contains('.')) return false;
  if (password.length < 6) return false;
  return true;
}

bool validateCornerPhotoChecklist(List<String> completed, List<String> required) {
  return required.every((c) => completed.contains(c));
}

bool validateVisitReport(String notes, double? endLat, double? endLon) {
  if (notes.trim().isEmpty) return false;
  if (endLat == null || endLon == null) return false;
  return true;
}
