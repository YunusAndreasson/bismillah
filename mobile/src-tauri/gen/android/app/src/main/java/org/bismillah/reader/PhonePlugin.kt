package org.bismillah.reader

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import androidx.core.view.HapticFeedbackConstantsCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import java.io.File

@InvokeArg
class CopyArgs {
  lateinit var path: String
}

@InvokeArg
class LinkArgs {
  lateinit var address: String
}

@InvokeArg
class TouchArgs {
  lateinit var touch: String
}

@InvokeArg
class ClockArgs {
  var shown = true
}

/** What Android does for the page, when phone.rs, share.rs and links.rs ask. */
@TauriPlugin
class PhonePlugin(private val activity: Activity) : Plugin(activity) {
  /**
   * Android's own list of apps for one text, which share.rs has made a copy of (ADR-0028). The app
   * that's picked may read this one file, and can't write to it.
   */
  @Command
  fun share(invoke: Invoke) {
    val copy = File(invoke.parseArgs(CopyArgs::class.java).path)
    val address = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", copy)
    val send = Intent(Intent.ACTION_SEND).apply {
      type = "text/markdown"
      putExtra(Intent.EXTRA_STREAM, address)
      clipData = ClipData.newRawUri(null, address)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    activity.startActivity(Intent.createChooser(send, null))
    invoke.resolve()
  }

  /** The browser or the mail app, for a link that links.rs has let through (ADR-0033). */
  @Command
  fun open(invoke: Invoke) {
    val address = Uri.parse(invoke.parseArgs(LinkArgs::class.java).address)
    val view = Intent(Intent.ACTION_VIEW, address).addCategory(Intent.CATEGORY_BROWSABLE)
    try {
      activity.startActivity(view)
      invoke.resolve()
    } catch (_: ActivityNotFoundException) {
      invoke.reject("no app opens this")
    }
  }

  /** An older Android takes the nearest that it has. */
  @Command
  fun touch(invoke: Invoke) {
    val feel = when (invoke.parseArgs(TouchArgs::class.java).touch) {
      "chosen" -> HapticFeedbackConstantsCompat.SEGMENT_TICK
      "loose" -> HapticFeedbackConstantsCompat.GESTURE_THRESHOLD_ACTIVATE
      "arrived" -> HapticFeedbackConstantsCompat.CONFIRM
      else -> HapticFeedbackConstantsCompat.REJECT
    }
    activity.runOnUiThread { ViewCompat.performHapticFeedback(activity.window.decorView, feel) }
    invoke.resolve()
  }

  /** The bar with the time and the network. A swipe from the edge shows it for a moment. */
  @Command
  fun clock(invoke: Invoke) {
    val shown = invoke.parseArgs(ClockArgs::class.java).shown
    activity.runOnUiThread {
      WindowCompat.getInsetsController(activity.window, activity.window.decorView).apply {
        systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        if (shown) show(WindowInsetsCompat.Type.statusBars())
        else hide(WindowInsetsCompat.Type.statusBars())
      }
    }
    invoke.resolve()
  }
}
