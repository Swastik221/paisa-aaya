// Every word on the pages, in English and Hindi: key: [English, Hindi].
import { todayIso, showDate } from './dates.js';

const W = {
  // shared
  brand: ['Paisa Aaya', 'पैसा आया'],
  tag: ['Get paid what you are owed', 'जो आपका है, वो आपको मिले'],
  openBook: ['Open my book', 'मेरा खाता खोलें'],
  other: ['हिन्दी', 'English'],
  skip: ['Skip to content', 'सीधे सामग्री पर जाएं'],
  day: ['day', 'दिन'], days: ['days', 'दिन'],
  cancel: ['Cancel', 'रद्द करें'], save: ['Save', 'सेव करें'], close: ['Close', 'बंद करें'],

  // home
  heroTitle: ['They paid late. The law says they owe you interest.', 'भुगतान में देरी हुई? कानून कहता है, ब्याज भी आपका हक़ है।'],
  heroLead: ['Tell us about one unpaid bill. See what you can claim today, in ten seconds.', 'एक बकाया बिल के बारे में बताइए। दस सेकंड में देखिए कि आज आपका कितना बनता है।'],
  sayLabel: ['Say it or type it', 'बोलिए या लिखिए'],
  sayHint: ['Sharma Traders ko 3 November ko dedh lakh ka maal diya', 'शर्मा ट्रेडर्स को 3 नवंबर को डेढ़ लाख का माल दिया'],
  speak: ['Speak', 'बोलें'], listening: ['Listening. Speak now.', 'सुन रहा है। अब बोलिए।'],
  fill: ['Fill the bill', 'बिल भरें'],
  micNote: ['Speaking uses your browser’s own speech service, which may send the sound to its maker. Typing stays on this device.', 'बोलने पर आपके ब्राउज़र की आवाज़ सेवा चलती है, जो आवाज़ अपनी कंपनी को भेज सकती है। लिखा हुआ इसी फ़ोन पर रहता है।'],
  micNo: ['This browser can’t listen. Tap the box and use the mic on your keyboard.', 'यह ब्राउज़र सुन नहीं सकता। बॉक्स पर टैप करके कीबोर्ड का माइक इस्तेमाल करें।'],
  micFail: ['I couldn’t hear that. Try again, or type it.', 'सुनाई नहीं दिया। फिर से बोलें, या लिखें।'],
  heardAll: ['Check these details before you use them.', 'इस्तेमाल से पहले ये जानकारी जांच लें।'],
  heardSome: ['I got part of it. Please fill in: ', 'कुछ हिस्सा समझ आया। कृपया यह भरें: '],
  heardNone: ['I couldn’t find a bill in that. Try saying who, how much and when.', 'इसमें बिल नहीं मिला। किसको, कितना और कब, यह बताइए।'],
  amount: ['Bill amount', 'बिल की रकम'], accepted: ['Goods or work delivered on', 'माल या काम कब दिया'],
  terms: ['Time to pay agreed in writing', 'भुगतान का समय (लिखित में तय)'], termsNone: ['Nothing in writing', 'लिखित में कुछ नहीं'],
  termsHint: ['The law allows 45 days at most, even if you agreed to more.', 'कानून में ज़्यादा से ज़्यादा 45 दिन मिलते हैं, चाहे ज़्यादा तय हुए हों।'],
  nDays: ['{n} days', '{n} दिन'],
  slipTitle: ['What they owe you today', 'आज उन पर आपका कितना बनता है'],
  billLine: ['Bill', 'बिल'], interestLine: ['Interest under the law', 'कानूनी ब्याज'], totalLine: ['Total', 'कुल'],
  slipLate: ['{n} days late. Goes up by about {x} every day.', '{n} दिन की देरी। हर दिन लगभग {x} बढ़ रहा है।'],
  slipLate1: ['1 day late. Goes up by about {x} every day.', '1 दिन की देरी। हर दिन लगभग {x} बढ़ रहा है।'],
  slipWait: ['Not late yet. They have until {d}.', 'अभी देरी नहीं हुई। उनके पास {d} तक का समय है।'],
  slipSample: ['Example. Put in your own bill.', 'उदाहरण। अपना बिल भरें।'],
  slipEmpty: ['Fill in the amount and date to see your slip.', 'रकम और तारीख भरिए, पर्ची यहीं बन जाएगी।'],
  slipOnly: ['For micro and small makers and service providers with Udyam registration.', 'उद्यम पंजीकृत सूक्ष्म और लघु निर्माताओं व सेवा देने वालों के लिए।'],
  keep: ['Save this bill and ask for payment', 'बिल सेव करें और भुगतान मांगें'],
  how: ['What happens next', 'आगे क्या होता है'],
  how1: ['Ask nicely', 'पहले विनम्रता से'], how1p: ['A ready WhatsApp message in Hindi, Hinglish or English. You read it and you send it.', 'हिन्दी, हिंग्लिश या अंग्रेज़ी में तैयार WhatsApp संदेश। पढ़ते भी आप हैं, भेजते भी आप।'],
  how2: ['Then mention the law', 'फिर कानून की बात'], how2p: ['A week later, the message shows the interest and the rule behind it. You can offer to drop the interest if they pay by a date.', 'एक हफ्ते बाद संदेश में ब्याज और नियम दोनों होते हैं। समय पर भुगतान हो तो ब्याज छोड़ने की पेशकश भी कर सकते हैं।'],
  how3: ['Then file a claim', 'फिर दावा'], how3p: ['If they still don’t pay, print a claim file with every bill, date and rupee worked out, ready for the government’s MSME ODR portal.', 'फिर भी भुगतान न हो, तो हर बिल, तारीख और रुपये के हिसाब वाली दावा फ़ाइल छापिए, सरकार के MSME ODR पोर्टल के लिए तैयार।'],
  whoTitle: ['Is this for you?', 'क्या यह आपके लिए है?'],
  whoYes: ['The interest rule covers you if', 'ब्याज का नियम आप पर लागू है अगर'],
  whoYes1: ['you make goods or provide a service', 'आप सामान बनाते हैं या सेवा देते हैं'], whoYes2: ['you are a micro or small enterprise', 'आप सूक्ष्म या लघु उद्यम हैं'], whoYes3: ['you have Udyam registration, best taken before the sale', 'आपका उद्यम पंजीकरण है, बेहतर है कि बिक्री से पहले का हो'],
  whoNo: ['It does not cover', 'यह इन पर लागू नहीं है'],
  whoNo1: ['shops and traders who buy and resell', 'खरीदकर बेचने वाले दुकानदार और व्यापारी'], whoNo2: ['medium and large companies', 'मध्यम और बड़ी कंपनियां'],
  whoNoP: ['You can still use the book and the reminders. They leave the law out.', 'आप खाता और याद दिलाने वाले संदेश फिर भी इस्तेमाल कर सकते हैं। उनमें कानून की बात नहीं होगी।'],
  mathTitle: ['Where the numbers come from', 'ये आंकड़े कहां से आते हैं'],
  mathP: ['Sections 15 and 16 of the MSMED Act, 2006: payment is due in 15 days, or by the date agreed in writing, up to 45 days. After that, interest runs at three times the RBI Bank Rate and compounds every month. The Bank Rate has been 6.25% since 4 December 2026, so the interest rate is 18.75% a year.', 'एमएसएमईडी अधिनियम, 2006 की धारा 15 और 16: भुगतान 15 दिन में, या लिखित में तय तारीख तक, पर 45 दिन से ज़्यादा नहीं। उसके बाद आरबीआई बैंक दर का तीन गुना ब्याज लगता है, जो हर महीने जुड़ता है। 4 दिसंबर 2026 से बैंक दर 6.25% है, यानी ब्याज 18.75% सालाना।'],
  mathP2: ['Rates come from RBI circulars and were last checked on {d}. When the rate changed during the delay, each day uses the rate of that day. This is a calculator, not legal advice.', 'दरें आरबीआई के परिपत्रों से ली गई हैं और {d} को जांची गई थीं। देरी के दौरान दर बदली हो, तो हर दिन पर उसी दिन की दर लगती है। यह हिसाब का औज़ार है, कानूनी सलाह नहीं।'],
  privTitle: ['Your book stays with you', 'आपका खाता आपके पास रहता है'],
  privP: ['No sign-up. No server. Your bills are saved only in this browser, and the page is blocked from sending them anywhere. Clearing browser data erases them, so keep a backup file.', 'न साइन-अप, न सर्वर। बिल सिर्फ़ इसी ब्राउज़र में सेव होते हैं, और यह पेज उन्हें कहीं भेज नहीं सकता। ब्राउज़र का डेटा मिटाने पर ये मिट जाएंगे, इसलिए बैकअप फ़ाइल रखें।'],
  foot: ['Paisa Aaya is an independent tool, not a government service or a law firm.', 'पैसा आया एक स्वतंत्र औज़ार है। यह सरकारी सेवा या लॉ फ़र्म नहीं है।'],

  // book
  book: ['My book', 'मेरा खाता'], addBill: ['Add a bill', 'बिल जोड़ें'], settings: ['My business', 'मेरा व्यवसाय'],
  owedAll: ['Owed to you', 'आपका बकाया'], ofWhich: ['{l} is late. {i} is interest.', '{l} समय से लेट है। {i} ब्याज है।'], ofLate: ['{l} is late.', '{l} समय से लेट है।'], noneLate: ['Nothing is late.', 'कुछ भी लेट नहीं है।'],
  emptyTitle: ['Who hasn’t paid you?', 'किसने भुगतान नहीं किया?'], emptyP: ['Add your first bill, bring in a file from Tally or Excel, or look around with made-up bills.', 'पहला बिल जोड़ें, Tally या Excel की फ़ाइल लाएं, या नकली बिलों के साथ देखें कि यह कैसे चलता है।'],
  importFile: ['Bring in a CSV file', 'CSV फ़ाइल लाएं'], trySample: ['Try with made-up bills', 'नकली बिलों से देखें'],
  sampleNote: ['These bills are made up.', 'ये बिल नकली हैं।'], clearSample: ['Clear them and start my book', 'हटाएं और मेरा खाता शुरू करें'],
  needProfile: ['Three quick questions decide whether you can claim interest.', 'तीन छोटे सवाल तय करेंगे कि आप ब्याज मांग सकते हैं या नहीं।'], answer: ['Answer them', 'जवाब दें'],
  cResell: ['You buy and resell, so the interest rule does not cover you. Messages leave the law out.', 'आप खरीदकर बेचते हैं, इसलिए ब्याज का नियम आप पर लागू नहीं है। संदेशों में कानून की बात नहीं होगी।'],
  cMedium: ['The interest rule covers micro and small enterprises only. Messages leave the law out.', 'ब्याज का नियम सिर्फ़ सूक्ष्म और लघु उद्यमों पर लागू है। संदेशों में कानून की बात नहीं होगी।'],
  cUdyam: ['Add your Udyam number to claim interest. Registration is free at udyamregistration.gov.in.', 'ब्याज मांगने के लिए अपना उद्यम नंबर जोड़ें। पंजीकरण udyamregistration.gov.in पर मुफ़्त है।'],
  stale: ['The RBI rate was last checked on {d}. Interest shown here may be out of date.', 'आरबीआई की दर {d} को जांची गई थी। यहां दिखा ब्याज पुराना हो सकता है।'],
  lateBy: ['{n} days late', '{n} दिन लेट'], lateBy1: ['1 day late', '1 दिन लेट'], dueBy: ['Due by {d}', '{d} तक देना है'], paidUp: ['All paid', 'सब चुकता'], onlyInterest: ['Interest left', 'सिर्फ़ ब्याज बाकी'],
  s_reminder: ['Send a reminder', 'याद दिलाएं'], s_firm: ['Mention the law', 'कानून की बात करें'], s_firmPlain: ['Send a firm message', 'सख़्त संदेश भेजें'], s_notice: ['Send a last notice', 'आखिरी सूचना भेजें'],
  s_claim: ['File a claim', 'दावा दाखिल करें'], s_lawyer: ['Talk to a lawyer', 'वकील से बात करें'], s_wait: ['Wait until {d}', '{d} तक रुकें'], s_pause: ['Next step on {d}', 'अगला कदम {d} को'], s_interest: ['Ask for the interest, or let it go', 'ब्याज मांगें या छोड़ दें'], s_done: ['Nothing to do', 'कुछ नहीं करना'],
  l_reminder: ['Reminder', 'याद दिलाया'], l_firm: ['Second message', 'दूसरा संदेश'], l_notice: ['Last notice', 'आखिरी सूचना'],
  back: ['All buyers', 'सभी खरीदार'], next: ['Next step', 'अगला कदम'], perDay: ['Goes up by about {x} every day', 'हर दिन लगभग {x} बढ़ रहा है'],
  msgLang: ['Message in', 'संदेश की भाषा'], msgLabel: ['Message. You can change it.', 'संदेश। आप इसे बदल सकते हैं।'], letGo: ['Offer to drop the interest if they pay in 7 days', '7 दिन में भुगतान करें तो ब्याज छोड़ने की पेशकश करें'],
  openWa: ['Open in WhatsApp', 'WhatsApp में खोलें'], copy: ['Copy message', 'संदेश कॉपी करें'], copied: ['Copied', 'कॉपी हो गया'], sentIt: ['I have sent it', 'मैंने भेज दिया'],
  noPhone: ['No phone number saved, so WhatsApp will ask you to pick the chat.', 'फ़ोन नंबर सेव नहीं है, इसलिए WhatsApp चैट चुनने को कहेगा।'],
  waitP: ['They still have time to pay. Come back on {d}.', 'उनके पास अभी समय है। {d} को वापस देखें।'], pauseP: ['Give them a few days to answer. The next step is on {d}: {s}.', 'जवाब के लिए कुछ दिन दें। अगला कदम {d} को है: {s}।'], early: ['Do it now anyway', 'फिर भी अभी करें'],
  claimP: ['You have asked three times. Put the claim file together and file it on the MSME ODR portal. Have a CA or lawyer check it first.', 'आप तीन बार कह चुके हैं। दावा फ़ाइल बनाइए और MSME ODR पोर्टल पर दाखिल कीजिए। पहले किसी CA या वकील से जांच करवा लें।'],
  lawyerP: ['You have asked three times. The MSME claim route does not cover you, but a lawyer can send a notice or go to a commercial court.', 'आप तीन बार कह चुके हैं। MSME दावे का रास्ता आप पर लागू नहीं है, पर वकील नोटिस भेज सकते हैं या वाणिज्यिक अदालत जा सकते हैं।'],
  interestP: ['The bills are paid. {x} of interest was still due by law. You can ask for it, or let it go to keep the customer.', 'बिल चुकता हो गए। कानून के हिसाब से {x} ब्याज अब भी बाकी है। आप इसे मांग सकते हैं, या ग्राहक बनाए रखने के लिए छोड़ सकते हैं।'], waive: ['Let the interest go', 'ब्याज छोड़ दें'],
  doneP: ['This buyer owes you nothing.', 'इस खरीदार पर कुछ बाकी नहीं है।'],
  claimFile: ['Claim file', 'दावा फ़ाइल'], makeFile: ['See the claim file', 'दावा फ़ाइल देखें'],
  bills: ['Bills', 'बिल'], billNo: ['Bill number', 'बिल नंबर'], noNumber: ['No number', 'नंबर नहीं'], delivered: ['Delivered {d}', '{d} को दिया'], lastDay: ['last day to pay {d}', 'भुगतान की आखिरी तारीख {d}'], plusInterest: ['{p} + {i} interest', '{p} + {i} ब्याज'],
  gotMoney: ['Record a payment', 'भुगतान दर्ज करें'], edit: ['Edit', 'बदलें'], del: ['Delete', 'हटाएं'], delSure: ['Delete this bill? This can’t be undone.', 'यह बिल हटाएं? इसे वापस नहीं ला सकते।'], delBuyer: ['Delete this buyer and all their bills? This can’t be undone.', 'यह खरीदार और इनके सारे बिल हटाएं? इसे वापस नहीं ला सकते।'], delBuyerB: ['Delete buyer', 'खरीदार हटाएं'],
  guessed: ['Delivery date came from the bill date. Check it.', 'डिलीवरी की तारीख बिल की तारीख से ली गई है। जांच लें।'], contested: ['Delivered before your Udyam registration. Courts disagree on whether interest applies.', 'यह उद्यम पंजीकरण से पहले का है। ब्याज लगेगा या नहीं, इस पर अदालतों की राय अलग है।'], capped: ['You agreed {n} days. The law counts 45.', 'आपने {n} दिन तय किए थे। कानून 45 गिनता है।'],
  paidOn: ['{x} received on {d}', '{d} को {x} मिले'], history: ['Sent so far', 'अब तक भेजा गया'], undo: ['Remove', 'हटाएं'],
  buyerName: ['Buyer', 'खरीदार'], phone: ['WhatsApp number', 'WhatsApp नंबर'], address: ['Address', 'पता'], gstin: ['GSTIN', 'GSTIN'], optional: ['optional', 'ज़रूरी नहीं'],
  editBuyer: ['Edit buyer', 'खरीदार की जानकारी बदलें'], payAmount: ['Amount received', 'मिली रकम'], payDate: ['Received on', 'कब मिली'],
  q1: ['What do you do?', 'आप क्या करते हैं?'], q1a: ['Make goods', 'सामान बनाते हैं'], q1b: ['Provide a service', 'सेवा देते हैं'], q1c: ['Buy and resell', 'खरीदकर बेचते हैं'],
  q2: ['Size on your Udyam certificate', 'उद्यम प्रमाणपत्र पर आकार'], q2a: ['Micro', 'सूक्ष्म'], q2b: ['Small', 'लघु'], q2c: ['Medium or bigger', 'मध्यम या बड़ा'],
  udyam: ['Udyam number', 'उद्यम नंबर'], udyamDate: ['Udyam registration date', 'उद्यम पंजीकरण की तारीख'], myName: ['Business name', 'व्यवसाय का नाम'], city: ['City', 'शहर'], upi: ['UPI ID for payments', 'भुगतान के लिए UPI ID'],
  backup: ['Save a backup file', 'बैकअप फ़ाइल सेव करें'], restore: ['Restore from a backup', 'बैकअप से वापस लाएं'], restoreSure: ['Replace everything in your book with this backup?', 'खाते की सारी जानकारी इस बैकअप से बदल दें?'], restoreBad: ['That is not a Paisa Aaya backup file.', 'यह पैसा आया की बैकअप फ़ाइल नहीं है।'],
  e_need: ['Please fill this in.', 'कृपया इसे भरें।'], e_amount: ['Enter an amount above zero.', 'शून्य से ज़्यादा रकम भरें।'], e_date: ['Enter a real date.', 'सही तारीख भरें।'], e_future: ['This date is in the future.', 'यह तारीख अभी आई नहीं है।'], e_old: ['This is from before February 2023. Old claims can expire, so talk to a lawyer first.', 'यह फ़रवरी 2023 से पहले का है। पुराने दावे खत्म हो सकते हैं, इसलिए पहले वकील से बात करें।'],
  e_udyam: ['It looks like UDYAM-UP-43-0000000.', 'यह UDYAM-UP-43-0000000 जैसा होता है।'], e_phone: ['Enter a 10-digit number.', '10 अंकों का नंबर भरें।'], e_dup: ['This bill number is already saved for this buyer.', 'इस खरीदार का यह बिल नंबर पहले से सेव है।'], e_before: ['This is before the goods were delivered.', 'यह तारीख माल देने से पहले की है।'], e_save: ['This browser would not save your book. Check that storage is allowed and not full.', 'ब्राउज़र ने खाता सेव नहीं किया। देखें कि स्टोरेज की अनुमति है और जगह खाली है।'],
  impDone: ['Bills added: {n}', 'जोड़े गए बिल: {n}'], impDup: ['Already in your book: {n}', 'पहले से खाते में: {n}'], impSkip: ['Not added:', 'नहीं जोड़े गए:'], impRow: ['Row {n}, {b}: {w}', 'पंक्ति {n}, {b}: {w}'],
  impColumns: ['I couldn’t find the columns. The file needs a buyer name, a date and an amount, with headings.', 'कॉलम नहीं मिले। फ़ाइल में शीर्षक के साथ खरीदार का नाम, तारीख और रकम होनी चाहिए।'], w_amount: ['no amount owed', 'बकाया रकम नहीं'], w_date: ['date not understood', 'तारीख समझ नहीं आई'], w_future: ['date is in the future', 'तारीख अभी आई नहीं'], w_old: ['older than February 2023', 'फ़रवरी 2023 से पुराना'],
  impHint: ['In Tally: Display, Statements of Accounts, Outstandings, Receivables, then export as CSV. In Excel: Save As, CSV.', 'Tally में: Display, Statements of Accounts, Outstandings, Receivables, फिर CSV में एक्सपोर्ट करें। Excel में: Save As, CSV।'],

  // reminders, in the Android app
  r_late: ['The time to pay is over. You can send a reminder.', 'भुगतान का समय निकल गया। अब याद दिला सकते हैं।'], r_next: ['Next step: {s}', 'अगला कदम: {s}'],

  // download page
  getApp: ['Get the app', 'ऐप लें'],
  d_web: ['Use it in the browser', 'ब्राउज़र में चलाएं'],
  d_title: ['Remembers who owes you. Reminds you to ask.', 'किसने पैसा नहीं दिया, याद रखता है। कब मांगना है, बताता है।'],
  d_lead: ['Paisa Aaya for Android. Say one line about a bill, and it works out the interest and drafts the WhatsApp message.', 'Android के लिए पैसा आया। बिल के बारे में एक लाइन बोलिए। ब्याज का हिसाब और WhatsApp संदेश तैयार।'],
  d_get: ['Download for Android', 'Android के लिए डाउनलोड करें'],
  d_facts: ['Free. {mb} MB. Android 8 or newer. Version {v}.', 'मुफ़्त। {mb} MB। Android 8 या नया। वर्ज़न {v}।'],
  d_iphone: ['On an iPhone, use it in the browser instead.', 'iPhone पर इसे ब्राउज़र में चलाएं।'], d_desk: ['You’re on a computer. Scan the code below with your phone.', 'आप कंप्यूटर पर हैं। नीचे दिया कोड फ़ोन से स्कैन करें।'],
  d_alt1: ['The app showing one buyer, the amount owed and a ready message', 'ऐप में एक खरीदार, बकाया रकम और तैयार संदेश'], d_alt2: ['A phone notification saying it is time for the next step', 'फ़ोन पर सूचना कि अगले कदम का समय आ गया है'],
  d_how: ['How to install it', 'कैसे इंस्टॉल करें'],
  d_1: ['Tap Download', 'डाउनलोड दबाएं'], d_1p: ['If your browser asks whether to keep the file, choose to keep it.', 'ब्राउज़र पूछे कि फ़ाइल रखनी है या नहीं, तो रखने का विकल्प चुनें।'],
  d_2: ['Open the file', 'फ़ाइल खोलें'], d_2p: ['The first time, Android asks you to allow installs from your browser. You can turn that off again afterwards.', 'पहली बार Android आपके ब्राउज़र से ऐप इंस्टॉल करने की अनुमति मांगेगा। बाद में इसे फिर बंद कर सकते हैं।'],
  d_3: ['Tap Install', 'इंस्टॉल दबाएं'], d_3p: ['Open Paisa Aaya and add your first late bill.', 'पैसा आया खोलें और पहला बकाया बिल जोड़ें।'],
  d_warn: ['This app is not on the Play Store yet, so your phone will show a warning, and some phones may add extra steps. Install it only from this page. If your phone won’t allow it, the browser version does everything except reminders.', 'यह ऐप अभी Play Store पर नहीं है, इसलिए फ़ोन चेतावनी दिखाएगा और कुछ फ़ोन में ज़्यादा कदम हो सकते हैं। इसे सिर्फ़ इसी पेज से इंस्टॉल करें। फ़ोन अनुमति न दे, तो ब्राउज़र वाला वर्ज़न याद दिलाने के अलावा सब कुछ करता है।'],
  d_safe: ['Your bills stay on your phone', 'आपके बिल आपके फ़ोन में रहते हैं'],
  d_safeP: ['The app does not ask for internet permission, so Android itself stops it from sending your bills anywhere. There is no sign-up, no ads and no tracking. Only the Speak button uses another service: your phone’s own speech typing.', 'यह ऐप इंटरनेट की अनुमति मांगता ही नहीं, इसलिए Android खुद इसे आपके बिल कहीं भेजने से रोकता है। न साइन-अप, न विज्ञापन, न निगरानी। सिर्फ़ “बोलें” बटन दूसरी सेवा इस्तेमाल करता है: आपके फ़ोन की अपनी आवाज़ टाइपिंग।'],
  d_safeP2: ['That also means nobody else has a copy. Save a backup file now and then, from My business.', 'इसका मतलब यह भी है कि किसी और के पास कॉपी नहीं है। “मेरा व्यवसाय” से समय-समय पर बैकअप फ़ाइल सेव करें।'],
  d_scan: ['On a computer?', 'कंप्यूटर पर हैं?'], d_scanP: ['Scan this with your phone’s camera to open this page there.', 'फ़ोन के कैमरे से इसे स्कैन करें, यह पेज फ़ोन पर खुल जाएगा।'], d_qrAlt: ['QR code for this page', 'इस पेज का QR कोड'],
  d_check: ['For careful people: check the file', 'सावधान लोगों के लिए: फ़ाइल जांचें'], d_checkP: ['The SHA-256 fingerprint of paisa-aaya.apk is:', 'paisa-aaya.apk का SHA-256 फ़िंगरप्रिंट:'], d_source: ['Read the source code', 'सोर्स कोड पढ़ें'],

  // claim file
  proof: ['Papers to attach', 'साथ लगाने वाले कागज़'], proofP: ['Tick what you have. The file lists what is still missing.', 'जो आपके पास है उस पर निशान लगाएं। फ़ाइल में बाकी की सूची रहेगी।'],
  print: ['Print or save as PDF', 'प्रिंट करें या PDF सेव करें'], openOdr: ['Open the MSME ODR portal', 'MSME ODR पोर्टल खोलें'],
};
export const PROOF = {
  udyam: ['Udyam certificate', 'उद्यम प्रमाणपत्र'], bills: ['Copies of every bill', 'हर बिल की कॉपी'], order: ['Purchase order, or messages placing the order', 'खरीद आदेश, या ऑर्डर वाले संदेश'],
  delivery: ['Signed delivery challan, e-way bill or proof the work was done', 'हस्ताक्षरित डिलीवरी चालान, ई-वे बिल या काम पूरा होने का सबूत'], asked: ['Messages asking for payment', 'भुगतान मांगने वाले संदेश'], ledger: ['Ledger and bank statement showing what was paid', 'खाता बही और बैंक स्टेटमेंट, जिसमें मिला भुगतान दिखे'],
};

