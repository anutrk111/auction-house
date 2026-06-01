import 'package:image_picker/image_picker.dart';

class CameraService {
  final ImagePicker _picker = ImagePicker();

  Future<XFile?> capturePhoto() async {
    return await _picker.pickImage(source: ImageSource.camera, imageQuality: 85);
  }

  Future<XFile?> capturePanorama() async {
    return await _picker.pickImage(source: ImageSource.camera, imageQuality: 70, maxWidth: 4096);
  }

  Future<XFile?> pickFromGallery() async {
    return await _picker.pickImage(source: ImageSource.gallery);
  }

  Future<List<XFile>> captureMultiplePhotos() async {
    final files = await _picker.pickMultiImage(imageQuality: 85);
    return files;
  }
}
