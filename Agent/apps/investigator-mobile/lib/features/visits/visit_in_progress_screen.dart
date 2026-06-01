import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/gps/location_service.dart';
import '../../core/compass/compass_service.dart';
import '../../core/camera/camera_service.dart';
import '../../core/network/api_client.dart';
import '../media_capture/corner_photo_flow.dart';
import '../media_capture/tour_360_capture.dart';
import '../reports/submit_report_screen.dart';

class VisitInProgressScreen extends ConsumerStatefulWidget {
  final String visitId;
  final String assignmentId;

  const VisitInProgressScreen({super.key, required this.visitId, required this.assignmentId});

  @override
  ConsumerState<VisitInProgressScreen> createState() => _VisitInProgressScreenState();
}

class _VisitInProgressScreenState extends ConsumerState<VisitInProgressScreen> {
  final _locationService = LocationService();
  final _compassService = CompassService();
  final _cameraService = CameraService();
  double? _currentLat;
  double? _currentLon;
  double? _heading;
  String _headingDir = 'N/A';
  final List<Map<String, dynamic>> _capturedMedia = [];
  final List<String> _completedCorners = [];

  static const _cornerLabels = ['North', 'East', 'South', 'West', 'Road-facing', 'Entrance', 'Boundary'];

  @override
  void initState() {
    super.initState();
    _startGps();
    _startCompass();
  }

  void _startGps() async {
    final pos = await _locationService.getCurrentLocation();
    if (pos != null && mounted) {
      setState(() { _currentLat = pos.latitude; _currentLon = pos.longitude; });
    }
  }

  void _startCompass() {
    _compassService.startListening((heading) {
      if (mounted) {
        setState(() {
          _heading = heading;
          _headingDir = _compassService.headingDirection;
        });
      }
    });
  }

  Future<void> _capturePhoto({String? side}) async {
    final photo = await _cameraService.capturePhoto();
    if (photo == null) return;

    final pos = await _locationService.getCurrentLocation();

    setState(() {
      _capturedMedia.add({
        'path': photo.path,
        'type': side != null ? 'corner_photo' : 'photo_regular',
        'side': side,
        'latitude': pos?.latitude,
        'longitude': pos?.longitude,
        'heading': _heading,
        'headingDir': _headingDir,
        'timestamp': DateTime.now().toIso8601String(),
        'uploaded': false,
      });
      if (side != null && !_completedCorners.contains(side)) {
        _completedCorners.add(side);
      }
    });

    _uploadMedia(photo.path, side: side);
  }

  Future<void> _capture360() async {
    final photo = await _cameraService.capturePanorama();
    if (photo == null) return;

    final pos = await _locationService.getCurrentLocation();

    setState(() {
      _capturedMedia.add({
        'path': photo.path,
        'type': 'photo_360',
        'latitude': pos?.latitude,
        'longitude': pos?.longitude,
        'heading': _heading,
        'headingDir': _headingDir,
        'timestamp': DateTime.now().toIso8601String(),
        'uploaded': false,
      });
    });

    _uploadMedia(photo.path, mediaType: 'photo_360');
  }

  Future<void> _uploadMedia(String path, {String? side, String mediaType = 'photo_regular'}) async {
    try {
      final api = ref.read(apiClientProvider);
      await api.uploadFile('/investigator/visits/${widget.visitId}/media', path, fields: {
        'mediaType': mediaType,
        'latitude': '${_currentLat ?? 0}',
        'longitude': '${_currentLon ?? 0}',
        'capturedAt': DateTime.now().toIso8601String(),
        if (side != null) 'side': side,
        if (_heading != null) 'compassHeading': '$_heading',
      });
      if (mounted) {
        setState(() {
          final idx = _capturedMedia.indexWhere((m) => m['path'] == path);
          if (idx >= 0) _capturedMedia[idx]['uploaded'] = true;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Upload failed: $e')));
        // In production with enableOfflineUploadQueue=true, enqueue for retry
      }
    }
  }

  Future<void> _captureRegular() async {
    await _capturePhoto();
  }

  @override
  void dispose() {
    _compassService.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final allCornersDone = _cornerLabels.every((c) => _completedCorners.contains(c));

    return Scaffold(
      appBar: AppBar(title: const Text('Visit In Progress')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // GPS Status
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(children: [
                  Icon(_currentLat != null ? Icons.location_on : Icons.location_off, color: _currentLat != null ? Colors.green : Colors.red),
                  const SizedBox(width: 8),
                  Expanded(child: Text(_currentLat != null ? 'GPS: ${_currentLat!.toStringAsFixed(4)}, ${_currentLon!.toStringAsFixed(4)}' : 'Waiting for GPS...')),
                ]),
              ),
            ),
            const SizedBox(height: 8),
            // Compass
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(children: [
                  const Icon(Icons.explore),
                  const SizedBox(width: 8),
                  Text('Heading: $_headingDir (${_heading?.toStringAsFixed(1) ?? 'N/A'}°)'),
                ]),
              ),
            ),
            const SizedBox(height: 16),
            // Camera Controls
            Text('Capture Media', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: _captureRegular,
                  icon: const Icon(Icons.camera_alt),
                  label: const Text('Photo'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: _capture360,
                  icon: const Icon(Icons.threesixty),
                  label: const Text('360° Photo'),
                ),
              ),
            ]),
            const SizedBox(height: 24),
            // Corner-wise Photo Checklist
            Text('Corner-wise Photos', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            ..._cornerLabels.map((corner) => CheckboxListTile(
              title: Text('$corner Corner'),
              value: _completedCorners.contains(corner),
              onChanged: (_) async {
                if (!_completedCorners.contains(corner)) {
                  await _capturePhoto(side: corner);
                }
              },
              subtitle: _completedCorners.contains(corner) ? const Text('Captured', style: TextStyle(color: Colors.green)) : null,
            )),
            const SizedBox(height: 16),
            // Captured Media Count
            Text('${_capturedMedia.length} media captured (${_capturedMedia.where((m) => m['uploaded'] == true).length} uploaded)', style: TextStyle(color: Colors.grey[600])),
            const SizedBox(height: 24),
            // Submit Report
            ElevatedButton.icon(
              onPressed: () {
                Navigator.of(context).push(MaterialPageRoute(builder: (_) => SubmitReportScreen(
                  visitId: widget.visitId,
                  assignmentId: widget.assignmentId,
                )));
              },
              icon: const Icon(Icons.check_circle),
              label: const Text('Submit Verification Report'),
              style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white, minimumSize: const Size(double.infinity, 48)),
            ),
            if (!allCornersDone)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text('Complete all corner photos before submitting', style: TextStyle(color: Colors.orange[700], fontSize: 12), textAlign: TextAlign.center),
              ),
          ],
        ),
      ),
    );
  }
}
