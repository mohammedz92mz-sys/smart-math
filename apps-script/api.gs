/**
 * SMART MATH · واجهة الموقع على GitHub
 * ألصق هذا الملف كملف جديد في مشروع Apps Script «SMART MATH - الموقع» (زر + ثم Script)،
 * ثم انشر نسخة جديدة: Deploy ← Manage deployments ← تعديل ← Version: New version ← Deploy.
 * لا يغيّر شيئًا في الموقع الحالي على Apps Script؛ يضيف فقط طريقًا يتصل منه موقع GitHub بنفس الدوال.
 */
const API_FNS_ = {
  getData: getData,
  getStats: getStats,
  sendQuestion: sendQuestion,
  getForum: getForum,
  getForumImage: getForumImage,
  addForumPost: addForumPost,
  addForumReply: addForumReply,
  likeForumPost: likeForumPost,
  reportForum: reportForum,
  submitBonus: submitBonus
};

function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = API_FNS_[String(req.fn || '')];
    if (!fn) throw new Error('unknown function');
    const args = Array.isArray(req.args) ? req.args.slice(0, 3) : [];
    // موقع GitHub لا يمرّ بـ doGet، فنعدّ الزيارة عند طلب الإحصائيات (مرة لكل فتح للصفحة).
    if (req.fn === 'getStats') { try { countVisit_(); } catch (err) {} }
    out = {ok: true, result: fn.apply(null, args)};
  } catch (err) {
    out = {ok: false, error: 'تعذّر الطلب.'};
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ================= مهمة البونس +1 ================= */
const BONUS_SHEET_ = 'البونس';

/** يسجّل للطالب +1 على سؤال أنجزه: التاريخ والوقت، الاسم، الصف، السؤال، العلامة. */
function submitBonus(d) {
  d = d || {};
  if (String(d.w || '')) return {ok: true};
  const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  const safe = v => (/^[=+\-@]/.test(v) ? "'" + v : v);
  const name = clip(d.n, 60), cls = clip(d.c, 20), q = clip(d.q, 140);
  if (name.length < 2 || !q) return {ok: false, error: 'اكتب اسمك أولاً.'};
  const c = CacheService.getScriptCache(), k = 'bonus_min', m = Number(c.get(k) || 0);
  if (m >= 30) return {ok: false, error: 'طلبات كثيرة الآن. جرّب بعد دقيقة.'};
  c.put(k, String(m + 1), 60);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    let sh = ss.getSheetByName(BONUS_SHEET_);
    if (!sh) {
      sh = ss.insertSheet(BONUS_SHEET_);
      sh.appendRow(['التاريخ والوقت', 'الاسم', 'الصف', 'السؤال', 'العلامة']);
      sh.setFrozenRows(1); sh.setRightToLeft(true);
    }
    const key = (name + '|' + q).toLowerCase();
    const last = sh.getLastRow();
    if (last > 1) {
      const rows = sh.getRange(2, 2, last - 1, 3).getDisplayValues();
      if (rows.some(r => (String(r[0]).trim() + '|' + String(r[2]).trim()).toLowerCase() === key))
        return {ok: false, error: 'سجّلت البونس على هذا السؤال من قبل.'};
    }
    sh.appendRow([new Date(), safe(name), safe(cls), safe(q), '+1']);
    sh.getRange(sh.getLastRow(), 1).setNumberFormat('yyyy-mm-dd hh:mm');
    sh.getRange(sh.getLastRow(), 5).setNumberFormat('@').setValue('+1');
  } finally { lock.releaseLock(); }
  return {ok: true};
}
