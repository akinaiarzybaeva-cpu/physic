/* Төлөм баракчасы (#payment): катталгандан кийинки эки кадам — 1) QR аркылуу төлөө, 2) чекти WhatsApp'ка жөнөтүү —
   жана төлөмдүн абалы. Уруксат күткөн окуучу бул бетти төлөм токени менен ачат (services/paymentService.js), кирген колдонуучу — сессиясы менен.
   «Чекти жөнөттүм» сайтты ачпайт: төлөмдү администратор гана тастыктайт (сервер текшерет). */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { AppError } from '../core/api.js';
import { esc } from '../core/ui.js';
import { getUser, restore } from '../core/account.js';
import { money, tariffCards, tariffName } from '../core/tariffs.js';
import * as payApi from '../services/paymentService.js';
import '../styles/payment.css';

const STEPS = ['awaiting', 'receipt_sent', 'reviewing', 'confirmed'];
const STATUS = () => ({
  awaiting: t('Төлөм күтүлүүдө'),
  receipt_sent: t('Чек жөнөтүлдү'),
  reviewing: t('Төлөм текшерилүүдө'),
  confirmed: t('Төлөм тастыкталды'),
  rejected: t('Төлөм четке кагылды'),
});
const OPEN = ['awaiting', 'receipt_sent', 'rejected'];
export const NEW_FLAG = 'fizoyun-pay-new';

/** Абалдын белгиси (кабинетте жана админде да колдонулат). */
export const payBadge = (status) => `<span class="pbadge ${status}">${STATUS()[status] ?? esc(status)}</span>`;

