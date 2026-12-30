package id.go.sultraprov.bapenda.kiosksamsat.nativebridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Android Native Module Bridge untuk KTP Reader Nirkontak (ISO 14443 A/B + Slot SAM Dukcapil + FP Match-on-Card)
 * Pasang file .aar/.jar SDK resmi vendor e-KTP Reader pada folder android/app/libs saat build produksi.
 * Alur produksi: listener NFC + FP mendeteksi kartu & jari secara otomatis -> emit event ke React Native ->
 * bila cocok langsung navigasi ke daftar kendaraan; bila gagal 5x tampilkan konfirmasi pindah ke FR.
 */
class EktpReaderModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "EktpReaderModule"

    @ReactMethod
    fun readEktpAndVerifyFingerprint(timeoutMs: Int, promise: Promise) {
        // TODO: Integrasikan SDK resmi SAM Card Dukcapil + Fingerprint Match-on-Card vendor KTP Reader EGZY
        val result = Arguments.createMap().apply {
            putBoolean("samVerified", false)
            putString("message", "Hubungkan SDK vendor e-KTP Reader pada build produksi Android.")
        }
        promise.resolve(result)
    }
}
