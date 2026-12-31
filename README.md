# Paisa Aaya (पैसा आया)

Helps India's micro and small suppliers get paid. Tell it about a late bill, by voice or typing, and it works out the interest the law adds, drafts the WhatsApp message in Hindi, Hinglish or English, and prepares the claim file.

**[Open Paisa Aaya](https://swastik221.github.io/paisa-aaya/)**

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

## Files

| File | What it does |
| --- | --- |
| `site/interest.js` | Due dates, bank rates and interest |
| `site/parse.js` | Understands a spoken or typed line |
| `site/book.js` | Buyers, bills, next steps and CSV files |
| `site/messages.js` | The three messages in three languages |
| `site/words.js` | Every word on the pages, English and Hindi |
| `site/app.js`, `site/home.js`, `site/billform.js` | The pages |
| `tools/` | Chrome driver, and the script that draws the icons |
