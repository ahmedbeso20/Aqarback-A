import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../main.dart';
import '../theme/app_theme.dart';

/// Screen 1: Welcome Screen
class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AqarColors.tealDeep,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 16),
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: AqarColors.coral,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: const Icon(Icons.home_rounded, color: AqarColors.ink, size: 34),
              ),
              const SizedBox(height: 28),
              const Text(
                'Aqar-Back',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 40,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 10),
              const Text(
                'أرجع عقارك للمطور أو أعد بيعه، بخطوات واضحة وبدون تعقيد.',
                style: TextStyle(color: Color(0xFFCDE3E7), fontSize: 17, height: 1.5),
              ),
              const SizedBox(height: 20),
              Wrap(
                spacing: 10,
                children: [
                  Chip(
                    backgroundColor: AqarColors.mintSoft,
                    label: const Text('إرجاع للمطور', style: TextStyle(color: AqarColors.tealDeep)),
                  ),
                  Chip(
                    backgroundColor: AqarColors.peachSoft,
                    label: const Text('Resale', style: TextStyle(color: Color(0xFF9A3A15))),
                  ),
                ],
              ),
              const Spacer(),
              // Iconic 5-bar skyline illustration
              SizedBox(
                height: 170,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    _bar(0.45, const Color(0xFF145B68)),
                    _bar(0.95, AqarColors.coral),
                    _bar(0.62, const Color(0xFF1E7282)),
                    _bar(0.28, const Color(0xFF0A3740)),
                    _bar(0.54, const Color(0xFF145B68)),
                  ],
                ),
              ),
              const Divider(color: Color(0xFF6B97A0), thickness: 2, height: 2),
              const SizedBox(height: 28),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AqarColors.coral,
                  foregroundColor: AqarColors.ink,
                ),
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const RegisterScreen()),
                ),
                child: const Text('ابدأ الآن'),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size.fromHeight(54),
                  shape: const StadiumBorder(),
                  side: const BorderSide(color: Color(0xFF7FA6AE), width: 1.8),
                  foregroundColor: Colors.white,
                ),
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                ),
                child: const Text('تسجيل الدخول', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _bar(double factor, Color color) => Expanded(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 5),
          child: FractionallySizedBox(
            heightFactor: factor,
            child: Container(
              decoration: BoxDecoration(
                color: color,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(14)),
              ),
            ),
          ),
        ),
      );
}

/// Screen 2: Register Screen
class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  bool _accepted = true;
  bool _loading = false;
  String? _error;

  Future<void> _submit() async {
    if (_passCtrl.text != _confirmCtrl.text) {
      setState(() => _error = 'كلمتا المرور غير متطابقتين');
      return;
    }
    if (!_accepted) {
      setState(() => _error = 'يرجى الموافقة على الشروط والأحكام');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final state = context.read<AqarAppState>();
      final user = await state.api.register(
        fullName: _nameCtrl.text.trim(),
        phone: '+20 ${_phoneCtrl.text.trim()}',
        email: _emailCtrl.text.trim(),
        password: _passCtrl.text,
      );
      state.setUser(user);
      await state.syncWorkspace();
      if (!mounted) return;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const MainShellScreen()),
        (_) => false,
      );
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('إنشاء حساب'), backgroundColor: Colors.transparent),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('أنشئ حسابك', style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            const Text('سجّل بياناتك لتتابع عقاراتك وتقدّم طلبات الإرجاع أو إعادة البيع.',
                style: TextStyle(color: AqarColors.inkMuted)),
            const SizedBox(height: 20),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Text(_error!, style: const TextStyle(color: Colors.red)),
              ),
            TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'الاسم الكامل')),
            const SizedBox(height: 12),
            TextField(controller: _phoneCtrl, decoration: const InputDecoration(labelText: 'رقم الجوال (+20)')),
            const SizedBox(height: 12),
            TextField(controller: _emailCtrl, decoration: const InputDecoration(labelText: 'البريد الإلكتروني')),
            const SizedBox(height: 12),
            TextField(controller: _passCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'كلمة المرور')),
            const SizedBox(height: 12),
            TextField(controller: _confirmCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'تأكيد كلمة المرور')),
            CheckboxListTile(
              value: _accepted,
              onChanged: (v) => setState(() => _accepted = v ?? false),
              title: const Text('أوافق على الشروط والأحكام وسياسة الخصوصية'),
              controlAffinity: ListTileControlAffinity.leading,
              contentPadding: EdgeInsets.zero,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AqarColors.coral,
                foregroundColor: AqarColors.ink,
              ),
              onPressed: _loading ? null : _submit,
              child: Text(_loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'),
            ),
          ],
        ),
      ),
    );
  }
}

/// Screen 3: Login Screen (Password + OTP)
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _idCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _loading = false;
  String? _error;

  Future<void> _login() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final state = context.read<AqarAppState>();
      final user = await state.api.login(_idCtrl.text.trim(), _passCtrl.text);
      state.setUser(user);
      await state.syncWorkspace();
      if (!mounted) return;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const MainShellScreen()),
        (_) => false,
      );
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(backgroundColor: Colors.transparent),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: AqarColors.coral,
                borderRadius: BorderRadius.circular(16),
              ),
              child: const Icon(Icons.home_rounded, color: AqarColors.ink, size: 30),
            ),
            const SizedBox(height: 24),
            const Text('أهلاً بعودتك', style: TextStyle(fontSize: 32, fontWeight: FontWeight.w800)),
            const Text('سجّل دخولك لمتابعة عقاراتك وطلباتك.', style: TextStyle(color: AqarColors.inkMuted)),
            const SizedBox(height: 24),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Text(_error!, style: const TextStyle(color: Colors.red)),
              ),
            TextField(controller: _idCtrl, decoration: const InputDecoration(labelText: 'البريد الإلكتروني أو رقم الجوال')),
            const SizedBox(height: 14),
            TextField(controller: _passCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'كلمة المرور')),
            const SizedBox(height: 24),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AqarColors.tealDeep,
                foregroundColor: Colors.white,
              ),
              onPressed: _loading ? null : _login,
              child: Text(_loading ? 'جاري التحقق...' : 'تسجيل الدخول'),
            ),
          ],
        ),
      ),
    );
  }
}