/** WhatsApp билдирүүсү: колдонуучу аны өзү жөнөтүп, чектин сүрөтүн тиркейт. */
function waLink(number, { user, payment, currency }) {
  const text = [
    t('Саламатсызбы! Мен сайтка катталуу үчүн төлөм жүргүздүм.'), '',
    `${t('Аты-жөнүм')}: ${`${user.first_name} ${user.last_name}`.trim()}`,
    `Email: ${user.email}`,
    `${t('Тариф')}: ${tariffName(payment.tariff)}`,
    `${t('Сумма')}: ${payment.amount} ${currency}`, '',
    t('Төлөмдүн чегин жөнөтүп жатам.'),
  ].join('\n');
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function mountPayment(root) {
  let d = null; // { payment, user, settings }
  let paid = false; // ушул бетте QR терезесинде «Төлөдүм» басылдыбы

  async function open() {
    root.innerHTML = `<section class="sec pay"><p class="sub">${t('Жүктөлүүдө…')}</p></section>`;
    const box = root.querySelector('.pay');
    await restore();
    if (!payApi.canUse()) {
      box.innerHTML = `<h1 class="ltitle">${t('Төлөм')}</h1><p>${t('Төлөм баракчасын ачуу үчүн катталганда жазган email жана паролуңуз менен кириңиз.')}</p><a class="btn y" href="#login">${t('Кирүү')}</a> <a class="btn" href="#register">${t('Катталуу')}</a>`;
      return;
    }
    try { d = await payApi.me(); } catch (e) {
      const err = AppError.from(e);
      if (['session_expired', 'need_login'].includes(err.code)) payApi.setPayToken(null);
      box.innerHTML = `<h1 class="ltitle">${t('Төлөм')}</h1><p class="fb show b">${err.message}</p><a class="btn y" href="#login">${t('Кирүү')}</a>`;
      return;
    }
    if (d.user.status === 'approved' && getUser() === null) payApi.setPayToken(null); // эми кадимки кирүү иштейт
    paint();
  }

  function paint() {
    const box = root.querySelector('.pay');
    const { payment: p, user: u, settings: s } = d;
    let isNew = false;
    try { isNew = !!sessionStorage.getItem(NEW_FLAG); sessionStorage.removeItem(NEW_FLAG); } catch (e) { /* жеке режим */ }
    const head = `<h1 class="ltitle">${icon('Wallet', 30)} ${t('Төлөм')}</h1>${isNew ? `<div class="done-box" role="status"><p>${icon('CircleCheck', 22)} ${t('Сиздин катталуу өтүнмөңүз кабыл алынды. Сайтка кирүү мүмкүнчүлүгүн алуу үчүн төлөм жүргүзүңүз.')}</p></div>` : ''}`;
    if (!p) {
      box.innerHTML = `${head}<p>${u.status === 'approved' ? t('Аккаунтуңуз ачык, төлөм талап кылынбайт.') : t('Төлөм табылган жок.')}</p><a class="btn" href="#account">${t('Кабинет')}</a>`;
      return;
    }
    const at = p.status === 'rejected' ? 1 : STEPS.indexOf(p.status);
    const stepper = `<ol class="psteps">${STEPS.map((x, i) => `<li class="${i < at || p.status === 'confirmed' ? 'pdone' : i === at ? 'pnow' : ''}">${STATUS()[x]}</li>`).join('')}</ol>`;
    const who = `<p class="sub">${esc(`${u.first_name} ${u.last_name}`.trim())} · ${esc(u.email)} · ${t('Тариф')}: <b>${tariffName(p.tariff)}</b> · ${t('Сумма')}: <b>${money(p.amount, p.currency)}</b></p>`;

    if (p.status === 'confirmed') {
      box.innerHTML = `${head}${stepper}<div class="pstate ok">${icon('CircleCheck', 28)}<div><h2>${t('Төлөм тастыкталды!')}</h2><p>${t('Аккаунтуңуз ачылды. Тандалган тарифтин мүмкүнчүлүктөрү иштейт.')}</p></div></div>${who}
${getUser() ? `<a class="btn y" href="#account">${t('Кабинет')}</a>` : `<a class="btn y" href="#login">${t('Сайтка кирүү')}</a>`}`;
      return;
    }
    if (!OPEN.includes(p.status)) { // reviewing
      box.innerHTML = `${head}${stepper}<div class="pstate">${icon('Timer', 28)}<div><h2>${STATUS()[p.status]}</h2><p>${t('Администратор чекти текшерип жатат. Тастыкталгандан кийин ушул email жана пароль менен кире аласыз.')}</p></div></div>${who}`;
      return;
    }
    const sent = p.status === 'receipt_sent';
    const showWa = paid || sent;
    box.innerHTML = `${head}${stepper}
${p.status === 'rejected' ? `<div class="pstate bad">${icon('CircleAlert', 28)}<div><h2>${t('Төлөм четке кагылды')}</h2><p>${p.reason ? `${t('Себеби')}: ${esc(p.reason)}` : t('Себеби көрсөтүлгөн жок.')}</p><p>${t('Төлөмдү кайра жүргүзүп, чекти дагы бир жолу жөнөтүңүз же администратор менен байланышыңыз.')}</p></div></div>` : ''}
${sent ? `<div class="pstate">${icon('Timer', 28)}<div><h2>${t('Чек жөнөтүлдү')}</h2><p>${t('Администратор чекти текшергенден кийин аккаунтуңуз ачылат. Чекти жөнөтө элек болсоңуз, WhatsApp баскычын кайра басыңыз.')}</p></div></div>` : ''}
${who}
<h2 class="ph">${t('Тариф')}</h2><form data-ref="tariff">${tariffCards(s.tariffs, s.currency, p.tariff)}</form><div class="fb" role="alert" data-ref="fb"></div>
<div class="pstep"><span class="pnum">1</span><div><h2>${t('Төлөм жүргүзүү')}</h2><p class="sub">${t('QR кодду банк тиркемеси менен сканерлеп төлөңүз.')}</p>
<button class="btn y big" data-ref="pay">${icon('QrCode', 22)} ${t('Төлөм жүргүзүү')}</button></div></div>
<div class="pstep${showWa ? '' : ' off'}"><span class="pnum">2</span><div><h2>${t('WhatsApp аркылуу чек жөнөтүү')}</h2><p class="sub">${showWa ? t('WhatsApp ачылат, даяр билдирүү жазылып турат. Чектин сүрөтүн же скриншотун тиркеп жөнөтүңүз.') : t('Адегенде төлөм жүргүзүңүз — бул баскыч ошондо чыгат.')}</p>
${showWa ? (s.whatsapp ? `<a class="btn wa big" data-ref="wa" href="${esc(waLink(s.whatsapp, { ...d, currency: s.currency }))}" target="_blank" rel="noopener noreferrer">${icon('MessageCircle', 22)} ${t('WhatsApp аркылуу чек жөнөтүү')}</a>` : `<p class="fb show b">${t('Администратор WhatsApp номерин азырынча койгон эмес.')}</p>`) : ''}</div></div>
<dialog class="qrdlg" data-ref="dlg" aria-label="${t('Төлөм жүргүзүү')}"></dialog>`;
    wire();
  }

  function wire() {
    const box = root.querySelector('.pay');
    const ref = (n) => box.querySelector(`[data-ref="${n}"]`);
    const { settings: s } = d;
    const fb = ref('fb');
    ref('tariff').onchange = async (e) => {
      fb.className = 'fb';
      try { d = await payApi.setTariff(e.target.value); paint(); } catch (x) { fb.className = 'fb show b'; fb.textContent = AppError.from(x).message; paint(); }
    };
    ref('pay').onclick = () => {
      const dlg = ref('dlg');
      const p = d.payment;
      const src = s.qr ? payApi.qrUrl(s.qr) : payApi.DEFAULT_QR;
      dlg.innerHTML = `<div class="qrbox"><button class="qrx" data-close aria-label="${t('Жабуу')}">✕</button><h2>${t('Төлөм жүргүзүү')}</h2>
<p class="qrsum">${t('Сумма')}: <b>${money(p.amount, s.currency)}</b> · ${t('Тариф')}: ${tariffName(p.tariff)}</p>
${src ? `<button class="qrimg" data-zoom aria-label="${t('Чоңойтуу')}"><img src="${esc(src)}" alt="${t('Төлөм үчүн QR код')}"></button><p class="sub small">${t('Чоңойтуу үчүн QR кодду басыңыз.')}</p>
<a class="btn" href="${esc(src)}" download="fizoyun-qr.png">${icon('Download', 18)} ${t('QR кодду сактоо')}</a>` : ''}
${s.message ? `<div class="qrmsg">${esc(s.message).replace(/\n/g, '<br>')}</div>` : ''}
<ol class="llist"><li>${t('Банк тиркемеңизди ачып, «QR менен төлөө» бөлүмүнө өтүңүз.')}</li><li>${t('QR кодду сканерлеңиз же сакталган сүрөттү тиркемеден тандаңыз.')}</li><li>${t('Сумманы текшерип төлөңүз жана чектин скриншотун сактап алыңыз.')}</li></ol>
<button class="btn y" data-paid>${t('Төлөдүм — кийинки кадам')} →</button></div>`;
      dlg.showModal();
      dlg.onclick = (e) => {
        if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
        else if (e.target.closest('[data-zoom]')) dlg.querySelector('.qrimg').classList.toggle('big');
        else if (e.target.closest('[data-paid]')) { dlg.close(); paid = true; paint(); root.querySelector('[data-ref="wa"]')?.focus(); }
      };
    };
    const wa = ref('wa');
    if (wa) {
      wa.onclick = async () => {
        // Шилтеме жаңы өтмөктө ачылат; абалды серверге белгилейбиз
        try { d = await payApi.receiptSent(); } catch (x) { fb.className = 'fb show b'; fb.textContent = AppError.from(x).message; return; }
        setTimeout(paint, 300);
      };
    }
  }

  open();
  return open;
}
