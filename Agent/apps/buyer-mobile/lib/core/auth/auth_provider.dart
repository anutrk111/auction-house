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
  final String? kycStatus;
  final String? error;

  const AuthState({
    this.isAuthenticated = false,
    this.isLoading = true,
    this.role,
    this.kycStatus,
    this.error,
  });

  AuthState copyWith({
    bool? isAuthenticated,
    bool? isLoading,
    String? role,
    String? kycStatus,
    String? error,
  }) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isLoading: isLoading ?? this.isLoading,
      role: role ?? this.role,
      kycStatus: kycStatus ?? this.kycStatus,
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
      await _storage.setKycStatus(user['kycStatus'] as String? ?? 'not_submitted');
      state = state.copyWith(
        isAuthenticated: true,
        isLoading: false,
        role: user['role'] as String?,
        kycStatus: user['kycStatus'] as String?,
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
      await _storage.setAccessToken(result['accessToken'] as String?);
      await _storage.setRefreshToken(result['refreshToken'] as String?);
      await _storage.setUserRole(result['role'] as String);
      await _storage.setKycStatus(result['kycStatus'] as String? ?? 'not_submitted');
      state = state.copyWith(
        isAuthenticated: true,
        isLoading: false,
        role: result['role'] as String?,
        kycStatus: result['kycStatus'] as String?,
      );
      return null;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return e.toString();
    }
  }

  Future<String?> register(Map<String, dynamic> data) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final result = await _api.post('/auth/register', body: data);
      await _storage.setAccessToken(result['accessToken'] as String?);
      await _storage.setRefreshToken(result['refreshToken'] as String?);
      await _storage.setUserRole(result['role'] as String);
      state = state.copyWith(
        isAuthenticated: true,
        isLoading: false,
        role: result['role'] as String?,
      );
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
}
