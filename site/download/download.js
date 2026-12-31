import { $, h, show } from '../dom.js';
import { t, lang, setLang } from '../words.js';
import { APP } from './version.js';

const phone = navigator.userAgent;
function draw() {
  document.documentElement.lang = lang();
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-alt]')) el.alt = t(el.dataset.alt);
  $('lang').textContent = t('other');
  $('lang').lang = lang() === 'hi' ? 'en' : 'hi';
  document.title = `${t('d_get')}: ${t('brand')}`;
  $('facts').textContent = t('d_facts', { mb: APP.mb, v: APP.version });
  show($('other'), /iPhone|iPad/.test(phone) ? h('a', { href: '../' }, t('d_iphone')) : /Android/.test(phone) ? null : t('d_desk'));
}
$('get').href = APP.file;
$('notes').href = 'https://github.com/Swastik221/paisa-aaya';
$('sha').textContent = APP.sha256;
$('lang').onclick = () => { setLang(lang() === 'hi' ? 'en' : 'hi'); draw(); };
draw();
