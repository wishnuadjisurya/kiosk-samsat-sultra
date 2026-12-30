package id.go.sultraprov.bapenda.kiosksamsat.nativebridge

import android.app.Activity
import android.view.WindowManager
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Android Native Module untuk Kiosk Lock Task Mode & Keep Screen On (NFR-01)
 * Perangkat target: EGZY SELF SERVICE KIOSK P10 MAX (Android 12 + MDM Device Owner)
 */
class KioskLockModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "KioskLockModule"

    @ReactMethod
    fun startLockTask(promise: Promise) {
        val activity: Activity? = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Current activity is null")
            return
        }
        activity.runOnUiThread {
            try {
                activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                activity.startLockTask()
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("LOCK_TASK_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun stopLockTask(promise: Promise) {
        val activity: Activity? = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Current activity is null")
            return
        }
        activity.runOnUiThread {
            try {
                activity.stopLockTask()
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("UNLOCK_TASK_ERROR", e.message, e)
            }
        }
    }
}
