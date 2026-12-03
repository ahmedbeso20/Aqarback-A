import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../main.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';
import 'auth_screens.dart';

/// Screen 9: Resale Pricing & Buyer Offers
class ResaleScreen extends StatefulWidget {
  final PropertyModel property;
  const ResaleScreen({super.key, required this.property});

  @override
  State<ResaleScreen> createState() => _ResaleScreenState();
}

class _ResaleScreenState extends State<ResaleScreen> {
  double _price = 2400000;
  String _channel = 'developer';
  List<ResaleOfferModel> _offers = [];
  bool _publishing = false;

  @override
  void initState() {
    super.initState();
    _loadOffers();
  }

  Future<void> _loadOffers() async {
    try {
      final list = await context.read<AqarAppState>().api.fetchOffers(widget.property.id);
      if (mounted) setState(() => _offers = list);
    } catch (_) {}
  }

  Future<void> _publish() async {
    setState(() => _publishing = true);
    try {
      final state = context.read<AqarAppState>();
      final req = await state.api.publishResale(
        propertyId: widget.property.id,
        askingPrice: _price,
        channel: _channel,
      );
      await state.syncWorkspace();
      if (!mounted) return;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => TrackRequestScreen(request: req)),
      );
    } finally {
      if (mounted) setState(() => _publishing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('إعادة بيع'), backgroundColor: Colors.transparent),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const Text('حدّد سعر وحدتك', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AqarColors.tealDeep,
              borderRadius: BorderRadius.circular(24),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('السعر المطلوب (ج.م)', style: TextStyle(color: Color(0xFFC4DFE4))),
                const SizedBox(height: 10),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                  child: Text(
                    '${_price.toStringAsFixed(0)} ج.م',
                    style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800),
                  ),
                ),
                Slider(
                  value: _price,
                  min: 2200000,
                  max: 2600000,
                  divisions: 40,
                  activeColor: AqarColors.coral,
                  onChanged: (v) => setState(() => _price = v),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          SegmentedButton<String>(
            segments: const [
              ButtonSegment(value: 'developer', label: Text('عبر المطور')),
              ButtonSegment(value: 'open_market', label: Text('السوق المفتوح')),
            ],
            selected: {_channel},
            onSelectionChanged: (s) => setState(() => _channel = s.first),
          ),
          const SizedBox(height: 22),
          const Text('العروض المستلمة', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
          const SizedBox(height: 10),
          ..._offers.map(
            (o) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
              child: ListTile(
                leading: CircleAvatar(
                  backgroundColor: AqarColors.peachSoft,
                  child: Text(o.buyerInitial, style: const TextStyle(color: Color(0xFFB84517))),
                ),
                title: Text('${o.offerAmount.toStringAsFixed(0)} ج.م', style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('${o.buyerName} · مشتري موثّق'),
                trailing: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(76, 40),
                    backgroundColor: AqarColors.tealDeep,
                    foregroundColor: Colors.white,
                  ),
                  onPressed: o.status == 'pending'
                      ? () async {
                          await context.read<AqarAppState>().api.acceptOffer(o.id);
                          await _loadOffers();
                        }
                      : null,
                  child: Text(o.status == 'accepted' ? 'مقبول' : 'قبول'),
                ),
              ),
            ),
          ),
          const SizedBox(height: 24),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AqarColors.coral, foregroundColor: AqarColors.ink),
            onPressed: _publishing ? null : _publish,
            child: Text(_publishing ? 'جاري النشر...' : 'نشر الإعلان'),
          ),
        ],
      ),
    );
  }
}

/// Screen 10: My Requests List
class RequestsListScreen extends StatefulWidget {
  const RequestsListScreen({super.key});

  @override
  State<RequestsListScreen> createState() => _RequestsListScreenState();
}

class _RequestsListScreenState extends State<RequestsListScreen> {
  String _filter = 'all';

