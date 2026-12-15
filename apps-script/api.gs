/**
 * SMART MATH · واجهة الموقع على GitHub
 * ألصق هذا الملف كملف جديد في مشروع Apps Script «SMART MATH - الموقع» (زر + ثم Script)،
 * ثم انشر نسخة جديدة: Deploy ← Manage deployments ← تعديل ← Version: New version ← Deploy.
 * لا يغيّر شيئًا في الموقع الحالي على Apps Script؛ يضيف فقط طريقًا يتصل منه موقع GitHub بنفس الدوال.
 */
const API_FNS_ = {
  getData: getDataV2,
  getDataV2: getDataV2,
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

/* ================= أسئلة التحدّي بوقت محدد =================
 * في ورقة «الأسئلة»: العمود E «يفتح» والعمود F «يغلق» بصيغة 2026-12-13 15:00 (بتوقيت القدس)،
 * والعمود G «اسم التحدّي» (مثل: التحدي 2) يظهر على بطاقة التحدّي أعلى الموقع.
 * قبل الفتح: يظهر السؤال مقفلًا بلا رابط. أثناء الوقت: رابط السؤال فقط. بعد الإغلاق: يصير سؤالًا عاديًا مع الإرشاد والحل.
 */
function chalTime_(v) {
  if (v instanceof Date) return v.getTime();
  const s = String(v == null ? '' : v).trim().replace('T', ' ');
  if (!s) return 0;
  for (const f of ['yyyy-MM-dd HH:mm', 'yyyy-MM-dd H:mm', 'dd/MM/yyyy HH:mm', 'd/M/yyyy H:mm']) {
    try { const d = Utilities.parseDate(s, 'Asia/Jerusalem', f); if (d && !isNaN(d)) return d.getTime(); } catch (e) {}
  }
  return 0;
}

/** أسئلة الورقة مع أوقات التحدّي (تُخزَّن 30 ثانية). */
function questionRows_() {
  const c = CacheService.getScriptCache(), hit = c.get('qrows_v2');
  if (hit) return JSON.parse(hit);
  const clean = v => String(v == null ? '' : v).trim();
  const rows = SpreadsheetApp.openById(SHEET_ID).getSheetByName('الأسئلة').getDataRange().getValues().slice(1)
    .filter(r => TOPICS[clean(r[0])] && clean(r[1]))
    .map(r => ({topic: clean(r[0]), sec: TOPICS[clean(r[0])], t: clean(r[1]), q: clean(r[2]), g: clean(r[3]), op: chalTime_(r[4]), cl: chalTime_(r[5]), ch: clean(r[6])}));
  try { c.put('qrows_v2', JSON.stringify(rows), 30); } catch (e) {}
  return rows;
}

/** مثل getData، لكن يخفي روابط أسئلة التحدّي حسب الوقت، ويرسل وقت الخادم. */
function getDataV2() {
  const base = getData(), now = Date.now();
  base.q = questionRows_().map(r => {
    if (!r.op || !r.cl) return {sec: r.sec, t: r.t, q: r.q, g: r.g};
    const st = now < r.op ? 'soon' : (now < r.cl ? 'live' : 'over');
    return {sec: r.sec, t: r.t, op: r.op, cl: r.cl, st: st, ch: r.ch, q: st === 'soon' ? '' : r.q, g: st === 'over' ? r.g : ''};
  });
  base.now = now;
  try { base.honorBoard = honorBoard_(); } catch (e) { base.honorBoard = null; }
  return base;
}

/** نافذة التحدّي لسؤال بالاسم «الموضوع - العنوان» (أو null إن لم يكن تحدّيًا). */
function chalWindow_(q) {
  const r = questionRows_().find(x => (x.topic + ' - ' + x.t) === q);
  return r && r.op && r.cl ? r : null;
}

/* ================= مهمة البونس +1 ================= */
const BONUS_SHEET_ = 'البونس';
const BONUS_FOLDER_ = '1nngeM-FGEIcZL1ro3t9zhsVWBBfwcjF4'; // مجلد «SMART MATH - صور حلول البونس (خاص)» في درايف

/** يسجّل للطالب +1 على سؤال أنجزه مع صورة الحل: التاريخ والوقت، الاسم، الصف، السؤال، العلامة، صورة الحل. */
function submitBonus(d) {
  d = d || {};
  if (String(d.w || '')) return {ok: true};
  const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  const safe = v => (/^[=+\-@]/.test(v) ? "'" + v : v);
  const name = clip(d.n, 60), cls = clip(d.c, 20), q = clip(d.q, 140), email = clip(d.e, 100).toLowerCase();
  if (name.length < 2 || !q) return {ok: false, error: 'اكتب اسمك أولاً.'};
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(d.img || ''));
  if (!m) return {ok: false, error: 'أضف صورة لحلّك أولاً.'};
  if (m[1].length > 2000000) return {ok: false, error: 'الصورة كبيرة جدًا. جرّب صورة أخرى.'};
  const c = CacheService.getScriptCache(), k = 'bonus_min', n = Number(c.get(k) || 0);
  if (n >= 20) return {ok: false, error: 'طلبات كثيرة الآن. جرّب بعد دقيقة.'};
  const win = chalWindow_(q), now = Date.now();
  if (win && now < win.op) return {ok: false, error: 'لم يبدأ التحدّي بعد.'};
  if (win && now >= win.cl) return {ok: false, error: 'انتهى وقت التحدّي. حاول في التحدّي القادم!'};
  if (win && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return {ok: false, error: 'اكتب إيميلك بشكل صحيح.'};
  c.put(k, String(n + 1), 60);
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    let sh = ss.getSheetByName(BONUS_SHEET_);
    if (!sh) {
      sh = ss.insertSheet(BONUS_SHEET_);
      sh.appendRow(['التاريخ والوقت', 'الاسم', 'الصف', 'السؤال', 'العلامة', 'صورة الحل']);
      sh.setFrozenRows(1); sh.setRightToLeft(true);
    }
    if (!String(sh.getRange(1, 6).getValue())) sh.getRange(1, 6).setValue('صورة الحل');
    if (!String(sh.getRange(1, 7).getValue())) sh.getRange(1, 7).setValue('الإيميل');
    const key = (name + '|' + q).toLowerCase();
    const last = sh.getLastRow();
    let prev = 0;
    if (last > 1) {
      const rows = sh.getRange(2, 2, last - 1, 6).getDisplayValues();
      const ekey = email ? (email + '|' + q).toLowerCase() : '';
      prev = rows.filter(r => (String(r[0]).trim() + '|' + String(r[2]).trim()).toLowerCase() === key ||
        (ekey && (String(r[5]).trim() + '|' + String(r[2]).trim()).toLowerCase() === ekey)).length;
    }
    // كل سؤال (والتحدّي أيضًا): تسليم واحد وبونس واحد فقط.
    if (prev >= 1)
      return {ok: false, error: win ? 'سلّمت هذا التحدّي من قبل — مسموح تسليم واحد فقط.' : 'سجّلت البونس على هذا السؤال من قبل.'};
    const mark = '+1';
    const stamp = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyy-MM-dd_HH-mm');
    const blob = Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', (stamp + ' ' + name + ' - ' + q).replace(/[\\/:*?"<>|]/g, '-') + '.jpg');
    const file = DriveApp.getFolderById(BONUS_FOLDER_).createFile(blob);
    sh.appendRow([new Date(), safe(name), safe(cls), safe(q), mark, '', safe(email)]);
    const r = sh.getLastRow();
    sh.getRange(r, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    sh.getRange(r, 5).setNumberFormat('@').setValue(mark);
    sh.getRange(r, 6).setFormula('=HYPERLINK("' + file.getUrl() + '","📷 فتح صورة الحل")');
  } finally { lock.releaseLock(); }
  return {ok: true};
}


/* ================= لوحة الشرف — ملكة التحدّي =================
 * تبويب «لوحة الشرف»: عنوان التحدّي | المرتبة | اللقب | الاسم | الصف | سبب التميّز | عدد المشاركات | مفعّل (TRUE/FALSE)
 * يُعرض أحدث تحدّي مفعّل (آخر صف مفعّل في الورقة) بأفضل 3 مراتب.
 */
function honorBoard_() {
  const c = CacheService.getScriptCache(), hit = c.get('honor_v1');
  if (hit) return JSON.parse(hit) || null;
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName('لوحة الشرف');
  let out = null;
  if (sh && sh.getLastRow() > 1) {
    const clean = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues()
      .filter(r => (r[7] === true || String(r[7]).toUpperCase() === 'TRUE') && clean(r[0]) && clean(r[3]) && Number(r[1]) >= 1 && Number(r[1]) <= 3);
    if (rows.length) {
      const title = clean(rows[rows.length - 1][0]);
      const ws = rows.filter(r => clean(r[0]) === title).sort((a, b) => Number(a[1]) - Number(b[1])).slice(0, 3);
      out = {
        title: title,
        participantsCount: Number(ws[0][6]) || 0,
        winners: ws.map(r => ({rank: Number(r[1]), badge: clean(r[2]), name: clean(r[3]), why: clean(r[5])}))
      };
    }
  }
  try { c.put('honor_v1', JSON.stringify(out), 30); } catch (e) {}
  return out;
}
