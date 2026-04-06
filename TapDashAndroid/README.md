# TapDash (Android)

Это Android-обёртка (WebView) для игры из папки `casual-100-levels/`.

## Почему я не могу собрать APK прямо здесь

На этом ПК сейчас **нет**:

- Java (`java` не найден)
- Android SDK/Build Tools
- Android Studio / Gradle wrapper

Без этого физически невозможно собрать `.apk`.

## Как собрать APK у тебя (самый быстрый путь)

1. Установи **Android Studio** (он поставит JDK и поможет скачать SDK).
2. В Android Studio: **New Project → Empty Views Activity**
   - **Name**: TapDash
   - **Package name**: `com.tapdash.app`
   - **Language**: Kotlin
   - **Minimum SDK**: 23+
3. Закрой Android Studio.
4. Скопируй содержимое этой папки `TapDashAndroid/app/src/main/` в свой проект по тому же пути:
   - `app/src/main/AndroidManifest.xml`
   - `app/src/main/java/com/tapdash/app/MainActivity.kt`
   - `app/src/main/res/layout/activity_main.xml`
   - `app/src/main/res/values/strings.xml`
   - `app/src/main/assets/www/*`
5. Открой проект и собери APK:
   - **Build → Build Bundle(s) / APK(s) → Build APK(s)**
6. Готовый APK будет по пути, который Android Studio покажет в уведомлении (обычно что-то вроде `app/build/outputs/apk/debug/app-debug.apk`).

## Что внутри

- `assets/www/` — твоя HTML-игра (работает оффлайн).
- `MainActivity` — WebView с включённым JavaScript и локальными ассетами.

