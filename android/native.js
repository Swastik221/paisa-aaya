// Packed into the Android app only. Joins the pages to MainActivity.Phone.
{
  let live = null;
  globalThis.phone = {
    save: (name, text) => android.save(name, text),
    remind: (list) => android.remind(JSON.stringify(list)),
    heard(text) {
      const was = live;
      live = null;
      if (text) was?.onresult({ results: [[{ transcript: text }]] });
      was?.onend();
    },
  };
  globalThis.SpeechRecognition = class {
    start() { live = this; android.listen(this.lang); }
    stop() {}
  };
  globalThis.print = () => android.print(document.title);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => android.copy(text) } });
}
