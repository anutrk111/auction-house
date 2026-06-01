import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/app_text_field.dart';
import '../../core/widgets/app_button.dart';

class CreateDisputeScreen extends ConsumerStatefulWidget {
  const CreateDisputeScreen({super.key});

  @override
  ConsumerState<CreateDisputeScreen> createState() => _CreateDisputeScreenState();
}

class _CreateDisputeScreenState extends ConsumerState<CreateDisputeScreen> {
  final _formKey = GlobalKey<FormState>();
  final _descriptionController = TextEditingController();
  String _type = 'property_mismatch';
  bool _loading = false;

  @override
  void dispose() {
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      await ref.read(apiClientProvider).post('/disputes', body: {
        'type': _type,
        'description': _descriptionController.text.trim(),
        'requestedResolution': 'investigation',
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Dispute raised successfully')));
        Navigator.of(context).pop();
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Raise Dispute')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              DropdownButtonFormField<String>(
                value: _type,
                decoration: const InputDecoration(labelText: 'Dispute Type'),
                items: const [
                  DropdownMenuItem(value: 'property_mismatch', child: Text('Property Mismatch')),
                  DropdownMenuItem(value: 'payment_issue', child: Text('Payment Issue')),
                  DropdownMenuItem(value: 'auction_irregularity', child: Text('Auction Irregularity')),
                  DropdownMenuItem(value: 'fraud', child: Text('Fraud')),
                  DropdownMenuItem(value: 'other', child: Text('Other')),
                ],
                onChanged: (v) => setState(() => _type = v ?? 'other'),
              ),
              const SizedBox(height: 16),
              AppTextField(
                label: 'Description',
                controller: _descriptionController,
                maxLines: 5,
              ),
              const SizedBox(height: 24),
              AppButton(label: 'Submit Dispute', loading: _loading, onPressed: _submit),
            ],
          ),
        ),
      ),
    );
  }
}
