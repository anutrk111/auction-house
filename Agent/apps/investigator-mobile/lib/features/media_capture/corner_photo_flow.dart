import 'package:flutter/material.dart';

class CornerPhotoFlow extends StatelessWidget {
  const CornerPhotoFlow({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Corner-wise Photos')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('Capture photos from each corner of the property'),
            const SizedBox(height: 16),
            _cornerItem('North', Icons.north),
            _cornerItem('East', Icons.east),
            _cornerItem('South', Icons.south),
            _cornerItem('West', Icons.west),
            _cornerItem('Road-facing', Icons.road),
            _cornerItem('Entrance', Icons.door_front_door),
            _cornerItem('Boundary', Icons.border_style),
          ],
        ),
      ),
    );
  }

  Widget _cornerItem(String label, IconData icon) {
    return Card(
      child: ListTile(
        leading: Icon(icon),
        title: Text('$label Corner'),
        trailing: const Icon(Icons.camera_alt),
        onTap: () {/* capture */},
      ),
    );
  }
}
