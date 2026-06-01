import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class TokenStorage {
  final FlutterSecureStorage _storage = const FlutterSecureStorage();
  static const _accessTokenKey = 'access_token';
  static const _refreshTokenKey = 'refresh_token';
  static const _userRoleKey = 'user_role';
  static const _kycStatusKey = 'kyc_status';

  Future<void> setAccessToken(String? token) async {
    if (token != null) {
      await _storage.write(key: _accessTokenKey, value: token);
    } else {
      await _storage.delete(key: _accessTokenKey);
    }
  }

  Future<String?> getAccessToken() => _storage.read(key: _accessTokenKey);

  Future<void> setRefreshToken(String? token) async {
    if (token != null) {
      await _storage.write(key: _refreshTokenKey, value: token);
    } else {
      await _storage.delete(key: _refreshTokenKey);
    }
  }

  Future<String?> getRefreshToken() => _storage.read(key: _refreshTokenKey);

  Future<void> setUserRole(String role) => _storage.write(key: _userRoleKey, value: role);

  Future<String?> getUserRole() => _storage.read(key: _userRoleKey);

  Future<void> setKycStatus(String status) => _storage.write(key: _kycStatusKey, value: status);

  Future<String?> getKycStatus() => _storage.read(key: _kycStatusKey);

  Future<void> clearTokens() async {
    await _storage.deleteAll();
  }

  Future<bool> hasToken() async {
    final token = await getAccessToken();
    return token != null && token.isNotEmpty;
  }
}
