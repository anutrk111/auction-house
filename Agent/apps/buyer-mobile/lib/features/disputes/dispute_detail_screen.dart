import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/error_state.dart';

final disputeDetailProvider = FutureProvider.family<Map<String, dynamic>, String>((ref, id) async {
  final api = ref.read(apiClientProvider);
  return api.get('/disputes/$id');
});

class DisputeDetailScreen extends ConsumerStatefulWidget {
  final String disputeId;

  const DisputeDetailScreen({super.key, required this.disputeId});

  @override
  ConsumerState<DisputeDetailScreen> createState() => _DisputeDetailScreenState();
}

class _DisputeDetailScreenState extends ConsumerState<DisputeDetailScreen> {
  final _messageController = TextEditingController();

  Future<void> _sendMessage() async {
    if (_messageController.text.trim().isEmpty) return;
    try {
      await ref.read(apiClientProvider).post('/disputes/${widget.disputeId}/messages', body: {
        'content': _messageController.text.trim(),
      });
      _messageController.clear();
      ref.invalidate(disputeDetailProvider(widget.disputeId));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    }
  }

  @override
  void dispose() {
    _messageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final detail = ref.watch(disputeDetailProvider(widget.disputeId));

    return Scaffold(
      appBar: AppBar(title: const Text('Dispute Detail')),
      body: detail.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(disputeDetailProvider(widget.disputeId))),
        data: (d) {
          final messages = d['messages'] as List<dynamic>? ?? [];
          return Column(
            children: [
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Ticket: ${d['ticketNumber'] ?? ''}', style: Theme.of(context).textTheme.titleMedium),
                            Text('Status: ${d['status'] ?? ''}'),
                            Text('Type: ${d['type'] ?? ''}'),
                            if (d['description'] != null) ...[const SizedBox(height: 8), Text(d['description'] as String)],
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text('Messages', style: Theme.of(context).textTheme.titleMedium),
                    ...messages.map((m) {
                      final msg = m as Map<String, dynamic>;
                      return ListTile(
                        title: Text(msg['content'] as String? ?? ''),
                        subtitle: Text('${msg['senderRole'] ?? ''} - ${msg['timestamp'] ?? ''}'),
                      );
                    }),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Row(children: [
                  Expanded(
                    child: TextField(
                      controller: _messageController,
                      decoration: const InputDecoration(hintText: 'Type a message...', border: OutlineInputBorder()),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(onPressed: _sendMessage, icon: const Icon(Icons.send)),
                ]),
              ),
            ],
          );
        },
      ),
    );
  }
}
