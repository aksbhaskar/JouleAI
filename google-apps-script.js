// joule AI waitlist backend — paste this into Extensions → Apps Script of your Google Sheet.
// Signups go to a "waitlist" tab, survey answers to a "survey" tab (both created automatically).

const NOTIFY_EMAIL = "tryjoule.ai@gmail.com"; // set to "" to stop the email per signup

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const type = data.type === "survey" ? "survey" : "waitlist";
    delete data.type;
    if (!data.email) throw new Error("missing email");
    if (type === "waitlist") {
      data.ref = data.ref ?? "";
      data.code = data.code ?? "";
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(type) || ss.insertSheet(type);
    let headerRow = sheet.getLastRow() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()) : null;
    const headers = headerRow ? headerRow.getValues()[0] : ["timestamp"];
    const originalWidth = headers.length;
    Object.keys(data).forEach((k) => { if (!headers.includes(k)) headers.push(k); });
    if (!headerRow || headers.length !== originalWidth) {
      headerRow = sheet.getRange(1, 1, 1, headers.length);
      headerRow.setValues([headers]);
    }
    headerRow.setFontWeight("bold");

    // prefix ' so nobody can inject a spreadsheet formula
    const clean = (v) => { v = String(v ?? "").slice(0, 2000); return /^[=+\-@]/.test(v) ? "'" + v : v; };
    sheet.appendRow(headers.map((h) => {
      if (h === "timestamp") return new Date();
      const value = clean(data[h]);
      return (h === "ref" || h === "code") && value && !value.startsWith("'") ? "'" + value : value;
    }));

    if (NOTIFY_EMAIL && type === "waitlist") {
      MailApp.sendEmail(NOTIFY_EMAIL, "New joule AI waitlist signup", data.email + " just joined the waitlist.\nref: " + clean(data.ref));
    }
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
