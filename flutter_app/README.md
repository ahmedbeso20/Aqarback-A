# Aqar-Back — Flutter & Dart Project

مشروع **Aqar-Back** الكامل بـ Flutter و Dart، يشمل الشاشات الـ 12 مع:
- **REST API** (`lib/services/api_service.dart` عبر `http` و `flutter_secure_storage`)
- **قاعدة بيانات SQLite محلية** (`lib/services/database_service.dart` عبر `sqflite`)
- **تحديد الموقع GPS** (`lib/services/gps_service.dart` عبر `geolocator` و `geocoding`)

## خطوات التشغيل
```bash
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

## صلاحيات GPS المطلوبة
- **Android** (`android/app/src/main/AndroidManifest.xml`):
  - `ACCESS_FINE_LOCATION`
  - `ACCESS_COARSE_LOCATION`
  - `INTERNET`
- **iOS** (`ios/Runner/Info.plist`):
  - `NSLocationWhenInUseUsageDescription`
