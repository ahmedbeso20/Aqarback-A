import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../main.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';
import 'resale_and_requests_screens.dart';
import 'return_wizard_screens.dart';

/// Screen 4: Home Dashboard with Live GPS Pinning
class HomeDashboardScreen extends StatelessWidget {
  const HomeDashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AqarAppState>();
    final activeCount = state.requests.where((r) => r.status != 'completed').length;
    final forSaleCount = state.properties.where((p) => p.status == 'for_sale').length;

    return RefreshIndicator(
      onRefresh: state.syncWorkspace,
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text('مرحباً، ${state.user?.fullName.split(' ').first ?? 'أحمد'}',
              style: const TextStyle(color: AqarColors.inkMuted, fontSize: 14)),
          const Text('عقاراتك وطلباتك', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
          const SizedBox(height: 18),
          Container(
            padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
            decoration: BoxDecoration(
              color: AqarColors.tealDeep,
              borderRadius: BorderRadius.circular(24),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    children: [
                      const Text('طلبات نشطة', style: TextStyle(color: Color(0xFFB7D6DC))),
                      const SizedBox(height: 6),
                      Text('$activeCount',
                          style: const TextStyle(color: Colors.white, fontSize: 36, fontWeight: FontWeight.w800)),
                    ],
                  ),
                ),
                Container(width: 1, height: 50, color: Colors.white24),
                Expanded(
                  child: Column(
                    children: [
                      const Text('معروضة للبيع', style: TextStyle(color: Color(0xFFB7D6DC))),
                      const SizedBox(height: 6),
                      Text('$forSaleCount',
                          style: const TextStyle(color: Colors.white, fontSize: 36, fontWeight: FontWeight.w800)),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: _QuickActionCard(
                  icon: Icons.replay_rounded,
                  iconBg: AqarColors.mintSoft,
                  iconColor: AqarColors.tealDeep,
                  title: 'إرجاع للمطور',
                  subtitle: 'استرد مبلغك',
                  onTap: () {
                    if (state.properties.isEmpty) return;
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ActionSelectScreen(
                          property: state.properties.first,
                          initialAction: 'return',
                        ),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _QuickActionCard(
                  icon: Icons.sell_outlined,
                  iconBg: AqarColors.peachSoft,
                  iconColor: const Color(0xFFC24A19),
                  title: 'إعادة بيع',
                  subtitle: 'اعرض وحدتك',
                  onTap: () {
                    if (state.properties.isEmpty) return;
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ActionSelectScreen(
                          property: state.properties.first,
                          initialAction: 'resale',
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          const Text('عقاراتي', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          ...state.properties.map((prop) => _PropertyCard(property: prop)),
        ],
      ),
    );
  }
}

class _QuickActionCard extends StatelessWidget {
  final IconData icon;
  final Color iconBg;
  final Color iconColor;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _QuickActionCard({
    required this.icon,
    required this.iconBg,
    required this.iconColor,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(22),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: AqarColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(14)),
              child: Icon(icon, color: iconColor),
            ),
            const SizedBox(height: 14),
            Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            Text(subtitle, style: const TextStyle(fontSize: 12, color: AqarColors.inkMuted)),
          ],
        ),
      ),
    );
  }
}

class _PropertyCard extends StatelessWidget {
  final PropertyModel property;
  const _PropertyCard({required this.property});

  @override
  Widget build(BuildContext context) {
    final state = context.read<AqarAppState>();
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: AqarColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: property.status == 'for_sale' ? AqarColors.peachSoft : AqarColors.mintSoft,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(Icons.apartment_rounded,
                    color: property.status == 'for_sale'
                        ? const Color(0xFFC24A19)
                        : AqarColors.tealDeep),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(property.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                    Text('${property.projectName} · ${property.unitCode}',
                        style: const TextStyle(fontSize: 13, color: AqarColors.inkMuted)),
                  ],
                ),
              ),
              IconButton(
                tooltip: 'تحديث GPS للعقار',
                icon: const Icon(Icons.my_location_rounded, color: AqarColors.tealDeep),
                onPressed: () async {
                  try {
                    final loc = await state.gps.getCurrentLocation();
                    await state.api.updatePropertyGps(
                      property.id,
                      loc.latitude,
                      loc.longitude,
                      loc.address,
                    );
                    await state.syncWorkspace();
                  } catch (e) {
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(e.toString())),
                      );
                    }
                  }
                },
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              const Icon(Icons.location_on_outlined, size: 15, color: AqarColors.tealDeep),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  '${property.gpsAddress} (${property.latitude.toStringAsFixed(4)}, ${property.longitude.toStringAsFixed(4)})',
                  style: const TextStyle(fontSize: 12, color: AqarColors.inkMuted),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Screen 5: Choose Action (Return vs Resale)
class ActionSelectScreen extends StatefulWidget {
  final PropertyModel property;
  final String initialAction;
  const ActionSelectScreen({
    super.key,
    required this.property,
    this.initialAction = 'return',
  });

  @override
  State<ActionSelectScreen> createState() => _ActionSelectScreenState();
}

class _ActionSelectScreenState extends State<ActionSelectScreen> {
  late String _action = widget.initialAction;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('الخطوة ١ من ٣'), backgroundColor: Colors.transparent),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('ماذا تريد أن تفعل بعقارك؟',
                style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
            const SizedBox(height: 16),
            _choiceTile('return', 'إرجاع للمطور', 'استرداد المبلغ المدفوع وفق شروط العقد، مع متابعة كل مرحلة.'),
            const SizedBox(height: 12),
            _choiceTile('resale', 'إعادة بيع (Resale)', 'اعرض وحدتك للبيع عبر المطور أو السوق المفتوح واستلم العروض.'),
            const Spacer(),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AqarColors.tealDeep,
                foregroundColor: Colors.white,
              ),
              onPressed: () {
                if (_action == 'return') {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => ReturnWizardScreen(property: widget.property)),
                  );
                } else {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => ResaleScreen(property: widget.property)),
                  );
                }
              },
              child: const Text('متابعة'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _choiceTile(String value, String title, String subtitle) {
    final selected = _action == value;
    return InkWell(
      borderRadius: BorderRadius.circular(22),
      onTap: () => setState(() => _action = value),
      child: Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(
            color: selected ? AqarColors.tealDeep : AqarColors.border,
            width: selected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  Text(subtitle, style: const TextStyle(fontSize: 13, color: AqarColors.inkMuted)),
                ],
              ),
            ),
            Icon(
              selected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: AqarColors.tealDeep,
            ),
          ],
        ),
      ),
    );
  }
}
