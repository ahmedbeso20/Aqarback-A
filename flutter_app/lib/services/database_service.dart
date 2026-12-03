import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';
import '../models/models.dart';

/// Local SQLite database service using sqflite for offline caching & persistence.
class DatabaseService {
  static final DatabaseService instance = DatabaseService._internal();
  DatabaseService._internal();

  Database? _db;

  Future<Database> get database async {
    if (_db != null) return _db!;
    final dbPath = join(await getDatabasesPath(), 'aqar_back_local.db');
    _db = await openDatabase(
      dbPath,
      version: 1,
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE properties (
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            project_name TEXT NOT NULL,
            developer_name TEXT NOT NULL,
            unit_code TEXT NOT NULL,
            area_sqm INTEGER NOT NULL,
            paid_amount REAL NOT NULL,
            contract_date TEXT NOT NULL,
            status TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            gps_address TEXT NOT NULL
          )
        ''');

        await db.execute('''
          CREATE TABLE requests (
            id INTEGER PRIMARY KEY,
            code TEXT NOT NULL,
            property_id INTEGER NOT NULL,
            property_title TEXT NOT NULL,
            developer_name TEXT NOT NULL,
            request_type TEXT NOT NULL,
            status TEXT NOT NULL,
            current_step INTEGER NOT NULL,
            total_steps INTEGER NOT NULL,
            paid_amount REAL NOT NULL,
            asking_price REAL,
            return_reason TEXT,
            gps_address TEXT,
            created_at TEXT NOT NULL
          )
        ''');
      },
    );
    return _db!;
  }

  Future<void> cacheProperties(List<PropertyModel> items) async {
    final db = await database;
    final batch = db.batch();
    for (final item in items) {
      batch.insert(
        'properties',
        item.toDbMap(),
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    }
    await batch.commit(noResult: true);
  }

  Future<List<PropertyModel>> getCachedProperties() async {
    final db = await database;
    final rows = await db.query('properties', orderBy: 'id DESC');
    return rows.map(PropertyModel.fromJson).toList();
  }

  Future<void> cacheRequests(List<RequestModel> items) async {
    final db = await database;
    final batch = db.batch();
    for (final item in items) {
      batch.insert(
        'requests',
        item.toDbMap(),
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    }
    await batch.commit(noResult: true);
  }

  Future<List<RequestModel>> getCachedRequests() async {
    final db = await database;
    final rows = await db.query('requests', orderBy: 'id DESC');
    return rows.map(RequestModel.fromJson).toList();
  }
}
