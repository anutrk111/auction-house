import 'package:dio/dio.dart';
import '../config/app_config.dart';
import 'auth_interceptor.dart';
import '../storage/token_storage.dart';

class ApiClient {
  late final Dio _dio;
  final TokenStorage _tokenStorage;

  ApiClient(this._tokenStorage) {
    _dio = Dio(BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: const Duration(milliseconds: AppConfig.connectTimeoutMs),
      receiveTimeout: const Duration(milliseconds: AppConfig.receiveTimeoutMs),
      headers: {'Content-Type': 'application/json'},
    ));
    _dio.interceptors.add(AuthInterceptor(_tokenStorage, _dio));
  }

  Future<Map<String, dynamic>> get(String path, {Map<String, dynamic>? query}) async {
    final response = await _dio.get(path, queryParameters: query);
    return response.data as Map<String, dynamic>;
  }

  Future<List<dynamic>> getList(String path, {Map<String, dynamic>? query}) async {
    final response = await _dio.get(path, queryParameters: query);
    final data = response.data;
    if (data is Map && data['data'] is List) return data['data'] as List<dynamic>;
    if (data is List) return data;
    throw Exception('Unexpected response format');
  }

  Future<Map<String, dynamic>> post(String path, {Map<String, dynamic>? body}) async {
    final response = await _dio.post(path, data: body);
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> patch(String path, {Map<String, dynamic>? body}) async {
    final response = await _dio.patch(path, data: body);
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> delete(String path) async {
    final response = await _dio.delete(path);
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> uploadFile(String path, String filePath, {Map<String, dynamic>? fields}) async {
    final formData = FormData.fromMap({
      'files': await MultipartFile.fromFile(filePath),
      if (fields != null) ...fields,
    });
    final response = await _dio.post(path, data: formData);
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> uploadMultipleFiles(String path, List<String> filePaths, {Map<String, dynamic>? fields}) async {
    final files = await Future.wait(filePaths.map((p) => MultipartFile.fromFile(p)));
    final formData = FormData.fromMap({
      'files': files,
      if (fields != null) ...fields,
    });
    final response = await _dio.post(path, data: formData);
    return response.data as Map<String, dynamic>;
  }

  void setToken(String? token) => _tokenStorage.setAccessToken(token);
  Future<String?> getToken() => _tokenStorage.getAccessToken();
  void clearToken() => _tokenStorage.clearTokens();
}
