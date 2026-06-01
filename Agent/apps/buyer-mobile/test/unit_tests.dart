import 'package:flutter_test/flutter_test.dart';
import 'package:buyer_mobile/core/network/api_client.dart';
import 'package:buyer_mobile/core/storage/token_storage.dart';
import 'package:buyer_mobile/core/auth/auth_provider.dart';
import 'package:buyer_mobile/core/utils/error_mapper.dart';

void main() {
  group('TokenStorage', () {
    test('initial state has no token', () async {
      final storage = TokenStorage();
      expect(await storage.hasToken(), false);
    });
  });

  group('ErrorMapper', () {
    test('maps 401 error correctly', () {
      final result = mapApiError('401 Unauthorized');
      expect(result, contains('Session expired'));
    });

    test('maps 403 error correctly', () {
      final result = mapApiError('403 Forbidden');
      expect(result, contains('permission'));
    });

    test('maps 404 error correctly', () {
      final result = mapApiError('404 Not Found');
      expect(result, contains('not found'));
    });

    test('maps SocketException as connection error', () {
      final result = mapApiError('SocketException: connection failed');
      expect(result, contains('connect'));
    });

    test('returns raw message for unknown errors', () {
      final result = mapApiError('Custom error');
      expect(result, 'Custom error');
    });
  });

  group('AuthState', () {
    test('initial state is loading', () {
      const state = AuthState();
      expect(state.isLoading, true);
      expect(state.isAuthenticated, false);
    });

    test('copyWith creates updated state', () {
      const state = AuthState();
      final updated = state.copyWith(isAuthenticated: true, isLoading: false, role: 'buyer');
      expect(updated.isAuthenticated, true);
      expect(updated.isLoading, false);
      expect(updated.role, 'buyer');
    });
  });
}
