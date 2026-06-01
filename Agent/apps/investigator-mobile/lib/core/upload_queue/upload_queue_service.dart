import 'package:flutter/material.dart';
import '../storage/token_storage.dart';
import '../network/api_client.dart';

class UploadQueueService {
  final TokenStorage _storage;
  final ApiClient _api;
  static const _queueKey = 'upload_queue';

  UploadQueueService(this._storage, this._api);

  Future<void> enqueue(Map<String, dynamic> item) async {
    if (!AppConfig.enableOfflineUploadQueue) {
      throw Exception('Offline upload queue is disabled in config');
    }
    // In production, store queue locally using Hive or shared_preferences
    // This is a dev-only placeholder
    final queue = await getQueue();
    queue.add(item);
    // await _storage.saveQueue(queue);
  }

  Future<List<Map<String, dynamic>>> getQueue() async {
    // In production, read from local storage
    return [];
  }

  Future<void> processQueue() async {
    final queue = await getQueue();
    for (final item in queue) {
      try {
        await _api.uploadFile(
          item['endpoint'] as String,
          item['filePath'] as String,
          fields: item['fields'] as Map<String, dynamic>?,
        );
      } catch (_) {
        // keep in queue for retry
        break;
      }
    }
  }

  Future<void> removeFromQueue(int index) async {
    final queue = await getQueue();
    queue.removeAt(index);
    // await _storage.saveQueue(queue);
  }
}
