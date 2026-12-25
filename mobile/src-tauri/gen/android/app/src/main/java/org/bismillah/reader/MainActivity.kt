package org.bismillah.reader

import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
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
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    // Until the page is drawn, the window's colour shows, and not a white or black gap.
    webView.setBackgroundColor(Color.TRANSPARENT)
    webView.addJavascriptInterface(Bars(), "bismillahBars")
  }

  /** The page says which theme it's in, since the app's setting can differ from the system's. */
  private inner class Bars {
    @JavascriptInterface
    fun set(dark: Boolean) {
      runOnUiThread {
        val colour = getColor(if (dark) R.color.night else R.color.paper)
        window.setBackgroundDrawable(ColorDrawable(colour))
        WindowCompat.getInsetsController(window, window.decorView).apply {
          isAppearanceLightStatusBars = !dark
          isAppearanceLightNavigationBars = !dark
        }
      }
    }
  }
}
