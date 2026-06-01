import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/app_button.dart';
import '../../core/gps/location_service.dart';

class SubmitReportScreen extends ConsumerStatefulWidget {
  final String visitId;
  final String assignmentId;

  const SubmitReportScreen({super.key, required this.visitId, required this.assignmentId});

  @override
  ConsumerState<SubmitReportScreen> createState() => _SubmitReportScreenState();
}

class _SubmitReportScreenState extends ConsumerState<SubmitReportScreen> {
  final _formKey = GlobalKey<FormState>();
  final _notesController = TextEditingController();
  String _condition = 'good';
  String _occupancy = 'vacant';
  bool _isVerified = true;
  bool _loading = false;
  double? _endLat;
  double? _endLon;

  @override
  void initState() {
    super.initState();
    _getEndLocation();
  }

  Future<void> _getEndLocation() async {
    final location = LocationService();
    final pos = await location.getCurrentLocation();
    if (pos != null && mounted) {
      setState(() { _endLat = pos.latitude; _endLon = pos.longitude; });
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    if (_endLat == null || _endLon == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('GPS location required. Ensure GPS is enabled.')));
      return;
    }

    setState(() => _loading = true);
    try {
      final api = ref.read(apiClientProvider);
      await api.post('/investigator/visits/${widget.visitId}/submit', body: {
        'propertyCondition': _condition,
        'occupancyStatus': _occupancy,
        'verificationNotes': _notesController.text.trim(),
        'isVerified': _isVerified,
        'endLatitude': _endLat,
        'endLongitude': _endLon,
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Report submitted successfully')));
        Navigator.of(context).popUntil((route) => route.isFirst);
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Submit Report')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Property Condition', style: Theme.of(context).textTheme.titleMedium),
              DropdownButtonFormField<String>(
                value: _condition,
                items: const [
                  DropdownMenuItem(value: 'good', child: Text('Good')),
                  DropdownMenuItem(value: 'fair', child: Text('Fair')),
                  DropdownMenuItem(value: 'poor', child: Text('Poor')),
                ],
                onChanged: (v) => setState(() => _condition = v ?? 'good'),
              ),
              const SizedBox(height: 16),
              Text('Occupancy Status', style: Theme.of(context).textTheme.titleMedium),
              DropdownButtonFormField<String>(
                value: _occupancy,
                items: const [
                  DropdownMenuItem(value: 'vacant', child: Text('Vacant')),
                  DropdownMenuItem(value: 'occupied', child: Text('Occupied')),
                ],
                onChanged: (v) => setState(() => _occupancy = v ?? 'vacant'),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _notesController,
                decoration: const InputDecoration(labelText: 'Verification Notes', hintText: 'Describe property condition, any discrepancies...'),
                maxLines: 5,
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Notes required' : null,
              ),
              const SizedBox(height: 16),
              CheckboxListTile(
                title: const Text('Property matches listing'),
                value: _isVerified,
                onChanged: (v) => setState(() => _isVerified = v ?? true),
                controlAffinity: ListTileControlAffinity.leading,
              ),
              const SizedBox(height: 8),
              Text('GPS: ${_endLat?.toStringAsFixed(4) ?? 'N/A'}, ${_endLon?.toStringAsFixed(4) ?? 'N/A'}', style: TextStyle(color: Colors.grey[600])),
              const SizedBox(height: 24),
              AppButton(label: 'Submit Report', loading: _loading, onPressed: _submit),
            ],
          ),
        ),
      ),
    );
  }
}

class AppButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final bool loading;

  const AppButton({super.key, required this.label, this.onPressed, this.loading = false});

  @override
  Widget build(BuildContext context) {
    return ElevatedButton(
      onPressed: loading ? null : onPressed,
      style: ElevatedButton.styleFrom(minimumSize: const Size(double.infinity, 48), backgroundColor: Colors.green, foregroundColor: Colors.white),
      child: loading ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : Text(label),
    );
  }
}
