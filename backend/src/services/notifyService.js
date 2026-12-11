/* Telegram билдирүүлөрү (милдеттүү эмес). Жөндөөлөр: TELEGRAM_BOT_TOKEN (@BotFather берет) жана
   TELEGRAM_ADMIN_CHAT_ID (админдин же админдер тобунун chat id'си). Жок болсо, эч нерсе жөнөтүлбөйт.
   Колдонуучуга: анын users.telegram_chat_id талаасы толтурулган болсо гана (бот аны колдонуучу ботко жазганда сактай алат).
   Билдирүү жөнөтүлбөй калса да, негизги аракет (каттоо, уруксат) токтобойт — ката логго гана жазылат. */

export function createNotifier({ telegramToken, telegramAdminChat }, fetchImpl = globalThis.fetch) {
  const ready = !!telegramToken;
  async function send(chatId, text) {
    if (!ready || !chatId) return false;
    try {
      const r = await fetchImpl(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) console.error('Telegram:', r.status, (await r.text().catch(() => '')).slice(0, 200));
      return r.ok;
    } catch (e) {
      console.error('Telegram:', e.message);
      return false;
    }
  }
  const name = (u) => `${u.first_name} ${u.last_name}`.trim();
  return {
    ready,
    send,
    /** Админге: жаңы катталуу өтүнүчү. */
    newRequest: (u) => send(telegramAdminChat, `ФизОюн: жаңы катталуу өтүнүчү\n${name(u)}\n${u.email}${u.phone ? `\n${u.phone}` : ''}\nАдмин панелинен кабыл ал же четке как.`),
    /** Колдонуучуга (жана админге кошумча): өтүнүчтүн жыйынтыгы. */
    decision: async (u, status) => {
      const text = {
        approved: 'ФизОюн: өтүнүчүңүз кабыл алынды. Эми сайтка кире аласыз.',
        rejected: 'ФизОюн: тилекке каршы, өтүнүчүңүз четке кагылды.',
        blocked: 'ФизОюн: аккаунтуңуз администратор тарабынан бөгөттөлдү.',
        pending: 'ФизОюн: аккаунтуңуз кайра текшерүүгө жөнөтүлдү.',
      }[status];
      if (u.telegram_chat_id && text) await send(u.telegram_chat_id, text);
    },
  };
}
