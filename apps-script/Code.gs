/**
 * Grit Sourcing website enquiry handler.
 *
 * 1. Run setup() once while signed into the Grit Sourcing Workspace account.
 * 2. Authorize the requested Google permissions.
 * 3. Deploy as a Web app: Execute as Me; Who has access: Anyone.
 * 4. Copy the deployed /exec URL into index.html as ENDPOINT.
 */
const CONFIG = {
  notificationEmail: "zeyad@gritsourcing.com",
  spreadsheetProperty: "GRIT_ENQUIRY_SPREADSHEET_ID",
  consentVersion: "2026-12-05-v1"
};

const MARKETING_TEXT = "I agree to receive recurring text messages from Grit Sourcing at the number provided, including requested service information and follow-up about Grit Sourcing services. Messages may be sent using an automatic telephone dialing system. Message frequency varies (typically 1–4 messages per month). Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase.";
const TRANSACTIONAL_TEXT = "I agree to receive text messages from Grit Sourcing about my appointments, invoices, and active services. Message frequency varies based on my interactions with Grit Sourcing. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase.";

function setup() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(CONFIG.spreadsheetProperty);
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create("Grit Sourcing - Website Enquiry and SMS Consent Log");
    props.setProperty(CONFIG.spreadsheetProperty, ss.getId());
    const sheet = ss.getSheets()[0];
    sheet.setName("Enquiries");
    sheet.appendRow([
      "Server timestamp", "Request ID", "Name", "Email", "Phone", "Message",
      "Marketing SMS consent", "Marketing consent wording",
      "Transactional SMS consent", "Transactional consent wording",
      "Consent wording version", "Source"
    ]);
    sheet.setFrozenRows(1);
  }
  Logger.log("Enquiry log ready: " + ss.getUrl());
  return ss.getUrl();
}

function doGet(e) {
  const p = (e && e.parameter) ? e.parameter : {};
  const requestId = String(p.status || "").slice(0, 100);
  const callback = String(p.callback || "");
  if (!requestId || callback !== "gritA2pStatusCallback") {
    return ContentService.createTextOutput("/* invalid status request */").setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  const key = "result_" + requestId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  const cached = CacheService.getScriptCache().get(key);
  const result = cached ? JSON.parse(cached) : { requestId: requestId, state: "pending" };
  return ContentService.createTextOutput(callback + "(" + JSON.stringify(result) + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function saveResult_(requestId, ok, message) {
  if (!requestId) return;
  const key = "result_" + String(requestId).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  CacheService.getScriptCache().put(key, JSON.stringify({
    requestId: requestId, state: "complete", ok: !!ok, message: message || ""
  }), 21600);
}

function doPost(e) {
  const p = (e && e.parameter) ? e.parameter : {};
  const requestId = String(p.requestId || "").slice(0, 100);
  if (String(p.website || "").trim()) return response_(false, requestId, "Unable to process this submission.");
  const name = clean_(p.name, 100);
  const email = clean_(p.email, 254);
  const phone = clean_(p.phone, 30);
  const message = clean_(p.message, 3000);
  if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response_(false, requestId, "Please check your name, email address, and enquiry.");
  }
  if (!requestId) return response_(false, "", "Please refresh the page and try again.");

  const cache = CacheService.getScriptCache();
  const cacheKey = "request_" + requestId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  if (cache.get(cacheKey)) return response_(true, requestId, "Already received.");
  cache.put(cacheKey, "1", 21600);

  try {
    const props = PropertiesService.getScriptProperties();
    const sheetId = props.getProperty(CONFIG.spreadsheetProperty);
    if (!sheetId) throw new Error("Run setup() before accepting enquiries.");
    const marketing = p.marketingConsent === "yes";
    const transactional = p.transactionalConsent === "yes";
    if ((marketing || transactional) && !phone) {
      cache.remove(cacheKey);
      return response_(false, requestId, "Please provide a mobile number if you select SMS consent.");
    }
    const version = clean_(p.consentVersion || CONFIG.consentVersion, 50);
    const timestamp = new Date();
    const ss = SpreadsheetApp.openById(sheetId);
    const sheet = ss.getSheetByName("Enquiries") || ss.getSheets()[0];
    sheet.appendRow([
      timestamp, sheetText_(requestId), sheetText_(name), sheetText_(email), sheetText_(phone), sheetText_(message),
      marketing ? "YES" : "NO", marketing ? MARKETING_TEXT : "",
      transactional ? "YES" : "NO", transactional ? TRANSACTIONAL_TEXT : "",
      version, "Website enquiry form"
    ]);

    const body = [
      "New Grit Sourcing website enquiry",
      "",
      "Received: " + timestamp.toISOString(),
      "Name: " + name,
      "Email: " + email,
      "Phone: " + (phone || "(not provided)"),
      "",
      "Enquiry:",
      message,
      "",
      "MARKETING SMS CONSENT: " + (marketing ? "YES" : "NO"),
      marketing ? MARKETING_TEXT : "No marketing SMS consent recorded.",
      "",
      "TRANSACTIONAL SMS CONSENT: " + (transactional ? "YES" : "NO"),
      transactional ? TRANSACTIONAL_TEXT : "No transactional SMS consent recorded.",
      "",
      "Consent wording version: " + version,
      "Request ID: " + requestId,
      "Consent was recorded as submitted; this notification is not proof of identity."
    ].join("\n");

    MailApp.sendEmail({
      to: CONFIG.notificationEmail,
      subject: "Website enquiry - " + name,
      body: body,
      replyTo: email,
      name: "Grit Sourcing Website"
    });
    saveResult_(requestId, true, "Thank you. Your enquiry has been sent. Your text-message preferences, if selected, have been recorded.");
    return response_(true, requestId, "Enquiry received.");
  } catch (err) {
    cache.remove(cacheKey);
    console.error(err);
    return response_(false, requestId, "We couldn't submit your enquiry. Please email zeyad@gritsourcing.com instead.");
  }
}

function sheetText_(value) {
  const text = String(value == null ? "" : value);
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function clean_(value, max) {
  return String(value || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

function response_(ok, requestId, message) {
  const payload = JSON.stringify({
    type: "grit-enquiry-result",
    ok: !!ok,
    requestId: requestId || "",
    message: message || ""
  }).replace(/</g, "\\u003c");
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><script>window.top.postMessage(' + payload + ', "*");</script>Submission processed. You may close this frame.</body></html>';
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
