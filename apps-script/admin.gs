/**
 * SMART MATH · لوحة المعلم
 * أضِف هذا كملف جديد باسم admin في مشروع «SMART MATH - الموقع» (بعد ملف api).
 * اسم المستخدم وكلمة المرور لا يُكتبان هنا: أضفهما من
 *   Project Settings ← Script properties:  TEACHER_USER  و  TEACHER_PASS
 * للتصحيح بالذكاء الاصطناعي (اختياري): GEMINI_KEY
 */
const ADM_FOLDER_NAME_ = 'SMART MATH - ملفات الموقع';
const ADM_TABS_ = {q: 'الأسئلة', ann: 'الإعلانات', cd: 'العد التنازلي', honor: 'لوحة الشرف',
  posts: 'المنتدى - المنشورات', replies: 'المنتدى - الردود', msgs: 'الرسائل', visits: 'الزيارات',
  subs: 'البونس', roster: 'الطلاب'};

function admSheet_(k, headers) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(ADM_TABS_[k]);
  if (!sh && headers) { sh = ss.insertSheet(ADM_TABS_[k]); sh.appendRow(headers); sh.setFrozenRows(1); sh.setRightToLeft(true); }
  if (!sh) throw new Error('لا يوجد تبويب ' + ADM_TABS_[k]);
  return sh;
}
function admRows_(k, width) {
  const sh = admSheet_(k), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, width).getDisplayValues().map((v, i) => ({row: i + 2, v: v}));
}
function admSafe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function admFlush_() { CacheService.getScriptCache().removeAll(['qrows_v2', 'honor_v1', 'adm_vis']); }
function admCheckRow_(sh, row, col, expect) {
  if (row < 2 || row > sh.getLastRow() || String(sh.getRange(row, col).getDisplayValue()) !== String(expect))
    throw new Error('تغيّرت البيانات في الجدول. حدّث الصفحة وحاول مرة أخرى.');
}

/* ---------- الزائر: إخفاء أسئلة وإظهارها لصف معيّن (العمودان H و I) ---------- */
function admVisibility_() {
  const c = CacheService.getScriptCache(), hit = c.get('adm_vis');
  if (hit) return JSON.parse(hit);
  const out = {};
  admRows_('q', 9).forEach(r => {
    const sec = TOPICS[r.v[0].trim()], cls = r.v[7].trim(), hid = r.v[8].trim().toUpperCase() === 'TRUE';
    if (sec && (cls || hid)) out[sec + '|' + r.v[1].trim()] = {cls: cls, hid: hid};
  });
  c.put('adm_vis', JSON.stringify(out), 30);
  return out;
}
function getDataV3_(opt) {
  const d = getDataV2(), vis = admVisibility_(), mine = String((opt && opt.cls) || '').trim();
  d.q = d.q.filter(x => {
    const v = vis[x.sec + '|' + x.t];
    return !v || (!v.hid && (!v.cls || v.cls.split(/[,،\s]+/).indexOf(mine) >= 0));
  });
  return d;
}

/* ---------- الدخول ---------- */
function admLogin_(d) {
  const p = PropertiesService.getScriptProperties(), c = CacheService.getScriptCache();
  const u = p.getProperty('TEACHER_USER'), w = p.getProperty('TEACHER_PASS');
  if (!u || !w) throw new Error('لم يُضبط اسم المستخدم وكلمة المرور في Script properties بعد.');
  const fails = Number(c.get('adm_fails') || 0);
  if (fails >= 60) throw new Error('محاولات كثيرة جدًا. جرّب بعد 15 دقيقة.');
  const h = s => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8));
  if (h(String(d.user || '').trim()) !== h(u.trim()) || h(d.pass || '') !== h(w)) {
    c.put('adm_fails', String(fails + 1), 900);
    Utilities.sleep(Math.min(fails * 400, 4000)); // تأخير تصاعدي بدل القفل الكامل
    throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة.');
  }
  const t = Utilities.getUuid() + Utilities.getUuid();
  c.put('adm_t_' + t, '1', 21600);
  return {token: t};
}

