import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:provider/provider.dart';
import 'models/models.dart';
import 'screens/auth_screens.dart';
import 'screens/home_and_action_screens.dart';
import 'screens/resale_and_requests_screens.dart';
import 'services/api_service.dart';
import 'services/database_service.dart';
import 'services/gps_service.dart';
import 'theme/app_theme.dart';

class AqarAppState extends ChangeNotifier {
  final ApiService api = ApiService();
  final DatabaseService db = DatabaseService.instance;
  final GpsService gps = GpsService();

  UserModel? user;
  List<PropertyModel> properties = [];
  List<RequestModel> requests = [];
  bool loading = false;

  Future<void> syncWorkspace() async {
    loading = true;
    notifyListeners();
    try {
      properties = await api.fetchProperties();
      requests = await api.fetchRequests();
      await db.cacheProperties(properties);
      await db.cacheRequests(requests);
    } catch (_) {
      // Offline fallback from local SQLite database
      properties = await db.getCachedProperties();
      requests = await db.getCachedRequests();
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  void setUser(UserModel u) {
    user = u;
    notifyListeners();
  }

  Future<void> logout() async {
    await api.clearToken();
    user = null;
    properties = [];
    requests = [];
    notifyListeners();
  }
}

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(
    ChangeNotifierProvider(
      create: (_) => AqarAppState(),
      child: const AqarBackApp(),
    ),
  );
}

class AqarBackApp extends StatelessWidget {
  const AqarBackApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Aqar-Back',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar'), Locale('en')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: AqarTheme.light(),
      home: const WelcomeScreen(),
    );
  }
}

class MainShellScreen extends StatefulWidget {
  const MainShellScreen({super.key});

  @override
  State<MainShellScreen> createState() => _MainShellScreenState();
}

class _MainShellScreenState extends State<MainShellScreen> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    final pages = [
      const HomeDashboardScreen(),
      const RequestsListScreen(),
      const AccountScreen(),
    ];

    return Scaffold(
      body: SafeArea(child: pages[_index]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        backgroundColor: Colors.white,
        indicatorColor: AqarColors.mintSoft,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home, color: AqarColors.tealDeep),
            label: 'الرئيسية',
          ),
          NavigationDestination(
            icon: Icon(Icons.list_alt_outlined),
            selectedIcon: Icon(Icons.list_alt, color: AqarColors.tealDeep),
            label: 'طلباتي',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: AqarColors.tealDeep),
            label: 'حسابي',
          ),
        ],
      ),
    );
  }
}
