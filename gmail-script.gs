// Incolla in script.google.com con l'account Gmail aziendale.
var SECRET = 'SCEGLI_UNA_PASSWORD_LUNGA';
function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  if (d.secret !== SECRET) return out(false);
  MailApp.sendEmail({ to: d.to, subject: d.subject, body: d.text, htmlBody: d.html, name: 'AutoAdrianMotors' });
  return out(true);
}
function out(ok) { return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON); }
