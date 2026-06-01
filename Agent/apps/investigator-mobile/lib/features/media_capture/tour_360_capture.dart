import 'package:flutter/material.dart';

class Tour360Capture extends StatelessWidget {
  const Tour360Capture({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('360° Capture')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Icon(Icons.threesixty, size: 80, color: Colors.blue),
            const SizedBox(height: 16),
            const Text(
              'Capture a panoramic 360° view of the property.',
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            const Text(
              'In production, this would use the device camera to capture a full 360° panorama. '
              'Current implementation uploads a wide-angle photo as a placeholder for the 360° tour.',
              style: TextStyle(color: Colors.grey, fontSize: 12),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              onPressed: () {/* capture panorama */},
              icon: const Icon(Icons.camera),
              label: const Text('Capture 360° Photo'),
            ),
            const SizedBox(height: 16),
            TextButton(
              onPressed: () {/* open gallery */},
              child: const Text('Upload existing panoramic photo'),
            ),
          ],
        ),
      ),
    );
  }
}
