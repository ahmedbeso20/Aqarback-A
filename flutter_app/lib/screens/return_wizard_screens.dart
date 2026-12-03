import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../main.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';
import 'resale_and_requests_screens.dart';

/// Screens 6, 7, 8: 3-Step Return Request Wizard with GPS + File Picker
class ReturnWizardScreen extends StatefulWidget {
  final PropertyModel property;
  const ReturnWizardScreen({super.key, required this.property});

  @override
  State<ReturnWizardScreen> createState() => _ReturnWizardScreenState();
}

class _ReturnWizardScreenState extends State<ReturnWizardScreen> {
  int _step = 1;
  late String _developer = widget.property.developerName;
  late final TextEditingController _paidCtrl =
      TextEditingController(text: widget.property.paidAmount.toStringAsFixed(0));
  late final TextEditingController _dateCtrl =
      TextEditingController(text: widget.property.contractDate);
  final TextEditingController _notesCtrl = TextEditingController();
  String _reason = 'تأخر التسليم';
  late double _lat = widget.property.latitude;
  late double _lng = widget.property.longitude;
  late String _gpsAddress = widget.property.gpsAddress;
  bool _declared = true;
  bool _submitting = false;

  final Map<String, String?> _attachedDocs = {
    'sale_contract': 'عقد_البيع.pdf',
    'payment_receipts': null,
    'national_id': null,
  };

  Future<void> _captureGps() async {
    try {
      final loc = await context.read<AqarAppState>().gps.getCurrentLocation();
      setState(() {
        _lat = loc.latitude;
        _lng = loc.longitude;
        _gpsAddress = loc.address;
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  Future<void> _pickFile(String docKey) async {
    final result = await FilePicker.platform.pickFiles(type: FileType.custom, allowedExtensions: ['pdf', 'jpg', 'png']);
    if (result != null && result.files.isNotEmpty) {
      setState(() => _attachedDocs[docKey] = result.files.first.name);
    }
  }

  Future<void> _submit() async {
    if (!_declared) return;
    setState(() => _submitting = true);
    try {
      final state = context.read<AqarAppState>();
      final docs = _attachedDocs.entries
          .where((e) => e.value != null)
          .map((e) => {'docType': e.key, 'fileName': e.value!, 'fileSizeKb': 350})
          .toList();

      final created = await state.api.submitReturnRequest(
        propertyId: widget.property.id,
        developerName: _developer,
        paidAmount: double.tryParse(_paidCtrl.text) ?? widget.property.paidAmount,
        contractDate: _dateCtrl.text,
        returnReason: _reason,
        notes: _notesCtrl.text,
        latitude: _lat,
        longitude: _lng,
        documents: docs,
      );
      await state.syncWorkspace();
      if (!mounted) return;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => TrackRequestScreen(request: created)),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('طلب إرجاع'), backgroundColor: Colors.transparent),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _step == 1
                  ? 'بيانات الطلب'
                  : _step == 2
                      ? 'أرفق مستنداتك'
                      : 'راجع طلبك',
              style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 16),
            if (_step == 1) ...[
              TextField(controller: _paidCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'المبلغ المدفوع (ج.م)')),
              const SizedBox(height: 12),
              TextField(controller: _dateCtrl, decoration: const InputDecoration(labelText: 'تاريخ التعاقد')),
              const SizedBox(height: 12),
              ListTile(
                tileColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
                leading: const Icon(Icons.gps_fixed, color: AqarColors.coral),
                title: Text(_gpsAddress),
                subtitle: Text('${_lat.toStringAsFixed(5)}, ${_lng.toStringAsFixed(5)}'),
                trailing: TextButton(onPressed: _captureGps, child: const Text('تحديث GPS')),
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: AqarColors.tealDeep, foregroundColor: Colors.white),
                onPressed: () => setState(() => _step = 2),
                child: const Text('التالي'),
              ),
            ] else if (_step == 2) ...[
              DropdownButtonFormField<String>(
                value: _reason,
                items: const ['تأخر التسليم', 'مخالفة المواصفات التعاقدية', 'ظروف مالية']
                    .map((r) => DropdownMenuItem(value: r, child: Text(r)))
                    .toList(),
                onChanged: (v) => setState(() => _reason = v ?? _reason),
                decoration: const InputDecoration(labelText: 'سبب الإرجاع'),
              ),
              const SizedBox(height: 16),
              _docRow('sale_contract', 'عقد البيع'),
              _docRow('payment_receipts', 'إيصالات الدفع'),
              _docRow('national_id', 'صورة الهوية'),
              const SizedBox(height: 12),
              TextField(controller: _notesCtrl, maxLines: 3, decoration: const InputDecoration(labelText: 'ملاحظات للمطور')),
              const SizedBox(height: 20),
              ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: AqarColors.tealDeep, foregroundColor: Colors.white),
                onPressed: () => setState(() => _step = 3),
                child: const Text('التالي'),
              ),
            ] else ...[
              Card(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    children: [
                      _summaryRow('العقار', '${widget.property.title} · ${widget.property.unitCode}'),
                      _summaryRow('اسم المطور', _developer),
                      _summaryRow('سبب الإرجاع', _reason),
                      _summaryRow('المبلغ المدفوع', '${_paidCtrl.text} ج.م'),
                      _summaryRow('موقع GPS', _gpsAddress),
                    ],
                  ),
                ),
              ),
              CheckboxListTile(
                value: _declared,
                onChanged: (v) => setState(() => _declared = v ?? false),
                title: const Text('أقرّ بأن البيانات والمستندات المرفقة صحيحة.'),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: AqarColors.coral, foregroundColor: AqarColors.ink),
                onPressed: _submitting ? null : _submit,
                child: Text(_submitting ? 'جاري التقديم...' : 'تقديم الطلب'),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _docRow(String key, String title) {
    final uploaded = _attachedDocs[key] != null;
    return ListTile(
      tileColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      title: Text(title),
      subtitle: Text(_attachedDocs[key] ?? 'لم يتم الرفع بعد'),
      trailing: ElevatedButton(
        style: ElevatedButton.styleFrom(
          minimumSize: const Size(84, 38),
          backgroundColor: uploaded ? AqarColors.mintSoft : AqarColors.coral,
          foregroundColor: AqarColors.ink,
        ),
        onPressed: () => _pickFile(key),
        child: Text(uploaded ? 'تم الرفع' : 'رفع'),
      ),
    );
  }

  Widget _summaryRow(String label, String value) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: const TextStyle(color: AqarColors.inkMuted)),
            Text(value, style: const TextStyle(fontWeight: FontWeight.w700)),
          ],
        ),
      );
}
