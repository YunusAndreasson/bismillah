package keys;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Log;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * An app that the phone app's texts can be shared with. It keeps what it's given under the name it
 * was given, as any app would that saves files, for the suite to look at (../emulator.ts).
 */
public class Taker extends Activity {
  @Override
  @SuppressWarnings("deprecation") // The newer getParcelableExtra begins with Android 13.
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    Uri text = getIntent().getParcelableExtra(Intent.EXTRA_STREAM);
    String[] name = {OpenableColumns.DISPLAY_NAME};
    try (Cursor row = getContentResolver().query(text, name, null, null, null);
        InputStream bytes = getContentResolver().openInputStream(text)) {
      row.moveToFirst();
      Path half = new File(getCacheDir(), "half").toPath();
      Files.deleteIfExists(half);
      Files.copy(bytes, half);
      Files.move(half, new File(getFilesDir(), row.getString(0)).toPath());
    } catch (IOException | RuntimeException error) {
      Log.e("keys", "nothing was taken", error);
    }
    finish();
  }
}
