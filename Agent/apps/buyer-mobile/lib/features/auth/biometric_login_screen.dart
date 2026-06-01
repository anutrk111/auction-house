import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:local_auth/local_auth.dart';
import '../../core/config/app_config.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_text_field.dart';
import '../../routes/app_router.dart';

class BiometricLoginScreen extends ConsumerStatefulWidget {
  const BiometricLoginScreen({super.key});

  @override
  ConsumerState<BiometricLoginScreen> createState() => _BiometricLoginScreenState();
}

class _BiometricLoginScreenState extends ConsumerState<BiometricLoginScreen> {
  final _emailController = TextEditingController();
  final _localAuth = LocalAuthentication();
  bool _canCheckBiometrics = false;

  @override
  void initState() {
    super.initState();
    _checkBiometrics();
  }

  Future<void> _checkBiometrics() async {
    try {
      final canCheck = await _localAuth.canCheckBiometrics;
      if (mounted) setState(() => _canCheckBiometrics = canCheck);
    } catch (_) {}
  }

  Future<void> _loginWithBiometrics() async {
    if (!_canCheckBiometrics) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Biometrics not available on this device')));
      return;
    }
    try {
      final authenticated = await _localAuth.authenticate(
        localizedReason: 'Login to Auction Platform',
        options: const AuthenticationOptions(biometricOnly: true),
      );
      if (!authenticated) return;

      if (!AppConfig.enableBiometricLogin) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Biometric login is disabled in config')));
        return;
      }

      // Get challenge from server
      final api = ref.read(apiClientProvider);
      final challenge = await api.post('/auth/biometric/login-challenge', body: {
        'email': _emailController.text.trim(),
      });

      // NOTE: Full WebAuthn native signing is a placeholder.
      // In production, use the credential ID from challenge['allowCredentials']
      // and sign with the platform authenticator, then POST to /auth/biometric/login.
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('WebAuthn native signing not fully implemented. Use password login.'),
      ));
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Biometric error: $e')));
      }
    }
  }

  @override
  void dispose() {
    _emailController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authStateProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Biometric Login')),
      body: SafeArea(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const SizedBox(height: 48),
            Icon(
              _canCheckBiometrics ? Icons.fingerprint : Icons.fingerprint_off,
              size: 80,
              color: Theme.of(context).colorScheme.primary,
            ),
            const SizedBox(height: 16),
            Text('Biometric Login', style: Theme.of(context).textTheme.headlineSmall, textAlign: TextAlign.center),
            const SizedBox(height: 8),
            Text(
              _canCheckBiometrics ? 'Use your fingerprint or face to login' : 'Biometrics not available',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Colors.grey[600]),
            ),
            const SizedBox(height: 32),
            AppTextField(
              label: 'Email',
              controller: _emailController,
              keyboardType: TextInputType.emailAddress,
              prefixIcon: const Icon(Icons.email_outlined),
            ),
            const SizedBox(height: 24),
            if (auth.error != null) ...[
              Text(auth.error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
              const SizedBox(height: 8),
            ],
            AppButton(
              label: _canCheckBiometrics ? 'Authenticate with Biometrics' : 'Not Available',
              onPressed: _canCheckBiometrics ? _loginWithBiometrics : null,
              icon: Icons.fingerprint,
            ),
          ],
        ),
      ),
    );
  }
}
