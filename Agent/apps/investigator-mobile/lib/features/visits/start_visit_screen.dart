import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/gps/location_service.dart';
import '../../core/network/api_client.dart';
import '../visits/visit_in_progress_screen.dart';

final locationServiceProvider = Provider<LocationService>((ref) => LocationService());

class StartVisitScreen extends ConsumerStatefulWidget {
  final String assignmentId;

  const StartVisitScreen({super.key, required this.assignmentId});

  @override
  ConsumerState<StartVisitScreen> createState() => _StartVisitScreenState();
}

class _StartVisitScreenState extends ConsumerState<StartVisitScreen> {
  final _locationService = LocationService();
  bool _loading = true;
  String? _error;
  double? _lat;
  double? _lon;
  double? _accuracy;

  @override
  void initState() {
    super.initState();
    _initLocation();
  }

  Future<void> _initLocation() async {
    setState(() => _loading = true);
    final granted = await _locationService.requestPermission();
    if (!granted) {
      setState(() { _loading = false; _error = 'Location permission required'; });
      return;
    }
    final pos = await _locationService.getCurrentLocation();
    if (pos == null) {
      setState(() { _loading = false; _error = 'Could not get location. Ensure GPS is enabled.'; });
      return;
    }
    setState(() {
      _lat = pos.latitude;
      _lon = pos.longitude;
      _accuracy = pos.accuracy;
      _loading = false;
    });
  }

  Future<void> _startVisit() async {
    if (_lat == null || _lon == null) return;
    setState(() => _loading = true);
    try {
      final api = ref.read(apiClientProvider);
      final result = await api.post('/investigator/visits', body: {
        'assignmentId': widget.assignmentId,
        'startLatitude': _lat,
        'startLongitude': _lon,
      });
      if (mounted) {
        Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => VisitInProgressScreen(
          visitId: result['id'] as String,
          assignmentId: widget.assignmentId,
        )));
      }
    } catch (e) {
      setState(() { _loading = false; _error = e.toString(); });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Start Visit')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_loading) ...[
              const LoadingIndicator(),
              const SizedBox(height: 16),
              const Text('Acquiring GPS position...', textAlign: TextAlign.center),
            ] else if (_error != null) ...[
              Icon(Icons.location_off, size: 64, color: Theme.of(context).colorScheme.error),
              const SizedBox(height: 16),
              Text(_error!, textAlign: TextAlign.center),
              const SizedBox(height: 24),
              ElevatedButton(onPressed: _initLocation, child: const Text('Retry')),
            ] else ...[
              const Icon(Icons.location_on, size: 64, color: Colors.green),
              const SizedBox(height: 16),
              Text('GPS Position Acquired', style: Theme.of(context).textTheme.titleMedium, textAlign: TextAlign.center),
              const SizedBox(height: 8),
              Text('Lat: $_lat', textAlign: TextAlign.center),
              Text('Lon: $_lon', textAlign: TextAlign.center),
              Text('Accuracy: ${_accuracy?.toStringAsFixed(1) ?? 'N/A'}m', textAlign: TextAlign.center),
              const SizedBox(height: 32),
              if (ref.read(apiClientProvider) != null)
                ElevatedButton.icon(
                  onPressed: _startVisit,
                  icon: const Icon(Icons.play_arrow),
                  label: const Text('Start Verification Visit'),
                  style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white, minimumSize: const Size(double.infinity, 48)),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

class LoadingIndicator extends StatelessWidget {
  const LoadingIndicator({super.key});

  @override
  Widget build(BuildContext context) {
    return const Center(child: CircularProgressIndicator());
  }
}
