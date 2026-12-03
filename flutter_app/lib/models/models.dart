class UserModel {
  final int id;
  final String fullName;
  final String phone;
  final String email;
  final bool verified;
  final bool notificationsEnabled;
  final String language;

  UserModel({
    required this.id,
    required this.fullName,
    required this.phone,
    required this.email,
    required this.verified,
    required this.notificationsEnabled,
    required this.language,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
        id: json['id'] as int,
        fullName: json['fullName'] as String? ?? '',
        phone: json['phone'] as String? ?? '',
        email: json['email'] as String? ?? '',
        verified: json['verified'] == true || json['verified'] == 1,
        notificationsEnabled:
            json['notificationsEnabled'] == true || json['notificationsEnabled'] == 1,
        language: json['language'] as String? ?? 'ar',
      );
}

class PropertyModel {
  final int id;
  final String title;
  final String projectName;
  final String developerName;
  final String unitCode;
  final int areaSqm;
  final double paidAmount;
  final String contractDate;
  final String status;
  final double latitude;
  final double longitude;
  final String gpsAddress;

  PropertyModel({
    required this.id,
    required this.title,
    required this.projectName,
    required this.developerName,
    required this.unitCode,
    required this.areaSqm,
    required this.paidAmount,
    required this.contractDate,
    required this.status,
    required this.latitude,
    required this.longitude,
    required this.gpsAddress,
  });

  factory PropertyModel.fromJson(Map<String, dynamic> json) => PropertyModel(
        id: (json['id'] as num).toInt(),
        title: json['title'] as String? ?? '',
        projectName: json['projectName'] as String? ?? json['project_name'] as String? ?? '',
        developerName:
            json['developerName'] as String? ?? json['developer_name'] as String? ?? '',
        unitCode: json['unitCode'] as String? ?? json['unit_code'] as String? ?? '',
        areaSqm: (json['areaSqm'] ?? json['area_sqm'] ?? 160 as num).toInt(),
        paidAmount: ((json['paidAmount'] ?? json['paid_amount'] ?? 0) as num).toDouble(),
        contractDate:
            json['contractDate'] as String? ?? json['contract_date'] as String? ?? '',
        status: json['status'] as String? ?? 'owned',
        latitude: ((json['latitude'] ?? 30.0444) as num).toDouble(),
        longitude: ((json['longitude'] ?? 31.2357) as num).toDouble(),
        gpsAddress: json['gpsAddress'] as String? ?? json['gps_address'] as String? ?? '',
      );

  Map<String, dynamic> toDbMap() => {
        'id': id,
        'title': title,
        'project_name': projectName,
        'developer_name': developerName,
        'unit_code': unitCode,
        'area_sqm': areaSqm,
        'paid_amount': paidAmount,
        'contract_date': contractDate,
        'status': status,
        'latitude': latitude,
        'longitude': longitude,
        'gps_address': gpsAddress,
      };
}

class RequestModel {
  final int id;
  final String code;
  final int propertyId;
  final String propertyTitle;
  final String developerName;
  final String requestType;
  final String status;
  final int currentStep;
  final int totalSteps;
  final double paidAmount;
  final double? askingPrice;
  final String? returnReason;
  final String? gpsAddress;
  final String createdAt;

  RequestModel({
    required this.id,
    required this.code,
    required this.propertyId,
    required this.propertyTitle,
    required this.developerName,
    required this.requestType,
    required this.status,
    required this.currentStep,
    required this.totalSteps,
    required this.paidAmount,
    this.askingPrice,
    this.returnReason,
    this.gpsAddress,
    required this.createdAt,
  });

  factory RequestModel.fromJson(Map<String, dynamic> json) => RequestModel(
        id: (json['id'] as num).toInt(),
        code: json['code'] as String? ?? '#AB-1000',
        propertyId: ((json['propertyId'] ?? json['property_id'] ?? 0) as num).toInt(),
        propertyTitle:
            json['propertyTitle'] as String? ?? json['property_title'] as String? ?? '',
        developerName:
            json['developerName'] as String? ?? json['developer_name'] as String? ?? '',
        requestType:
            json['requestType'] as String? ?? json['request_type'] as String? ?? 'return',
        status: json['status'] as String? ?? 'in_review',
        currentStep: ((json['currentStep'] ?? json['current_step'] ?? 1) as num).toInt(),
        totalSteps: ((json['totalSteps'] ?? json['total_steps'] ?? 5) as num).toInt(),
        paidAmount: ((json['paidAmount'] ?? json['paid_amount'] ?? 0) as num).toDouble(),
        askingPrice: json['askingPrice'] != null
            ? (json['askingPrice'] as num).toDouble()
            : (json['asking_price'] as num?)?.toDouble(),
        returnReason: json['returnReason'] as String? ?? json['return_reason'] as String?,
        gpsAddress: json['gpsAddress'] as String? ?? json['gps_address'] as String?,
        createdAt: json['createdAt'] as String? ?? json['created_at'] as String? ?? '',
      );

  Map<String, dynamic> toDbMap() => {
        'id': id,
        'code': code,
        'property_id': propertyId,
        'property_title': propertyTitle,
        'developer_name': developerName,
        'request_type': requestType,
        'status': status,
        'current_step': currentStep,
        'total_steps': totalSteps,
        'paid_amount': paidAmount,
        'asking_price': askingPrice,
        'return_reason': returnReason,
        'gps_address': gpsAddress,
        'created_at': createdAt,
      };
}

class ResaleOfferModel {
  final int id;
  final int propertyId;
  final String buyerInitial;
  final String buyerName;
  final bool verifiedBuyer;
  final double offerAmount;
  final String status;

  ResaleOfferModel({
    required this.id,
    required this.propertyId,
    required this.buyerInitial,
    required this.buyerName,
    required this.verifiedBuyer,
    required this.offerAmount,
    required this.status,
  });

  factory ResaleOfferModel.fromJson(Map<String, dynamic> json) => ResaleOfferModel(
        id: (json['id'] as num).toInt(),
        propertyId: ((json['propertyId'] ?? json['property_id'] ?? 0) as num).toInt(),
        buyerInitial: json['buyerInitial'] as String? ?? 'م',
        buyerName: json['buyerName'] as String? ?? 'مشتري موثّق',
        verifiedBuyer: json['verifiedBuyer'] == true || json['verifiedBuyer'] == 1,
        offerAmount: ((json['offerAmount'] ?? json['offer_amount'] ?? 0) as num).toDouble(),
        status: json['status'] as String? ?? 'pending',
      );
}
