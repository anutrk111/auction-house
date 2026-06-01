import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_text_field.dart';
import '../../routes/app_router.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _acceptTerms = false;
  bool _consentDpdp = false;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _register() async {
    if (!_formKey.currentState!.validate()) return;
    if (!_acceptTerms || !_consentDpdp) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please accept terms and consent')));
      return;
    }
    final error = await ref.read(authStateProvider.notifier).register({
      'fullName': _nameController.text.trim(),
      'email': _emailController.text.trim(),
      'phone': _phoneController.text.trim(),
      'password': _passwordController.text,
      'role': 'buyer',
      'acceptTerms': true,
      'consentForDpdp': true,
    });
    if (error == null && mounted) {
      Navigator.of(context).pushReplacementNamed(AppRouter.home);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authStateProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Register')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                AppTextField(label: 'Full Name', controller: _nameController, prefixIcon: const Icon(Icons.person_outline)),
                const SizedBox(height: 16),
                AppTextField(label: 'Email', controller: _emailController, keyboardType: TextInputType.emailAddress, prefixIcon: const Icon(Icons.email_outlined)),
                const SizedBox(height: 16),
                AppTextField(label: 'Phone', controller: _phoneController, keyboardType: TextInputType.phone, prefixIcon: const Icon(Icons.phone_outlined)),
                const SizedBox(height: 16),
                AppTextField(label: 'Password', controller: _passwordController, obscureText: true, prefixIcon: const Icon(Icons.lock_outlined)),
                const SizedBox(height: 16),
                CheckboxListTile(
                  title: const Text('Accept Terms & Conditions'),
                  value: _acceptTerms,
                  onChanged: (v) => setState(() => _acceptTerms = v ?? false),
                  controlAffinity: ListTileControlAffinity.leading,
                ),
                CheckboxListTile(
                  title: const Text('Consent to DPDP data processing'),
                  value: _consentDpdp,
                  onChanged: (v) => setState(() => _consentDpdp = v ?? false),
                  controlAffinity: ListTileControlAffinity.leading,
                ),
                if (auth.error != null) ...[
                  const SizedBox(height: 8),
                  Text(auth.error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
                ],
                const SizedBox(height: 24),
                AppButton(label: 'Register', loading: auth.isLoading, onPressed: _register),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