// The Android app keeps bills on the phone, not in a browser.
const PHONE = {
  micNote: ['Speaking uses your phone’s speech service, which may send the sound to its maker. Typing stays on this phone.', 'बोलने पर आपके फ़ोन की आवाज़ सेवा चलती है, जो आवाज़ अपनी कंपनी को भेज सकती है। लिखा हुआ इसी फ़ोन पर रहता है।'],
  privP: ['No sign-up. No server. Your bills stay on this phone, and the app has no permission to use the internet. Deleting the app deletes them, so keep a backup file.', 'न साइन-अप, न सर्वर। बिल इसी फ़ोन में रहते हैं, और इस ऐप को इंटरनेट की अनुमति ही नहीं है। ऐप हटाने पर बिल भी मिट जाएंगे, इसलिए बैकअप फ़ाइल रखें।'],
  e_save: ['Your phone would not save your book. Check that it has free space.', 'फ़ोन ने खाता सेव नहीं किया। देखें कि फ़ोन में जगह खाली है।'],
};
if (globalThis.phone) Object.assign(W, PHONE);

const at = () => (lang() === 'hi' ? 1 : 0);
let current;
export function lang() {
  if (!current) {
    let saved = null;
    try { saved = localStorage.getItem('paisaaaya.lang'); } catch { /* storage is off */ }
    current = saved === 'hi' || saved === 'en' ? saved : globalThis.navigator?.language?.startsWith('hi') ? 'hi' : 'en';
  }
  return current;
}
export function setLang(next) {
  current = next;
  try { localStorage.setItem('paisaaaya.lang', next); } catch { /* storage is off */ }
}
export function t(key, values = {}) {
  if (!W[key]) throw new Error(`No words for ${key}`);
  return W[key][at()].replace(/\{(\w+)\}/g, (_, k) => values[k]);
}
export const proofWords = (k, i = at()) => PROOF[k][i];
export const d = (iso) => showDate(iso, lang());
export const today = () => todayIso();
export const allWords = W, phoneWords = PHONE;