  @override
  Widget build(BuildContext context) {
    final requests = context.watch<AqarAppState>().requests.where((r) {
      if (_filter == 'active') return r.status != 'completed';
      if (_filter == 'completed') return r.status == 'completed';
      return true;
    }).toList();

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('طلباتي', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
        const SizedBox(height: 14),
        SegmentedButton<String>(
          segments: const [
            ButtonSegment(value: 'all', label: Text('الكل')),
            ButtonSegment(value: 'active', label: Text('نشطة')),
            ButtonSegment(value: 'completed', label: Text('مكتملة')),
          ],
          selected: {_filter},
          onSelectionChanged: (s) => setState(() => _filter = s.first),
        ),
        const SizedBox(height: 16),
        ...requests.map(
          (req) => Card(
            margin: const EdgeInsets.only(bottom: 12),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
            child: InkWell(
              borderRadius: BorderRadius.circular(22),
              onTap: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => TrackRequestScreen(request: req)),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(req.code, style: const TextStyle(color: AqarColors.inkMuted, fontSize: 12)),
                    const SizedBox(height: 6),
                    Text(req.propertyTitle, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                    Text('الخطوة ${req.currentStep} من ${req.totalSteps}',
                        style: const TextStyle(color: AqarColors.inkMuted, fontSize: 13)),
                    const SizedBox(height: 10),
                    LinearProgressIndicator(
                      value: req.currentStep / req.totalSteps,
                      color: AqarColors.coral,
                      backgroundColor: const Color(0xFFE5EEEC),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// Screen 11: Track Request 5-Step Timeline
class TrackRequestScreen extends StatelessWidget {
  final RequestModel request;
  const TrackRequestScreen({super.key, required this.request});

  @override
  Widget build(BuildContext context) {
    final stages = const [
      'تم تقديم الطلب',
      'مراجعة المستندات',
      'موافقة المطور',
      'تسوية المبلغ',
      'تسليم العقار',
    ];

    return Scaffold(
      appBar: AppBar(title: Text('تتبع الطلب ${request.code}'), backgroundColor: Colors.transparent),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: List.generate(stages.length, (i) {
                  final stepNum = i + 1;
                  final done = request.currentStep > stepNum || request.currentStep == 5;
                  final active = request.currentStep == stepNum && !done;
                  return ListTile(
                    leading: CircleAvatar(
                      backgroundColor: done
                          ? AqarColors.tealDeep
                          : active
                              ? AqarColors.coral
                              : const Color(0xFFDCE4E3),
                      child: done
                          ? const Icon(Icons.check, color: Colors.white, size: 18)
                          : Text('$stepNum', style: const TextStyle(color: Colors.white)),
                    ),
                    title: Text(stages[i], style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(done ? 'مكتمل' : active ? 'قيد المراجعة الآن' : 'قريباً'),
                  );
                }),
              ),
            ),
          ),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: AqarColors.tealDeep,
              borderRadius: BorderRadius.circular(24),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('المبلغ المستحق بعد الموافقة', style: TextStyle(color: Color(0xFFB7D6DC))),
                const SizedBox(height: 6),
                Text(
                  '${(request.askingPrice ?? request.paidAmount).toStringAsFixed(0)} ج.م',
                  style: const TextStyle(color: Colors.white, fontSize: 30, fontWeight: FontWeight.w800),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Screen 12: Account & Settings Screen
class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AqarAppState>();
    final user = state.user;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('حسابي', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
        const SizedBox(height: 16),
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          child: ListTile(
            contentPadding: const EdgeInsets.all(16),
            leading: CircleAvatar(
              radius: 26,
              backgroundColor: AqarColors.peachSoft,
              child: Text(
                (user?.fullName.isNotEmpty ?? false) ? user!.fullName[0] : 'أ',
                style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: Color(0xFFB84517)),
              ),
            ),
            title: Text(user?.fullName ?? 'أحمد', style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text(user?.email ?? 'ahmed@example.com'),
          ),
        ),
        const SizedBox(height: 16),
        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(
            minimumSize: const Size.fromHeight(52),
            shape: const StadiumBorder(),
            foregroundColor: const Color(0xFFC24A19),
            side: const BorderSide(color: Color(0xFFF5C5B0)),
          ),
          onPressed: () async {
            await state.logout();
            if (!context.mounted) return;
            Navigator.pushAndRemoveUntil(
              context,
              MaterialPageRoute(builder: (_) => const WelcomeScreen()),
              (_) => false,
            );
          },
          icon: const Icon(Icons.logout_rounded),
          label: const Text('تسجيل الخروج'),
        ),
      ],
    );
  }
}
