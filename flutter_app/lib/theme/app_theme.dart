import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AqarColors {
  static const Color tealDeep = Color(0xFF0D4A56);
  static const Color tealDarker = Color(0xFF093740);
  static const Color coral = Color(0xFFFF7843);
  static const Color mintSoft = Color(0xFFE1F3F0);
  static const Color peachSoft = Color(0xFFFDECE4);
  static const Color canvas = Color(0xFFF3F7F6);
  static const Color ink = Color(0xFF0D2C33);
  static const Color inkMuted = Color(0xFF5A7177);
  static const Color border = Color(0xFFDCE8E6);
}

class AqarTheme {
  static ThemeData light() {
    final base = ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: AqarColors.canvas,
      colorScheme: ColorScheme.fromSeed(
        seedColor: AqarColors.tealDeep,
        primary: AqarColors.tealDeep,
        secondary: AqarColors.coral,
        surface: Colors.white,
      ),
    );

    return base.copyWith(
      textTheme: GoogleFonts.cairoTextTheme(base.textTheme).apply(
        bodyColor: AqarColors.ink,
        displayColor: AqarColors.ink,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: const BorderSide(color: AqarColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: const BorderSide(color: AqarColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(18),
          borderSide: const BorderSide(color: AqarColors.tealDeep, width: 1.6),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          minimumSize: const Size.fromHeight(54),
          shape: const StadiumBorder(),
          textStyle: GoogleFonts.cairo(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ),
    );
  }
}
