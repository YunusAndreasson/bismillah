package org.bismillah.reader

import android.content.res.Configuration
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import kotlin.math.roundToInt

class MainActivity : TauriActivity() {
  private var page: WebView? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    // The page stops at the system bars, and at the keyboard while that's up, so text never
    // goes under either. The bars keep showing the window's background, the page's own colour.
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val bars = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or
          WindowInsetsCompat.Type.displayCutout() or
          WindowInsetsCompat.Type.ime()
      )
      // The status bar goes away while one writes (PhonePlugin.kt), and nothing moves for that.
      val top = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.statusBars()).top
      view.setPadding(bars.left, maxOf(bars.top, top), bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }

  /**
   * The page turns light and dark with the phone by itself. The app isn't started anew for that, so
   * what's around the page is told here.
   */
  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    enableEdgeToEdge()
    window.setBackgroundDrawableResource(R.color.page)
    sizeType(newConfig)
  }

  override fun onWebViewCreate(webView: WebView) {
    // Until the page is drawn, the window's colour shows, and not a white or black gap.
    webView.setBackgroundColor(Color.TRANSPARENT)
    // Android would enlarge every letter alike, and nothing that belongs to them.
    webView.settings.textZoom = 100
    page = webView
    sizeType(resources.configuration)
  }

  /** The page measures this, and grows as its styles say (src/mobile/size.ts). */
  private fun sizeType(config: Configuration) {
    page?.settings?.defaultFontSize = (16 * config.fontScale).roundToInt()
  }
}
