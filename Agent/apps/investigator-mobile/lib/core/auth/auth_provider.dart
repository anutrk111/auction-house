import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../storage/token_storage.dart';
import '../network/api_client.dart';

final tokenStorageProvider = Provider<TokenStorage>((ref) => TokenStorage());
final apiClientProvider = Provider<ApiClient>((ref) {
  final storage = ref.read(tokenStorageProvider);
  return ApiClient(storage);
});

final authStateProvider = StateNotifierProvider<AuthStateNotifier, AuthState>((ref) {
  return AuthStateNotifier(ref.read(tokenStorageProvider), ref.read(apiClientProvider));
});

class AuthState {
  final bool isAuthenticated;
  final bool isLoading;
  final String? role;
  final String? error;

  const AuthState({
    this.isAuthenticated = false,
    this.isLoading = true,
    this.role,
    this.error,
  });

  AuthState copyWith({
    bool? isAuthenticated,
    bool? isLoading,
    String? role,
    String? error,
  }) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isLoading: isLoading ?? this.isLoading,
      role: role ?? this.role,
      error: error ?? this.error,
    );
  }
}

class AuthStateNotifier extends StateNotifier<AuthState> {
  final TokenStorage _storage;
  final ApiClient _api;

  AuthStateNotifier(this._storage, this._api) : super(const AuthState());

  Future<void> checkAuth() async {
    state = state.copyWith(isLoading: true, error: null);
    final hasToken = await _storage.hasToken();
    if (!hasToken) {
      state = state.copyWith(isAuthenticated: false, isLoading: false);
      return;
    }
    try {
      final user = await _api.get('/users/me');
      await _storage.setUserRole(user['role'] as String);
      state = state.copyWith(
        isAuthenticated: true,
        isLoading: false,
        role: user['role'] as String?,
      );
    } catch (e) {
      await _storage.clearTokens();
      state = state.copyWith(isAuthenticated: false, isLoading: false);
    }
  }

  Future<String?> login(String email, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final result = await _api.post('/auth/login', body: {'email': email, 'password': password});
      final role = result['role'] as String?;
      if (role != 'investigator') {
        state = state.copyWith(isLoading: false, error: 'Access denied. Only investigator accounts can use this app.');
        return 'Access denied';
      }
      await _storage.setAccessToken(result['accessToken'] as String?);
      await _storage.setRefreshToken(result['refreshToken'] as String?);
      await _storage.setUserRole(role ?? 'investigator');
      state = state.copyWith(isAuthenticated: true, isLoading: false, role: role);
      return null;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return e.toString();
    }
  }

  Future<void> logout() async {
    try {
      await _api.post('/auth/logout');
    } catch (_) {}
    await _storage.clearTokens();
    state = const AuthState(isAuthenticated: false, isLoading: false);
  }

  Future<void> checkRole() async {
    state = state.copyWith(isLoading: true);
    try {
      final user = await _api.get('/users/me');
      final role = user['role'] as String?;
      if (role != 'investigator') {
        state = state.copyWith(isAuthenticated: false, isLoading: false, error: 'This app is for investigators only');
        await _storage.clearTokens();
      } else {
        await _storage.setUserRole(role!);
        state = state.copyWith(isAuthenticated: true, isLoading: false, role: role);
      }
    } catch (e) {
      state = state.copyWith(isLoading: false);
    }
  }
}
