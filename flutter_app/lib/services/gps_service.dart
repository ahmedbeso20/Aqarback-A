import 'package:geocoding/geocoding.dart';
import 'package:geolocator/geolocator.dart';

class GpsLocationResult {
  final double latitude;
  final double longitude;
  final double accuracyMeters;
  final String address;

  const GpsLocationResult({
    required this.latitude,
    required this.longitude,
    required this.accuracyMeters,
    required this.address,
  });
}

class GpsService {
  Future<GpsLocationResult> getCurrentLocation() async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      throw Exception('يرجى تفعيل خدمة تحديد الموقع (GPS) على الجهاز.');
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) {
        throw Exception('تم رفض صلاحية الوصول للموقع الجغرافي.');
      }
    }

    if (permission == LocationPermission.deniedForever) {
      throw Exception('صلاحية الموقع محظورة من إعدادات النظام.');
    }

    final position = await Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(accuracy: LocationAccuracy.high),
    );

    String address =
        '${position.latitude.toStringAsFixed(5)}, ${position.longitude.toStringAsFixed(5)}';
    try {
      final placemarks = await placemarkFromCoordinates(
        position.latitude,
        position.longitude,
      );
      if (placemarks.isNotEmpty) {
        final p = placemarks.first;
        final parts = [p.subLocality, p.locality, p.administrativeArea]
            .where((s) => s != null && s.trim().isNotEmpty)
            .toList();
        if (parts.isNotEmpty) address = parts.join('، ');
      }
    } catch (_) {
      // Fallback to raw coordinates if offline geocoding fails
    }

    return GpsLocationResult(
      latitude: position.latitude,
      longitude: position.longitude,
      accuracyMeters: position.accuracy,
      address: address,
    );
  }

  double distanceKm(double lat1, double lng1, double lat2, double lng2) {
    final meters = Geolocator.distanceBetween(lat1, lng1, lat2, lng2);
    return double.parse((meters / 1000).toStringAsFixed(1));
  }
}
