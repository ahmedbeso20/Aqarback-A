import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import '../models/models.dart';

class ApiService {
  // Pass via --dart-define=API_BASE_URL=https://your-server.example.com
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:3000',
  );

  final FlutterSecureStorage _secureStorage = const FlutterSecureStorage();
  String? _token;

  Future<Map<String, String>> _headers() async {
    _token ??= await _secureStorage.read(key: 'aqar_auth_token');
    return {
      'Content-Type': 'application/json',
      if (_token != null) 'Authorization': 'Bearer $_token',
    };
  }

  Future<void> _saveToken(String token) async {
    _token = token;
    await _secureStorage.write(key: 'aqar_auth_token', value: token);
  }

  Future<void> clearToken() async {
    _token = null;
    await _secureStorage.delete(key: 'aqar_auth_token');
  }

  Future<UserModel> register({
    required String fullName,
    required String phone,
    required String email,
    required String password,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/register'),
      headers: await _headers(),
      body: jsonEncode({
        'fullName': fullName,
        'phone': phone,
        'email': email,
        'password': password,
      }),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'فشل إنشاء الحساب');
    await _saveToken(body['token'] as String);
    return UserModel.fromJson(body['user'] as Map<String, dynamic>);
  }

  Future<UserModel> login(String identifier, String password) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/login'),
      headers: await _headers(),
      body: jsonEncode({'identifier': identifier, 'password': password}),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'فشل تسجيل الدخول');
    await _saveToken(body['token'] as String);
    return UserModel.fromJson(body['user'] as Map<String, dynamic>);
  }

  Future<String> requestOtp(String identifier) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/otp/request'),
      headers: await _headers(),
      body: jsonEncode({'identifier': identifier}),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'فشل إرسال رمز التحقق');
    return body['previewOtp'] as String? ?? '';
  }

  Future<UserModel> verifyOtp(String identifier, String code) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/otp/verify'),
      headers: await _headers(),
      body: jsonEncode({'identifier': identifier, 'code': code}),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'رمز غير صحيح');
    await _saveToken(body['token'] as String);
    return UserModel.fromJson(body['user'] as Map<String, dynamic>);
  }

  Future<List<PropertyModel>> fetchProperties() async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/properties'),
      headers: await _headers(),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'تعذر جلب العقارات');
    return (body['properties'] as List<dynamic>)
        .map((e) => PropertyModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<PropertyModel> updatePropertyGps(
    int propertyId,
    double latitude,
    double longitude,
    String address,
  ) async {
    final res = await http.patch(
      Uri.parse('$baseUrl/api/properties/$propertyId/gps'),
      headers: await _headers(),
      body: jsonEncode({
        'latitude': latitude,
        'longitude': longitude,
        'gpsAddress': address,
      }),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'تعذر تحديث الموقع');
    return PropertyModel.fromJson(body['property'] as Map<String, dynamic>);
  }

  Future<List<RequestModel>> fetchRequests() async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/requests'),
      headers: await _headers(),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'تعذر جلب الطلبات');
    return (body['requests'] as List<dynamic>)
        .map((e) => RequestModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<RequestModel> submitReturnRequest({
    required int propertyId,
    required String developerName,
    required double paidAmount,
    required String contractDate,
    required String returnReason,
    required String notes,
    required double latitude,
    required double longitude,
    required List<Map<String, dynamic>> documents,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/requests'),
      headers: await _headers(),
      body: jsonEncode({
        'propertyId': propertyId,
        'developerName': developerName,
        'paidAmount': paidAmount,
        'contractDate': contractDate,
        'returnReason': returnReason,
        'notes': notes,
        'latitude': latitude,
        'longitude': longitude,
        'documents': documents,
      }),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'تعذر تقديم الطلب');
    return RequestModel.fromJson(body['request'] as Map<String, dynamic>);
  }

  Future<List<ResaleOfferModel>> fetchOffers(int propertyId) async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/offers?propertyId=$propertyId'),
      headers: await _headers(),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'تعذر جلب العروض');
    return (body['offers'] as List<dynamic>)
        .map((e) => ResaleOfferModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<RequestModel> publishResale({
    required int propertyId,
    required double askingPrice,
    required String channel,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/resale'),
      headers: await _headers(),
      body: jsonEncode({
        'propertyId': propertyId,
        'askingPrice': askingPrice,
        'channel': channel,
      }),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) throw Exception(body['error'] ?? 'تعذر نشر الإعلان');
    return RequestModel.fromJson(body['request'] as Map<String, dynamic>);
  }

  Future<void> acceptOffer(int offerId) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/offers/$offerId/accept'),
      headers: await _headers(),
    );
    if (res.statusCode >= 400) {
      final body = jsonDecode(res.body) as Map<String, dynamic>;
      throw Exception(body['error'] ?? 'تعذر قبول العرض');
    }
  }
}
