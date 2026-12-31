// The three messages, in English, Hindi and Hinglish. Each is a draft the supplier can change before sending.
import { GAP } from './book.js';
import { addDays, rupees, showDate } from './dates.js';

const list = (late, lang) => late.map(({ bill, principal, lastDay }) => {
  const no = bill.number || showDate(bill.accepted, lang === 'hi' ? 'hi' : 'en');
  const by = showDate(lastDay, lang === 'hi' ? 'hi' : 'en');
  return { en: `• Bill ${no}: ${rupees(principal)}, was due by ${by}`, hi: `• बिल ${no}: ${rupees(principal)}, ${by} तक देना था`, mix: `• Bill ${no}: ${rupees(principal)}, ${by} tak dena tha` }[lang];
}).join('\n');

const pay = (upi, lang) => (upi ? { en: `UPI: ${upi}\n\n`, hi: `UPI: ${upi}\n\n`, mix: `UPI: ${upi}\n\n` }[lang] : '');

/** step: reminder, firm or notice. The law is mentioned only when it covers the supplier. */
export function message(step, lang, { buyer, sums, profile, today, letGo = false }) {
  const by = showDate(addDays(today, GAP), lang === 'hi' ? 'hi' : 'en');
  const bills = list(sums.late, lang);
  const sum = rupees(sums.latePrincipal);
  const interest = rupees(sums.late.reduce((n, b) => n + b.interest, 0));
  const all = rupees(sums.late.reduce((n, b) => n + b.total, 0));
  const me = profile.name || '';
  const law = sums.covered;
  const end = { en: `${pay(profile.upi, lang)}Thank you,\n${me}`, hi: `${pay(profile.upi, lang)}धन्यवाद,\n${me}`, mix: `${pay(profile.upi, lang)}Dhanyavaad,\n${me}` }[lang].trimEnd();

  const M = {
    reminder: {
      en: `Hello ${buyer.name},\n\nThis is a reminder that ${sum} is still to be paid:\n${bills}\n\nCould you tell me which day you will be paying? If you have already paid, please send me the details.\n\n${end}`,
      hi: `नमस्ते ${buyer.name} जी,\n\nयाद दिलाना था कि ${sum} का भुगतान अभी बाकी है:\n${bills}\n\nकृपया बताएं कि भुगतान किस दिन होगा। अगर कर चुके हैं, तो उसकी जानकारी भेज दें।\n\n${end}`,
      mix: `Namaste ${buyer.name} ji,\n\nYaad dilana tha ki ${sum} ka payment abhi baaki hai:\n${bills}\n\nPlease bataiye payment kis din hoga. Agar kar chuke hain, toh details bhej dijiye.\n\n${end}`,
    },
    firm: {
      en: `Hello ${buyer.name},\n\n${sum} is now overdue:\n${bills}\n\n${law ? `We are a registered micro or small enterprise. Under section 16 of the MSMED Act, 2006, late payment carries compound interest at three times the RBI bank rate. That is ${interest} up to today, so ${all} in total.\n\nA payment to us that is late under this Act can also be deducted from your taxable income only once it is actually paid.\n\n` : ''}Please pay by ${by}.${law && letGo ? ` If the full ${sum} reaches us by then, we will not ask for the interest.` : ''}\n\n${end}`,
      hi: `नमस्ते ${buyer.name} जी,\n\n${sum} का भुगतान समय पर नहीं हुआ है:\n${bills}\n\n${law ? `हम एक पंजीकृत सूक्ष्म या लघु उद्यम हैं। एमएसएमईडी अधिनियम, 2006 की धारा 16 के अनुसार देर से भुगतान पर आरबीआई बैंक दर का तीन गुना चक्रवृद्धि ब्याज लगता है। आज तक यह ${interest} है, यानी कुल ${all}।\n\nइस कानून की समय सीमा के बाद बकाया रकम आयकर में खर्च के रूप में तभी घटाई जा सकती है जब भुगतान सच में हो जाए।\n\n` : ''}कृपया ${by} तक भुगतान करें।${law && letGo ? ` अगर पूरे ${sum} तब तक मिल जाते हैं, तो हम ब्याज नहीं मांगेंगे।` : ''}\n\n${end}`,
      mix: `Namaste ${buyer.name} ji,\n\n${sum} ka payment time par nahi hua hai:\n${bills}\n\n${law ? `Hum ek registered micro ya small enterprise hain. MSMED Act, 2006 ke section 16 ke hisaab se late payment par RBI bank rate ka teen guna compound interest lagta hai. Aaj tak yeh ${interest} hai, yaani total ${all}.\n\nIs kaanoon ki time limit ke baad baaki rakam income tax mein kharche ke roop mein tabhi ghatayi ja sakti hai jab payment sach mein ho jaye.\n\n` : ''}Please ${by} tak payment kar dijiye.${law && letGo ? ` Agar poore ${sum} tab tak mil jaate hain, toh hum interest nahi maangenge.` : ''}\n\n${end}`,
    },
    notice: {
      en: `Hello ${buyer.name},\n\nThis is our last request before we take this further. We have written to you before about ${sum}:\n${bills}\n\n${law ? `With interest under section 16 of the MSMED Act, 2006, the amount today is ${all}. It goes up every day.\n\nIf we are not paid by ${by}, we intend to file a claim with the Micro and Small Enterprises Facilitation Council.` : `If we are not paid by ${by}, we intend to take legal advice on recovering this amount.`}\n\nIf you dispute any bill, please reply in writing with the reason.\n\n${end}`,
      hi: `नमस्ते ${buyer.name} जी,\n\nआगे की कार्रवाई से पहले यह हमारा आखिरी अनुरोध है। हम ${sum} के बारे में आपको पहले भी लिख चुके हैं:\n${bills}\n\n${law ? `एमएसएमईडी अधिनियम, 2006 की धारा 16 के ब्याज के साथ आज की रकम ${all} है। यह हर दिन बढ़ रही है।\n\nअगर ${by} तक भुगतान नहीं हुआ, तो हम सूक्ष्म एवं लघु उद्यम सुविधा परिषद में दावा दाखिल करने का इरादा रखते हैं।` : `अगर ${by} तक भुगतान नहीं हुआ, तो हम यह रकम वसूलने के लिए कानूनी सलाह लेने का इरादा रखते हैं।`}\n\nअगर किसी बिल पर आपको आपत्ति है, तो कृपया कारण लिखकर भेजें।\n\n${end}`,
      mix: `Namaste ${buyer.name} ji,\n\nAage ki karyavahi se pehle yeh hamari aakhri request hai. Hum ${sum} ke baare mein aapko pehle bhi likh chuke hain:\n${bills}\n\n${law ? `MSMED Act, 2006 ke section 16 ke interest ke saath aaj ki rakam ${all} hai. Yeh har din badh rahi hai.\n\nAgar ${by} tak payment nahi hua, toh hum Micro and Small Enterprises Facilitation Council mein claim file karne ka iraada rakhte hain.` : `Agar ${by} tak payment nahi hua, toh hum yeh rakam vasoolne ke liye legal advice lene ka iraada rakhte hain.`}\n\nAgar kisi bill par aapko aapatti hai, toh please kaaran likhkar bhejiye.\n\n${end}`,
    },
  };
  return M[step][lang];
}
