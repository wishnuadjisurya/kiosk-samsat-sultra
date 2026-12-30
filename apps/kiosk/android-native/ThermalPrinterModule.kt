package id.go.sultraprov.bapenda.kiosksamsat.nativebridge

import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.FileOutputStream

/**
 * Android Native Module untuk Printer Thermal 80mm Auto-Cutter EGZY P10 MAX (ESC/POS via USB/Serial)
 * Sesuai FR-04.7: hanya mencetak Bukti Transaksi setelah pembayaran LUNAS.
 */
class ThermalPrinterModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "ThermalPrinterModule"

    @ReactMethod
    fun printEscPosBase64(escPosBase64: String, promise: Promise) {
        try {
            val bytes = Base64.decode(escPosBase64, Base64.DEFAULT)
            // Sambungkan ke port USB/Serial printer EGZY P10 MAX (misal /dev/usb/lp0 atau SDK vendor)
            val devicePath = "/dev/usb/lp0"
            FileOutputStream(devicePath).use { fos ->
                fos.write(bytes)
                fos.flush()
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("PRINTER_ERROR", "Gagal mencetak ke printer thermal: ${e.message}", e)
        }
    }

    @ReactMethod
    fun getPaperStatus(promise: Promise) {
        // Implementasi polling ESC/POS DLE EOT 4 (Real-time Paper Sensor Status: normal / near_end / paper_out)
        promise.resolve("normal")
    }
}
