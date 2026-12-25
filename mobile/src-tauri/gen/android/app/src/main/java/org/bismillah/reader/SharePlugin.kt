package org.bismillah.reader

import android.app.Activity
import android.content.ClipData
import android.content.Intent
import androidx.core.content.FileProvider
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

/** Android's own list of apps for one text, which share.rs has made a copy of (ADR-0028). */
@TauriPlugin
class SharePlugin(private val activity: Activity) : Plugin(activity) {
  /** The app that's picked may read this one file, and can't write to it. */
  @Command
  fun show(invoke: Invoke) {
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
}
