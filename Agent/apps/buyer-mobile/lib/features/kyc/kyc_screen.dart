import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/widgets/app_text_field.dart';
import '../../core/widgets/app_button.dart';

class KycScreen extends ConsumerStatefulWidget {
  const KycScreen({super.key});

  @override
  ConsumerState<KycScreen> createState() => _KycScreenState();
}

class _KycScreenState extends ConsumerState<KycScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _panController = TextEditingController();
  final _aadhaarController = TextEditingController();
  bool _consentDpdp = false;
  bool _loading = false;

  @override
  void dispose() {
    _nameController.dispose();
    _panController.dispose();
    _aadhaarController.dispose();
    super.dispose();
  }

  Future<void> _submitKyc() async {
    if (!_formKey.currentState!.validate() || !_consentDpdp) return;

    setState(() => _loading = true);
    try {
      final api = ref.read(apiClientProvider);
      // PAN and Aadhaar are transmitted over TLS, encrypted server-side
      await api.post('/kyc/submit', body: {
        'fullName': _nameController.text.trim(),
        'panNumber': _panController.text.trim(),
        'aadhaarNumber': _aadhaarController.text.trim(),
        'consentDpdp': true,
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('KYC submitted for verification')));
        _panController.clear();
        _aadhaarController.clear();
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('KYC error: $e')));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authStateProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('KYC Verification')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('KYC Status: ${auth.kycStatus ?? 'not_submitted'}', style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 24),
              AppTextField(label: 'Full Name (as per PAN)', controller: _nameController),
              const SizedBox(height: 16),
              AppTextField(label: 'PAN Number', controller: _panController, hint: 'ABCDE1234F'),
              const SizedBox(height: 16),
              AppTextField(label: 'Aadhaar Number', controller: _aadhaarController, hint: '1234 1234 1234'),
              const SizedBox(height: 16),
              CheckboxListTile(
                title: const Text('I consent to DPDP data processing'),
                value: _consentDpdp,
                onChanged: (v) => setState(() => _consentDpdp = v ?? false),
                controlAffinity: ListTileControlAffinity.leading,
              ),
              const SizedBox(height: 24),
              AppButton(label: 'Submit KYC', loading: _loading, onPressed: _submitKyc),
              const SizedBox(height: 16),
              Text(
                'PAN and Aadhaar are transmitted securely and encrypted at rest. Only masked values are displayed.',
                style: TextStyle(color: Colors.grey[600], fontSize: 12),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
