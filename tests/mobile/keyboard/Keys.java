package keys;

import android.inputmethodservice.InputMethodService;
import android.net.LocalServerSocket;
import android.net.LocalSocket;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.util.Base64;
import android.util.Log;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup.LayoutParams;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.widget.FrameLayout;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.FutureTask;

/**
 * A keyboard without keys, for the phone app's suite on the emulator (../keyboard.ts). Each line
 * it reads from a local socket is one call on the text field, made as any keyboard makes it, and
 * it answers when Android has taken the call.
 */
public class Keys extends InputMethodService {
  /** Android starts the service anew as it likes, but a socket's name can be taken only once. */
  private static Keys current;

  static {
    new Thread(Keys::listen).start();
  }

  @Override
  public void onCreate() {
    super.onCreate();
    current = this;
  }

  /**
   * Where this keyboard takes the caret to be. Like others, it counts its own letters, and
   * believes Android only when that names a place its letters aren't on their way past.
   */
  private int caret;

  /** Where Android said last that it is. */
  private int told;

  /** The word that it holds open. It ends when the keyboard ends it, or when Android says so. */
  private String open = "";

  /** Whether Android has said that one is open. */
  private boolean holds;

  @Override
  public void onStartInput(EditorInfo field, boolean restarting) {
    super.onStartInput(field, restarting);
    caret = told = field.initialSelEnd;
    open = "";
    holds = false;
  }

  @Override
  public void onUpdateSelection(int oldFrom, int old, int from, int now, int start, int end) {
    super.onUpdateSelection(oldFrom, old, from, now, start, end);
    boolean onTheWay = (now - old) * (caret - now) >= 0;
    if (!onTheWay) caret = now;
    told = now;
    if (holds && end < 0) open = "";
    holds = end >= 0;
  }

  /** As high as a keyboard is, because the page makes room for it. */
  @Override
  public View onCreateInputView() {
    FrameLayout keys = new FrameLayout(this);
    int height = getResources().getDisplayMetrics().heightPixels / 3;
    keys.addView(new View(this), LayoutParams.MATCH_PARENT, height);
    return keys;
  }

  @Override
  public boolean onEvaluateInputViewShown() {
    super.onEvaluateInputViewShown();
    return true;
  }

  private static void listen() {
    Handler main = new Handler(Looper.getMainLooper());
    try (LocalServerSocket server = new LocalServerSocket("bismillah-keys")) {
      while (true) {
        try (LocalSocket socket = server.accept()) {
          BufferedReader lines =
              new BufferedReader(
                  new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
          PrintStream answers = new PrintStream(socket.getOutputStream(), true);
          for (String line; (line = lines.readLine()) != null; ) {
            String asked = line;
            FutureTask<String> call = new FutureTask<>(() -> current.call(asked));
            main.post(call);
            answers.println(call.get());
          }
        } catch (Exception error) {
          Log.w("keys", error);
        }
      }
    } catch (IOException error) {
      Log.e("keys", "no socket", error);
    }
  }

  private String call(String line) {
    String[] parts = line.split(" ", 2);
    String text = new String(Base64.decode(parts[1], Base64.DEFAULT), StandardCharsets.UTF_8);
    InputConnection field = getCurrentInputConnection();
    if (field == null || getCurrentInputEditorInfo().inputType == InputType.TYPE_NULL)
      return "no field";
    switch (parts[0]) {
      case "compose":
        open = text;
        return field.setComposingText(open, 1) ? "ok" : "refused";
      case "more":
        open += text;
        return field.setComposingText(open, 1) ? "ok" : "refused";
      case "take":
        open = text;
        return field.setComposingRegion(told - text.length(), told) ? "ok" : "refused";
      case "end":
        open = "";
        return field.finishComposingText() ? "ok" : "refused";
      case "commit":
        open = "";
        caret += text.length();
        return field.commitText(text, 1) ? "ok" : "refused";
      case "place":
        return caret == told ? "ok" : "it's at " + told + ", and taken to be at " + caret;
      case "enter":
        sendDownUpKeyEvents(KeyEvent.KEYCODE_ENTER);
        return "ok";
      default:
        return isInputViewShown() ? "ok" : "not shown";
    }
  }
}
