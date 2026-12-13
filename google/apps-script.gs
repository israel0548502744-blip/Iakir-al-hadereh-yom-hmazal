/**
 * לידים על הדרך – מקבל ליד מהאתר ומוסיף שורה לגיליון "אנשי קשר".
 * עמודות: שם מלא | מספר טלפון | לקוח / לא לקוח | תאריך הצטרפות
 */
const SHEET_NAME = 'אנשי קשר';
const DEFAULT_STATUS = 'לא לקוח';
const SECRET = '';

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (SECRET && data.secret !== SECRET) return json_({ ok: false, error: 'secret' });
    const name = String(data.name || '').trim().slice(0, 80);
    const phone = String(data.phone || '').replace(/\D/g, '');
    if (name.length < 2 || phone.length < 9) return json_({ ok: false, error: 'invalid' });
    lock.waitLock(10000);
    const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
    const row = sheet.getLastRow() + 1;
    sheet.getRange(row, 1, 1, 2).setNumberFormat('@');
    sheet.getRange(row, 4).setNumberFormat('dd/MM/yyyy');
    sheet.getRange(row, 1, 1, 4).setValues([[name, phone, DEFAULT_STATUS, new Date()]]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doGet() { return json_({ ok: true, service: 'al-haderech-leads' }); }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
