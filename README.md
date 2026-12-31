# Paisa Aaya (पैसा आया)

Helps India's micro and small suppliers get paid. Tell it about a late bill, by voice or typing, and it works out the interest the law adds, drafts the WhatsApp message in Hindi, Hinglish or English, and prepares the claim file.

**[Open Paisa Aaya](https://swastik221.github.io/paisa-aaya/)** or **[get the Android app](https://swastik221.github.io/paisa-aaya/download/)**

## Run it

```bash
npm run dev            # http://localhost:4174
npm test               # interest, sentences, book, messages, wording
npm run test:browser   # the whole journey in your installed Chrome
```

There is nothing to install. There is no server: bills are kept in the browser, and the pages' security policy blocks them from sending data out.

## How the interest is worked out

`site/interest.js` follows sections 15 and 16 of the MSMED Act, 2006.

- Payment is due 15 days after delivery, or on the date agreed in writing, up to 45 days.
- From the next day, interest runs at three times the RBI Bank Rate and compounds monthly.
- Each day uses the Bank Rate in force that day.
- Where the law leaves room, the smaller claim is used: payments reduce the bill before the interest, and interest stops once the bill is paid.

**When RBI changes the Bank Rate**, add a row to `BANK_RATES` and update `RATES_CHECKED`. The app warns people when the last check is more than 75 days old.

The rule covers micro and small makers and service providers with Udyam registration. It does not cover traders who buy and resell, or medium and large companies. For them the app leaves the law out.

This is a calculator, not legal advice.

## The Android app

The app in `android/` packs the same pages. It has no internet permission, so Android itself stops bills leaving the phone. It adds the phone's speech, file picker and printing, and reminders when a buyer's next step is due.

GitHub builds it, so no Android tools are needed on your computer. On every push to `android-app`, `android.yml` runs Android's store checks and uses the app on an emulator (`tests/android.js`).

To release a version:

1. Raise `versionCode` and `versionName` in `android/app/build.gradle.kts`, then push.
2. Download the `store` files from the finished run: `gh run download <run> -n store -D built`
3. Sign them: `tools/release.sh built 1.1`. This needs the key in `launch/signing`, which is never uploaded.
4. Create the release: `gh release create v1.1 launch/app/paisa-aaya.apk`. This also starts a check of the public download.
5. Push `site/download/version.js`, so the download page points to it.

## Files

| File | What it does |
| --- | --- |
| `site/interest.js` | Due dates, bank rates and interest |
| `site/parse.js` | Understands a spoken or typed line |
| `site/book.js` | Buyers, bills, next steps and CSV files |
| `site/messages.js` | The three messages in three languages |
| `site/words.js` | Every word on the pages, English and Hindi |
| `site/app.js`, `site/home.js`, `site/billform.js` | The pages |
| `site/download/` | The download page |
| `android/` | The Android app: `MainActivity.java`, `Reminders.java`, and `native.js`, which joins them to the pages |
| `tools/` | Chrome driver, icons, app packing, signing, and the emulator scripts |
