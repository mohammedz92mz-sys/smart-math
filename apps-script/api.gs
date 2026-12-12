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
  reportForum: reportForum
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
