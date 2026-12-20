import { browser, expect } from "@wdio/globals";
import { waitForApp } from "../app.ts";
import { Folder, docText, open } from "./files.ts";

describe("typing during a document switch", () => {
  before(async () => waitForApp(browser));

  for (const fail of [false, true]) {
    it(
      fail
        ? "keeps a failed late edit available for retry"
        : "saves late edits in the original file",
      async () => {
        const folder = new Folder();
        const original = "\uFEFFنَص\r\n";
        const other = "This is a different file.\n".repeat(30000);
        const path = folder.file("first.md", original);
        folder.file("second.md", other);
        try {
          await browser.execute(
            async (dir: string) => window.__bismillah?.setLibrary(dir),
            folder.path,
          );
          await open(path);
          const result = await browser.execute(async (failSave: boolean) => {
            const app = window.__bismillah;
            if (!app) throw new Error("no workspace");
            if (failSave) await app.fault("disk_full");
            const pending = app.openLibraryFile("second.md");
            // Yield the clean flush and IPC dispatch, without yielding a turn
            // to WebKit to deliver the open reply.
            for (let i = 0; i < 12; i++) await Promise.resolve();
            const view = app.view;
            const from = view.state.doc.length;
            view.dispatch({ changes: { from, insert: "Later" }, selection: { anchor: from + 5 } });
            await pending;
            return {
              active: app.library().active,
              caret: view.state.selection.main.head,
              save: app.saveState()?.state.kind,
              stayed: app.notices().some((n) => n.message.includes("stayed open")),
            };
          }, fail);
          expect(result).toEqual({
            active: "first.md",
            caret: "نَص\nLater".length,
            save: fail ? "failed" : "saved",
            stayed: true,
          });
          expect(await docText()).toBe("نَص\nLater");
          if (fail) {
            expect(folder.read("first.md").toString()).toBe(original);
            await browser.execute(async () => {
              await window.__bismillah?.fault(null);
              await window.__bismillah?.flush();
            });
          }
          expect(folder.read("first.md").toString()).toBe(original + "Later");
          expect(folder.read("second.md").toString()).toBe(other);
        } finally {
          await browser.execute(async () => window.__bismillah?.fault(null));
          folder.remove();
        }
      },
    );
  }
});