/* ---------- العمليات ---------- */
const ADM_OPS_ = {
  ping: () => ({ok: true}),
  logout: (d, t) => { CacheService.getScriptCache().remove('adm_t_' + t); return {}; },

  qList: () => admRows_('q', 9).filter(r => r.v[0] || r.v[1]),
  qSave: d => {
    const sh = admSheet_('q'), v = d.v.slice(0, 9).map(admSafe_);
    while (v.length < 9) v.push('');
    if (!TOPICS[d.v[0]] || !String(d.v[1]).trim()) throw new Error('اختر الموضوع واكتب عنوان السؤال.');
    if (admRows_('q', 2).some(r => r.row !== d.row && r.v[0].trim() === d.v[0] && r.v[1].trim() === String(d.v[1]).trim()))
      throw new Error('يوجد سؤال بنفس العنوان في هذا الموضوع.');
    if (!sh.getRange(1, 8).getValue()) sh.getRange(1, 8, 1, 2).setValues([['الصفوف (فارغ = الكل)', 'مخفي']]);
    let row = d.row;
    if (row) admCheckRow_(sh, row, 2, d.expect); else row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, 9).setNumberFormat('@').setValues([v]);
    admFlush_(); return {row: row};
  },
  qDelete: d => { const sh = admSheet_('q'); admCheckRow_(sh, d.row, 2, d.expect); sh.deleteRow(d.row); admFlush_(); return {}; },
  upload: d => {
    if (!d.b64 || d.b64.length > 20000000) throw new Error('الملف كبير جدًا (الحد 15MB).');
    const it = DriveApp.getFoldersByName(ADM_FOLDER_NAME_);
    const dir = it.hasNext() ? it.next() : DriveApp.createFolder(ADM_FOLDER_NAME_);
    const f = dir.createFile(Utilities.newBlob(Utilities.base64Decode(d.b64), d.mime || 'application/pdf', d.name));
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return {url: 'https://drive.google.com/file/d/' + f.getId() + '/view'};
  },

  tableGet: d => {
    const w = {ann: 5, cd: 6, honor: 8}[d.k]; if (!w) throw new Error('bad table');
    return admRows_(d.k, w).map(r => r.v).filter(v => v[0].trim());
  },
  tableSave: d => {
    const w = {ann: 5, cd: 6, honor: 8}[d.k]; if (!w) throw new Error('bad table');
    const sh = admSheet_(d.k), n = sh.getLastRow();
    const rows = d.rows.map(r => { const x = r.slice(0, w).map(admSafe_); while (x.length < w) x.push(''); return x; });
    if (n > 1) sh.getRange(2, 1, n - 1, w).clearContent();
    if (rows.length) sh.getRange(2, 1, rows.length, w).setValues(rows);
    admFlush_(); return {};
  },

  subsList: () => {
    const sh = admSheet_('subs'), n = sh.getLastRow();
    if (n < 2) return [];
    const f = sh.getRange(2, 6, n - 1, 1).getFormulas();
    return admRows_('subs', 10).map((r, i) => {
      const m = /\/d\/([\w-]+)/.exec(f[i][0] || '');
      return {row: r.row, at: r.v[0], name: r.v[1], cls: r.v[2], q: r.v[3], img: m ? m[1] : '', email: r.v[6], grade: r.v[7], notes: r.v[8], sent: r.v[9]};
    }).filter(x => x.name);
  },
  subImage: d => {
    const sh = admSheet_('subs'), f = sh.getRange(d.row, 6).getFormula(), m = /\/d\/([\w-]+)/.exec(f);
    if (!m) throw new Error('لا توجد صورة.');
    return {src: 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(m[1]).getBlob().getBytes())};
  },
  subGrade: d => {
    const sh = admSheet_('subs'); admCheckRow_(sh, d.row, 2, d.expect);
    if (!sh.getRange(1, 8).getValue()) sh.getRange(1, 8, 1, 3).setValues([['علامة المعلم', 'ملاحظات المعلم', 'أُرسلت في']]);
    sh.getRange(d.row, 8, 1, 2).setNumberFormat('@').setValues([[admSafe_(d.grade), admSafe_(d.notes)]]);
    if (!d.send) return {sent: ''};
    const to = String(sh.getRange(d.row, 7).getDisplayValue()).trim();
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(to)) throw new Error('حُفظت العلامة، لكن لا يوجد إيميل صحيح لهذا الطالب.');
    const esc = s => String(s || '').replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
    const name = sh.getRange(d.row, 2).getDisplayValue(), q = sh.getRange(d.row, 4).getDisplayValue();
    const html = '<div dir="rtl" style="font-family:Arial;font-size:16px;line-height:1.8">' +
      '<p>مرحبًا ' + esc(name) + '،</p><p>صحّحت حلّك: <b>' + esc(q) + '</b></p>' +
      (d.grade ? '<p style="font-size:22px">علامتك: <b>' + esc(d.grade) + '</b></p>' : '') +
      (d.notes ? '<p><b>ملاحظاتي:</b><br>' + esc(d.notes).replace(/\n/g, '<br>') + '</p>' : '') +
      '<p>أستاذك، محمد زيدان<br>SMART MATH · ثانوية أورط الهواشلة</p></div>';
    const opt = {htmlBody: html, name: 'محمد زيدان · SMART MATH'};
    if (d.cert) {
      const m = /^data:image\/png;base64,([A-Za-z0-9+\/=]+)$/.exec(d.cert);
      if (m) opt.attachments = [Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/png', 'شهادة تميز.png')];
    }
    MailApp.sendEmail(to, 'علامتك في ' + q, (d.grade ? 'علامتك: ' + d.grade + '\n' : '') + (d.notes || ''), opt);
    const at = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyy-MM-dd HH:mm');
    sh.getRange(d.row, 10).setNumberFormat('@').setValue(at);
    return {sent: at};
  },

  aiSuggest: d => {
    const p = PropertiesService.getScriptProperties(), key = p.getProperty('GEMINI_KEY');
    if (!key) throw new Error('لتشغيل التصحيح الأولي أضف GEMINI_KEY في Script properties.');
    const sh = admSheet_('subs'), m = /\/d\/([\w-]+)/.exec(sh.getRange(d.row, 6).getFormula());
    if (!m) throw new Error('لا توجد صورة.');
    // يُرسل فقط: صورة الحل وعنوان السؤال وما يكتبه المعلم. بلا اسم الطالب أو إيميله من الجدول.
    const prompt = 'أنت مساعد لمعلم رياضيات بجروت 4 وحدات. في الصورة حلّ طالب بخط اليد لـ: ' + sh.getRange(d.row, 4).getDisplayValue() +
      '.\nالحل النموذجي أو تعليمات المعلم:\n' + (d.key || '(لا يوجد)') +
      '\nاقترح علامة من 100 وملاحظات قصيرة بالعربية موجّهة للطالب (أين أصاب، أين أخطأ، ما يراجعه). إن كان جزء غير مقروء فقل ذلك ولا تخمّن.';
    const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + (p.getProperty('GEMINI_MODEL') || 'gemini-flash-latest') + ':generateContent', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: {'x-goog-api-key': key},
      payload: JSON.stringify({contents: [{parts: [{text: prompt}, {inline_data: {mime_type: 'image/jpeg', data: Utilities.base64Encode(DriveApp.getFileById(m[1]).getBlob().getBytes())}}]}]})
    });
    if (res.getResponseCode() !== 200) throw new Error('الذكاء الاصطناعي لم يردّ (' + res.getResponseCode() + '). تأكد من المفتاح.');
    const c = JSON.parse(res.getContentText()).candidates;
    return {text: (c && c[0] && c[0].content.parts.map(x => x.text || '').join('')) || 'لا يوجد رد.'};
  },

  rosterGet: () => { admSheet_('roster', ['الاسم', 'الصف']); return admRows_('roster', 2).map(r => r.v).filter(v => v[0].trim()); },
  rosterSave: d => {
    const sh = admSheet_('roster', ['الاسم', 'الصف']), n = sh.getLastRow();
    if (n > 1) sh.getRange(2, 1, n - 1, 2).clearContent();
    const rows = d.rows.map(r => [admSafe_(r[0]), admSafe_(r[1])]);
    if (rows.length) sh.getRange(2, 1, rows.length, 2).setNumberFormat('@').setValues(rows);
    return {};
  },

  forumList: () => ({
    posts: admRows_('posts', 11).filter(r => r.v[0]).map(r => ({row: r.row, id: r.v[0], at: r.v[1], name: r.v[2], cls: r.v[3], topic: r.v[4], text: r.v[5], on: r.v[8] !== 'FALSE', img: r.v[9], ok: r.v[10] === 'TRUE'})),
    replies: admRows_('replies', 11).filter(r => r.v[1]).map(r => ({row: r.row, post: r.v[0], id: r.v[1], at: r.v[2], name: r.v[3], text: r.v[5], on: r.v[8] !== 'FALSE', img: r.v[9], ok: r.v[10] === 'TRUE'})),
    msgs: admRows_('msgs', 6).filter(r => r.v[0]).map(r => ({at: r.v[0], name: r.v[1], cls: r.v[2], q: r.v[3], text: r.v[4]}))
  }),
  forumSet: d => {
    const k = d.kind === 'reply' ? 'replies' : 'posts', sh = admSheet_(k);
    admCheckRow_(sh, d.row, k === 'replies' ? 2 : 1, d.expect);
    const col = d.field === 'ok' ? 11 : 9;
    sh.getRange(d.row, col).setValue(d.value ? 'TRUE' : 'FALSE');
    CacheService.getScriptCache().removeAll(['forum', 'forum_v1', 'forum_v2']);
    return {};
  },
  forumReply: d => {
    const text = String(d.text || '').trim();
    if (!text) throw new Error('اكتب الرد أولاً.');
    admSheet_('replies').appendRow([admSafe_(d.post), 'R' + Date.now().toString(36), Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyy-MM-dd HH:mm'), 'أ. محمد زيدان', 'المعلم', admSafe_(text), 'TRUE', 0, 'TRUE', '', 'FALSE']);
    CacheService.getScriptCache().removeAll(['forum', 'forum_v1', 'forum_v2']);
    return {};
  },

  stats: () => {
    const by = {};
    admRows_('subs', 4).forEach(r => { if (r.v[3]) by[r.v[3]] = (by[r.v[3]] || 0) + 1; });
    return {visits: admRows_('visits', 3).map(r => r.v).filter(v => v[0]).slice(-14),
      top: Object.keys(by).map(q => [q, by[q]]).sort((a, b) => b[1] - a[1]).slice(0, 10)};
  }
};

function admin_(d) {
  d = d || {};
  try {
    if (d.op === 'login') return {ok: true, data: admLogin_(d)};
    const t = String(d.token || '');
    if (!t || !CacheService.getScriptCache().get('adm_t_' + t)) return {ok: false, auth: true, error: 'انتهت الجلسة. سجّل الدخول من جديد.'};
    const op = Object.prototype.hasOwnProperty.call(ADM_OPS_, d.op) ? ADM_OPS_[d.op] : null;
    if (!op) throw new Error('عملية غير معروفة.');
    const writes = /Save|Delete|Grade|Set|Reply/.test(d.op);
    if (!writes) return {ok: true, data: op(d, t)};
    const lock = LockService.getScriptLock(); lock.waitLock(15000);
    try { return {ok: true, data: op(d, t)}; } finally { lock.releaseLock(); }
  } catch (err) {
    return {ok: false, error: String((err && err.message) || err)};
  }
}

Object.setPrototypeOf(API_FNS_, null); // لا يُقبل constructor/__proto__
API_FNS_.admin = admin_;
API_FNS_.getDataV2 = getDataV3_;
API_FNS_.getData = getDataV3_;

/* شغّلها مرة واحدة من المحرر لمنح الصلاحيات (واجهة خارجية، درايف، إيميل) */
function admAuthorize() {
  UrlFetchApp.fetch('https://www.google.com', {muteHttpExceptions: true});
  DriveApp.getRootFolder();
  MailApp.getRemainingDailyQuota();
}
