# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# React Native
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }

# MMKV
-keep class com.tencent.mmkv.** { *; }

# Reanimated
-keep class com.swmansion.reanimated.** { *; }

# Gesture Handler
-keep class com.swmansion.gesturehandler.** { *; }

# React Native Screens
-keep class com.swmansion.rnscreens.** { *; }

# Biometrics
-keep class com.rnbiometrics.** { *; }

# Notifee
-keep class io.invertase.notifee.** { *; }

# React Native FS
-keep class com.rnfs.** { *; }

# React Native Share
-keep class cl.json.RNShare.** { *; }

# React Native PDF
-keep class com.github.wonday.pdf.** { *; }

# React Native Image Picker
-keep class com.imagepicker.** { *; }

# React Native Document Picker
-keep class com.reactnativedocumentpicker.** { *; }

# React Native Linear Gradient
-keep class com.BV.LinearGradient.** { *; }

# Lottie
-keep class com.airbnb.lottie.** { *; }

# Zip Archive
-keep class com.rnziparchive.** { *; }

# Document Scanner
-keep class com.websitebeaver.documentscanner.** { *; }

# React Native Date Picker
-keep class com.henninghall.date_picker.** { *; }

# Keep JS interfaces
-keepclassmembers class * {
  @com.facebook.react.bridge.ReactMethod *;
}

# Keep Kotlin metadata
-keep class kotlin.** { *; }
-keepattributes *Annotation*
-keepattributes Signature
