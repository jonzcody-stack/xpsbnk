/**
 * XPSBank — Google Apps Script Email Relay
 *
 * Setup (takes ~3 minutes):
 * 1. Log in to your Gmail account (e.g. xpsbnk@gmail.com) and go to https://script.google.com
 * 2. Click "New project", paste this entire file into Code.gs (replacing any default code).
 * 3. Click Project Settings (gear icon) -> Script Properties -> Add script property:
 *      Property: EMAIL_SECRET
 *      Value:    <a long random secret string — must match APPS_SCRIPT_EMAIL_SECRET on Render>
 * 4. Click Deploy -> New deployment:
 *      - Type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Click Deploy -> Authorize access (allow Gmail send permission for your own account).
 *    (If Google shows "Google hasn't verified this app", click Advanced -> Go to <project name> (unsafe) -> Allow.)
 * 6. Copy the Web app URL (ends in /exec) and set these on Render -> Environment:
 *      - APPS_SCRIPT_EMAIL_URL    = <your /exec Web app URL>
 *      - APPS_SCRIPT_EMAIL_SECRET = <exact same secret value as EMAIL_SECRET>
 *      - EMAIL_SENDER_NAME        = XPSBank   (optional)
 */

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var expectedSecret = PropertiesService.getScriptProperties().getProperty("EMAIL_SECRET") || "";

    if (!expectedSecret) {
      return jsonResponse({
        ok: false,
        error: "EMAIL_SECRET Script Property is not set in Google Apps Script.",
      });
    }

    if (!data.secret || data.secret !== expectedSecret) {
      return jsonResponse({
        ok: false,
        error: "Unauthorized: invalid secret.",
      });
    }

    var to = String(data.to || "").trim();
    var subject = String(data.subject || "").trim();
    var html = String(data.html || "");
    var text = String(data.text || "");
    var senderName = String(data.senderName || "XPSBank").trim();

    if (!to || !subject) {
      return jsonResponse({
        ok: false,
        error: "Missing recipient or subject.",
      });
    }

    GmailApp.sendEmail(to, subject, text || subject, {
      htmlBody: html,
      name: senderName,
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: "XPSBank Email Relay",
  });
}

