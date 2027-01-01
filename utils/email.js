const https = require("https");

const BRAND_NAME = "XPSBank";
const SUPPORT_EMAIL = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim() : "xpsbnk@gmail.com";

function parseSender(raw, defaultName = BRAND_NAME) {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const angleMatch = trimmed.match(/^(.*?)\s*<([^>]+)>$/);
  if (angleMatch) {
    const email = angleMatch[2].trim();
    const name = angleMatch[1].trim().replace(/^["']|["']$/g, "") || defaultName;
    if (!email.includes("@")) return null;
    return { name, email };
  }
  if (!trimmed.includes("@")) return null;
  return { name: defaultName, email: trimmed };
}

function getAppsScriptConfig() {
  const url = process.env.APPS_SCRIPT_EMAIL_URL ? process.env.APPS_SCRIPT_EMAIL_URL.trim() : "";
  const secret = process.env.APPS_SCRIPT_EMAIL_SECRET ? process.env.APPS_SCRIPT_EMAIL_SECRET.trim() : "";
  const senderName = process.env.EMAIL_SENDER_NAME ? process.env.EMAIL_SENDER_NAME.trim() : BRAND_NAME;
  return { url, secret, senderName };
}

function stripHtmlToText(html = "") {
  return String(html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, label) => {
      const cleanLabel = String(label || "").replace(/<[^>]+>/g, "").trim();
      const cleanHref = String(href || "").replace(/&amp;/g, "&").trim();
      if (!cleanHref) return cleanLabel;
      if (!cleanLabel || cleanLabel === cleanHref || cleanHref.startsWith("mailto:")) {
        return cleanHref.replace(/^mailto:/i, "");
      }
      return `${cleanLabel}: ${cleanHref}`;
    })
    .replace(/<\/(p|div|tr|h[1-6]|li)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&copy;/g, "©")
    .replace(/&bull;/g, "•")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function requestWithRedirects({ url, method = "POST", body = null, timeoutMs = 15000, maxRedirects = 5 }) {
  return new Promise((resolve, reject) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch (err) {
      return reject(new Error(`Invalid APPS_SCRIPT_EMAIL_URL: ${url}`));
    }
    if (parsedUrl.protocol !== "https:") {
      return reject(new Error("APPS_SCRIPT_EMAIL_URL must use https://"));
    }

    const payload = method === "POST" && body !== null ? JSON.stringify(body) : null;
    const headers = { Accept: "application/json, text/plain, */*" };
    if (payload !== null) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(payload);
    }

    const req = https.request(
      {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || 443,
        path: `${parsedUrl.pathname}${parsedUrl.search}`,
        method,
        headers,
      },
      (res) => {
        const statusCode = res.statusCode || 0;
        const location = res.headers && res.headers.location;

        // Google Apps Script Web Apps respond to POST with 302 -> script.googleusercontent.com (must follow with GET)
        if ([301, 302, 303, 307, 308].includes(statusCode) && location) {
          res.resume();
          if (maxRedirects <= 0) {
            return reject(new Error("Too many redirects from Google Apps Script"));
          }
          const nextUrl = new URL(location, parsedUrl).toString();
          const nextMethod = [307, 308].includes(statusCode) ? method : "GET";
          const nextBody = nextMethod === "POST" ? body : null;
          return requestWithRedirects({
            url: nextUrl,
            method: nextMethod,
            body: nextBody,
            timeoutMs,
            maxRedirects: maxRedirects - 1,
          })
            .then(resolve)
            .catch(reject);
        }

        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          let parsed = null;
          if (data) {
            try {
              parsed = JSON.parse(data);
            } catch (_) {
              parsed = { raw: data };
            }
          }
          resolve({ statusCode, body: parsed, raw: data, contentType: res.headers["content-type"] || "" });
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error("Email provider timeout"));
    });

    req.on("error", (err) => reject(err));
    if (payload !== null) {
      req.write(payload);
    }
    req.end();
  });
}

async function sendViaAppsScript({ url, secret, senderName, recipients, subject, html, text = "" }) {
  if (!secret) {
    console.warn(`[XPSBank Email Fallback] APPS_SCRIPT_EMAIL_URL is set, but APPS_SCRIPT_EMAIL_SECRET is missing. Skipped sending "${subject}" to ${recipients.join(", ")}`);
    return {
      ok: false,
      provider: "apps_script",
      fallback: true,
      reason: "missing_secret",
      error: "APPS_SCRIPT_EMAIL_SECRET not configured",
    };
  }

  try {
    const response = await requestWithRedirects({
      url,
      method: "POST",
      body: {
        secret,
        to: recipients.join(","),
        subject,
        html,
        text: text || stripHtmlToText(html),
        senderName,
      },
      timeoutMs: 15000,
    });

    if (response.statusCode >= 200 && response.statusCode < 300 && response.body && response.body.ok === true) {
      return { ok: true, provider: "apps_script", id: response.body.id || null };
    }

    const rawSnippet = String(response.raw || "").slice(0, 300);
    const isHtmlResponse = /text\/html/i.test(response.contentType || "") || /<(!DOCTYPE|html)/i.test(rawSnippet);
    const isAccessIssue =
      isHtmlResponse && /accounts\.google\.com|sign in|ServiceLogin|Access Denied|Sorry, unable to open/i.test(response.raw || "");

    const msg =
      (response.body && (response.body.error || response.body.message)) ||
      (isAccessIssue
        ? "Google Apps Script returned a login/access page. Redeploy the Web App with 'Execute as: Me' and 'Who has access: Anyone'."
        : `Google Apps Script returned HTTP ${response.statusCode}`);

    const isBadSecret = /unauthorized|invalid secret/i.test(msg);
    const isQuotaError = /invoked too many times|limit exceeded|quota/i.test(msg);

    let reason = "api_error";
    if (isAccessIssue) reason = "access_denied";
    else if (isBadSecret) reason = "auth_error";
    else if (isQuotaError) reason = "quota_exceeded";

    console.error(`[XPSBank AppsScript Error] status=${response.statusCode} reason=${reason}: ${msg}`);
    return {
      ok: false,
      provider: "apps_script",
      statusCode: response.statusCode,
      reason,
      authError: isBadSecret,
      accessDenied: isAccessIssue,
      quotaExceeded: isQuotaError,
      error: msg,
    };
  } catch (err) {
    const isTimeout = /timeout/i.test(err.message || "");
    console.error(`[XPSBank AppsScript Exception] reason=${isTimeout ? "timeout" : "network"}: ${err.message}`);
    return {
      ok: false,
      provider: "apps_script",
      reason: isTimeout ? "timeout" : "network",
      error: err.message,
    };
  }
}

function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getBaseUrl(req) {
  if (process.env.APP_URL && process.env.APP_URL.trim()) {
    return process.env.APP_URL.trim().replace(/\/+$/, "");
  }
  if (req && req.headers && req.headers.host) {
    const rawHost = String(req.headers["x-forwarded-host"] || req.headers.host).split(",")[0].trim();
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawHost);
    const rawProto = req.headers["x-forwarded-proto"]
      ? String(req.headers["x-forwarded-proto"]).split(",")[0].trim().toLowerCase()
      : "";
    const proto = isLocal ? (rawProto || req.protocol || "http") : "https";
    return `${proto}://${rawHost}`.replace(/\/+$/, "");
  }
  return "https://xpsbnk.onrender.com";
}

function renderEmailLayout({
  preheader = "",
  badge = "NOTIFICATION",
  title = BRAND_NAME,
  greeting = "Hello,",
  bodyHtml = "",
  details = [],
  ctaLabel = "",
  ctaUrl = "",
  highlightBox = "",
  securityNote = "If you did not request this email, you can safely ignore it. Never share your password, PIN, or one-time code with anyone.",
}) {
  const detailRows = (details || [])
    .filter((d) => d && d.label && d.value !== undefined && d.value !== null && d.value !== "")
    .map(
      (d) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #E2E8F0;color:#64748B;font-size:13px;font-weight:500;">${escapeHtml(d.label)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #E2E8F0;color:#0F172A;font-size:13px;font-weight:600;text-align:right;font-family:'SFMono-Regular',Consolas,monospace;">${escapeHtml(d.value)}</td>
      </tr>`
    )
    .join("");

  const detailsBlock = detailRows
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:4px 16px;">
        <tbody>${detailRows}</tbody>
      </table>`
    : "";

  const safeCtaUrl = ctaUrl ? String(ctaUrl).trim() : "";
  const ctaBlock =
    ctaLabel && safeCtaUrl
      ? `<div style="margin:24px 0 18px;">
          <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#10B981;color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none;padding:13px 26px;border-radius:8px;">
            ${escapeHtml(ctaLabel)}
          </a>
        </div>
        <p style="margin:0 0 8px;color:#64748B;font-size:12px;line-height:1.5;">
          If the button does not work, copy and paste this link into your browser:<br />
          <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="color:#059669;word-break:break-all;">${escapeHtml(safeCtaUrl)}</a>
        </p>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} - ${BRAND_NAME}</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F1F5F9;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0F172A;padding:20px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <span style="color:#FFFFFF;font-size:19px;font-weight:800;letter-spacing:-0.02em;">XPS<span style="color:#4BF2A1;">Bank</span></span>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;color:#4BF2A1;font-size:11px;font-weight:700;letter-spacing:0.05em;">
                      ${escapeHtml(badge)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px;color:#0F172A;font-size:22px;line-height:1.3;font-weight:700;">
                ${escapeHtml(title)}
              </h1>
              <p style="margin:0 0 14px;color:#334155;font-size:15px;line-height:1.6;">
                ${escapeHtml(greeting)}
              </p>
              <div style="color:#334155;font-size:15px;line-height:1.6;">
                ${bodyHtml}
              </div>
              ${highlightBox}
              ${detailsBlock}
              ${ctaBlock}
              <p style="margin:22px 0 0;padding-top:16px;border-top:1px solid #E2E8F0;color:#64748B;font-size:12px;line-height:1.5;">
                ${escapeHtml(securityNote)}
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FAFC;padding:18px 28px;border-top:1px solid #E2E8F0;text-align:center;">
              <p style="margin:0 0 4px;color:#64748B;font-size:12px;">
                Questions? Reply to this email or contact <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}" style="color:#059669;text-decoration:none;">${escapeHtml(SUPPORT_EMAIL)}</a>
              </p>
              <p style="margin:0;color:#94A3B8;font-size:11px;">
                &copy; ${new Date().getFullYear()} ${BRAND_NAME}. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendEmail({ to, subject, html, text = "" }) {
  const recipients = Array.isArray(to) ? to.filter(Boolean) : [to].filter(Boolean);
  if (!recipients.length) {
    return { ok: false, skipped: true, error: "No recipient provided" };
  }

  const { url, secret, senderName } = getAppsScriptConfig();
  if (!url) {
    console.warn(`[XPSBank Email Fallback] APPS_SCRIPT_EMAIL_URL is not configured. Skipped sending "${subject}" to ${recipients.join(", ")}`);
    return {
      ok: false,
      provider: "apps_script",
      fallback: true,
      reason: "missing_url",
      error: "APPS_SCRIPT_EMAIL_URL not configured",
    };
  }

  return sendViaAppsScript({
    url,
    secret,
    senderName,
    recipients,
    subject,
    html,
    text,
  });
}

const EmailObj = {
  BRAND_NAME,
  SUPPORT_EMAIL,
  getBaseUrl,
  sendEmail,
  parseSender,
};

EmailObj.verificationMessage = (hostOrReq, emailToken, firstName = "Customer") => {
  const baseUrl = typeof hostOrReq === "string"
    ? (hostOrReq.startsWith("http") ? hostOrReq.replace(/\/+$/, "") : `https://${hostOrReq.replace(/\/+$/, "")}`)
    : getBaseUrl(hostOrReq);
  const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(emailToken)}`;
  return renderEmailLayout({
    preheader: "Confirm your XPSBank email address.",
    badge: "EMAIL VERIFICATION",
    title: "Confirm your email address",
    greeting: `Hi ${firstName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Welcome to <strong>${BRAND_NAME}</strong>. Click the button below to confirm your email address and activate full access to your account.</p>`,
    ctaLabel: "Verify Email Address",
    ctaUrl: verifyUrl,
  });
};

EmailObj.registrationMessage = (firstName, accountNumber, hostOrReq, emailToken) => {
  const baseUrl = typeof hostOrReq === "string"
    ? (hostOrReq.startsWith("http") ? hostOrReq.replace(/\/+$/, "") : `https://${hostOrReq.replace(/\/+$/, "")}`)
    : getBaseUrl(hostOrReq);
  const verifyUrl = emailToken ? `${baseUrl}/verify-email?token=${encodeURIComponent(emailToken)}` : `${baseUrl}/u/signin`;
  return renderEmailLayout({
    preheader: `Welcome to ${BRAND_NAME}! Your account number is ${accountNumber}.`,
    badge: "WELCOME",
    title: "Your XPSBank account is ready",
    greeting: `Welcome aboard, ${firstName}!`,
    bodyHtml: `<p style="margin:0 0 12px;">Your new <strong>${BRAND_NAME}</strong> profile has been created. You can sign in using either your Account Number or Email.</p>`,
    highlightBox: `<div style="margin:20px 0;padding:16px;border-radius:10px;background-color:#F0FDF4;border:1px solid #BBF7D0;text-align:center;">
      <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#15803D;margin-bottom:4px;">Your Account Number</div>
      <div style="font-size:26px;font-weight:800;letter-spacing:0.12em;color:#0F172A;font-family:'SFMono-Regular',Consolas,monospace;">${escapeHtml(accountNumber)}</div>
    </div>`,
    details: [
      { label: "Account Holder", value: firstName },
      { label: "Account Number", value: String(accountNumber) },
      { label: "Status", value: "Active" },
    ],
    ctaLabel: emailToken ? "Verify Email & Sign In" : "Sign In to Dashboard",
    ctaUrl: verifyUrl,
  });
};

EmailObj.adminRegistrationMessage = (firstName, lastName, email, accountNumber) =>
  renderEmailLayout({
    preheader: `New user registered: ${firstName} ${lastName}`,
    badge: "ADMIN ALERT",
    title: "New XPSBank Registration",
    greeting: "Hello Admin,",
    bodyHtml: `<p style="margin:0 0 12px;">A new customer has registered on ${BRAND_NAME}.</p>`,
    details: [
      { label: "Customer", value: `${firstName} ${lastName}` },
      { label: "Email", value: email },
      { label: "Account Number", value: String(accountNumber) },
      { label: "Registered At", value: new Date().toUTCString() },
    ],
  });

EmailObj.depositMessage = (firstName, lastName, depositAmount, method = "Bank Transfer", reference = "") =>
  renderEmailLayout({
    preheader: `Deposit request of $${Number(depositAmount).toLocaleString()} is pending approval.`,
    badge: "DEPOSIT PENDING",
    title: "Deposit Request Submitted",
    greeting: `Hello ${firstName} ${lastName},`,
    bodyHtml: `<p style="margin:0 0 12px;">We have received your deposit request. It is currently <strong>pending admin approval</strong>. You will receive another email once it is approved or declined.</p>`,
    details: [
      { label: "Reference", value: reference || "Pending Assignment" },
      { label: "Amount", value: `$${Number(depositAmount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { label: "Method", value: method },
      { label: "Status", value: "Pending Approval" },
      { label: "Date", value: new Date().toUTCString() },
    ],
  });

EmailObj.depositApprovedMessage = (firstName, lastName, depositAmount, method = "Bank Transfer", reference = "", balanceAfter = null) =>
  renderEmailLayout({
    preheader: `Your deposit of $${Number(depositAmount).toLocaleString()} has been approved and credited.`,
    badge: "DEPOSIT APPROVED",
    title: "Deposit Approved & Credited",
    greeting: `Hello ${firstName} ${lastName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Great news! Your deposit request has been <strong>approved</strong> and the funds have been credited to your ${BRAND_NAME} balance.</p>`,
    details: [
      { label: "Reference", value: reference || "N/A" },
      { label: "Amount Credited", value: `$${Number(depositAmount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { label: "Method", value: method },
      { label: "Available Balance", value: balanceAfter !== null && balanceAfter !== undefined ? `$${Number(balanceAfter).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : null },
      { label: "Status", value: "Approved" },
      { label: "Date", value: new Date().toUTCString() },
    ],
  });

EmailObj.depositDeclinedMessage = (firstName, lastName, depositAmount, method = "Bank Transfer", reference = "") =>
  renderEmailLayout({
    preheader: `Update on your deposit request of $${Number(depositAmount).toLocaleString()}.`,
    badge: "DEPOSIT DECLINED",
    title: "Deposit Request Declined",
    greeting: `Hello ${firstName} ${lastName},`,
    bodyHtml: `<p style="margin:0 0 12px;">We were unable to approve your recent deposit request and it has been marked as <strong>declined</strong>. No funds were added to your balance. Please review your transfer details or contact support if you believe this is an error.</p>`,
    details: [
      { label: "Reference", value: reference || "N/A" },
      { label: "Amount", value: `$${Number(depositAmount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { label: "Method", value: method },
      { label: "Status", value: "Declined" },
      { label: "Date", value: new Date().toUTCString() },
    ],
  });

EmailObj.adminDepositMessage = (firstName, lastName, email, hash, method, depositAmount, reference = "") =>
  renderEmailLayout({
    preheader: `New deposit request of $${depositAmount} from ${firstName} ${lastName}`,
    badge: "ADMIN DEPOSIT ALERT",
    title: "New Deposit Approval Request",
    greeting: "Hello Admin,",
    bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(firstName)} ${escapeHtml(lastName)} submitted a deposit request awaiting your approval in AdminBro. Set status to <strong>Approved</strong> or <strong>Declined</strong>.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Customer", value: `${firstName} ${lastName} (${email})` },
      { label: "Amount", value: `$${Number(depositAmount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { label: "Method", value: method },
      { label: "Tx Hash / Reference", value: hash },
      { label: "Status", value: "Pending" },
    ],
  });

EmailObj.transferMessage = (
  firstName,
  lastName,
  transferAmount,
  accountName,
  accountNumber,
  bankName,
  narration,
  accountType,
  swiftCode = null,
  routingNumber = null,
  reference = "",
  balanceAfter = null,
  transferLabel = "Transfer Completed"
) =>
  renderEmailLayout({
    preheader: `${transferLabel}: $${Number(transferAmount).toLocaleString()} to ${accountName}`,
    badge: "TRANSFER RECEIPT",
    title: transferLabel,
    greeting: `Hello ${firstName} ${lastName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Your funds transfer has been processed. Below is your official transaction summary.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(transferAmount).toLocaleString()}` },
      { label: "Recipient", value: accountName },
      { label: "Account Number", value: String(accountNumber) },
      { label: "Destination Bank", value: bankName },
      { label: "Account Type", value: accountType || "Checking" },
      { label: "SWIFT Code", value: swiftCode },
      { label: "Routing Number", value: routingNumber },
      { label: "Narration", value: narration || "Transfer" },
      { label: "Available Balance", value: balanceAfter !== null ? `$${Number(balanceAfter).toLocaleString()}` : null },
      { label: "Status", value: "Successful" },
      { label: "Timestamp", value: new Date().toUTCString() },
    ],
  });

EmailObj.adminTransferMessage = (
  firstName,
  lastName,
  email,
  transferAmount,
  accountName,
  accountNumber,
  bankName,
  narration,
  accountType,
  swiftCode = null,
  routingNumber = null,
  reference = ""
) =>
  renderEmailLayout({
    preheader: `Transfer of $${transferAmount} by ${firstName} ${lastName}`,
    badge: "ADMIN TRANSFER ALERT",
    title: "Customer Transfer Processed",
    greeting: "Hello Admin,",
    bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(firstName)} ${escapeHtml(lastName)} (${escapeHtml(email)}) completed a transfer.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(transferAmount).toLocaleString()}` },
      { label: "Recipient", value: `${accountName} (${accountNumber})` },
      { label: "Bank", value: bankName },
      { label: "Account Type", value: accountType || "N/A" },
      { label: "SWIFT Code", value: swiftCode },
      { label: "Routing Number", value: routingNumber },
      { label: "Narration", value: narration || "Transfer" },
    ],
  });

EmailObj.withdrawalMessage = (fullName, amount, method = "Bank", destination = "", reference = "", balanceAfter = null) =>
  renderEmailLayout({
    preheader: `Withdrawal request of $${Number(amount).toLocaleString()} is pending approval.`,
    badge: "WITHDRAWAL PENDING",
    title: "Withdrawal Request Submitted",
    greeting: `Hello ${fullName},`,
    bodyHtml: `<p style="margin:0 0 12px;">We have received your withdrawal request from your ${BRAND_NAME} account. It is currently <strong>pending admin approval</strong>. You will receive another email once it is approved or declined.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { label: "Method", value: method },
      { label: "Destination", value: destination },
      { label: "Current Balance", value: balanceAfter !== null && balanceAfter !== undefined ? `$${Number(balanceAfter).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : null },
      { label: "Status", value: "Pending Approval" },
      { label: "Timestamp", value: new Date().toUTCString() },
    ],
  });

EmailObj.withdrawalApprovedMessage = (fullName, amount, method = "Bank", destination = "", reference = "", balanceAfter = null) =>
  renderEmailLayout({
    preheader: `Your withdrawal of $${Number(amount).toLocaleString()} has been approved.`,
    badge: "WITHDRAWAL APPROVED",
    title: "Withdrawal Approved & Processed",
    greeting: `Hello ${fullName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Your withdrawal request has been <strong>approved</strong> and processed from your ${BRAND_NAME} account.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { label: "Method", value: method },
      { label: "Destination", value: destination },
      { label: "Available Balance", value: balanceAfter !== null && balanceAfter !== undefined ? `$${Number(balanceAfter).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : null },
      { label: "Status", value: "Approved" },
      { label: "Timestamp", value: new Date().toUTCString() },
    ],
  });

EmailObj.withdrawalDeclinedMessage = (fullName, amount, method = "Bank", destination = "", reference = "") =>
  renderEmailLayout({
    preheader: `Update on your withdrawal request of $${Number(amount).toLocaleString()}.`,
    badge: "WITHDRAWAL DECLINED",
    title: "Withdrawal Request Declined",
    greeting: `Hello ${fullName},`,
    bodyHtml: `<p style="margin:0 0 12px;">We were unable to approve your recent withdrawal request and it has been marked as <strong>declined</strong>. No funds were deducted from your balance. Please review your details or contact support if you have questions.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { label: "Method", value: method },
      { label: "Destination", value: destination },
      { label: "Status", value: "Declined" },
      { label: "Timestamp", value: new Date().toUTCString() },
    ],
  });

EmailObj.withdrawalMessageAdmin = (fullName, email, amount, method = "Bank", destination = "", reference = "") =>
  renderEmailLayout({
    preheader: `Pending withdrawal of $${amount} by ${fullName}`,
    badge: "ADMIN WITHDRAWAL ALERT",
    title: "New Withdrawal Approval Request",
    greeting: "Hello Admin,",
    bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(fullName)} (${escapeHtml(email)}) submitted a withdrawal request awaiting your approval in AdminBro. Set status to <strong>Approved</strong> or <strong>Declined</strong>.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { label: "Method", value: method },
      { label: "Destination", value: destination },
      { label: "Status", value: "Pending" },
    ],
  });

EmailObj.cardRequestMessage = (firstName, brand = "Visa", maskedLast4 = "****") =>
  renderEmailLayout({
    preheader: `Your XPSBank ${brand} virtual card request is pending approval.`,
    badge: "CARD REQUEST",
    title: `${brand.toUpperCase()} Virtual Card Request Received`,
    greeting: `Hey ${firstName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Your request for an <strong>XPSBank ${escapeHtml(brand.toUpperCase())}</strong> virtual card has been received and is awaiting administrator approval. Once approved, your card will become active in your dashboard.</p>`,
    details: [
      { label: "Network", value: brand.toUpperCase() },
      { label: "Card Ending", value: `•••• ${maskedLast4}` },
      { label: "Status", value: "Pending Admin Approval" },
      { label: "Requested At", value: new Date().toUTCString() },
    ],
  });

EmailObj.cardRequestMessageAdmin = (firstName, email, brand = "Visa") =>
  renderEmailLayout({
    preheader: `${firstName} requested a ${brand} virtual card`,
    badge: "ADMIN CARD APPROVAL",
    title: "Virtual Card Request Pending Approval",
    greeting: "Hello Admin,",
    bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(firstName)} (${escapeHtml(email)}) submitted a request for a ${escapeHtml(brand.toUpperCase())} virtual card. Open AdminBro and set <strong>card.cardStatus</strong> to <strong>active</strong> to approve and issue the card.</p>`,
  });

EmailObj.loanRequestMessage = (firstName, amount, narration, receiver, reference = "", loanType = "Personal Loan") =>
  renderEmailLayout({
    preheader: `Your ${loanType} application for $${Number(amount).toLocaleString()} was received.`,
    badge: "LOAN APPLICATION",
    title: "Loan Application Received",
    greeting: `Hello ${firstName},`,
    bodyHtml: `<p style="margin:0 0 12px;">We have received your loan application and routed it to our underwriting team for review.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Loan Type", value: loanType },
      { label: "Amount Requested", value: `$${Number(amount).toLocaleString()}` },
      { label: "Assigned Desk", value: receiver || "XPSBank Underwriting" },
      { label: "Purpose", value: narration },
      { label: "Status", value: "Pending" },
    ],
  });

EmailObj.loanRequestMessageAdmin = (firstName, email, amount, narration, receiver, reference = "") =>
  renderEmailLayout({
    preheader: `New loan application: $${amount} from ${firstName}`,
    badge: "ADMIN LOAN ALERT",
    title: "New Loan Application",
    greeting: "Hello Admin,",
    bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(firstName)} (${escapeHtml(email)}) submitted a loan application.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(amount).toLocaleString()}` },
      { label: "Receiver", value: receiver },
      { label: "Narration", value: narration },
    ],
  });

EmailObj.passwordResetMessage = (req, token) => {
  const resetUrl = `${getBaseUrl(req)}/reset/${encodeURIComponent(token)}`;
  return renderEmailLayout({
    preheader: "Reset your XPSBank account password.",
    badge: "SECURITY RESET",
    title: "Password Reset Request",
    greeting: "Hello,",
    bodyHtml: `<p style="margin:0 0 12px;">We received a request to reset the password for your ${BRAND_NAME} account. Click the button below to choose a new password. This link expires in 1 hour.</p>`,
    ctaLabel: "Reset Password",
    ctaUrl: resetUrl,
  });
};

EmailObj.successfulResetMessage = (fullName) =>
  renderEmailLayout({
    preheader: "Your XPSBank password was updated.",
    badge: "SECURITY ALERT",
    title: "Password Successfully Changed",
    greeting: `Hello ${fullName},`,
    bodyHtml: `<p style="margin:0 0 12px;">This is a confirmation that your ${BRAND_NAME} password has just been changed. If you did not authorize this change, contact support immediately.</p>`,
    details: [
      { label: "Event", value: "Password Updated" },
      { label: "Timestamp", value: new Date().toUTCString() },
    ],
  });

EmailObj.pinChangedMessage = (fullName) =>
  renderEmailLayout({
    preheader: "Your XPSBank 4-digit security PIN was updated.",
    badge: "PIN UPDATED",
    title: "Account Security PIN Changed",
    greeting: `Hello ${fullName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Your 4-digit ${BRAND_NAME} security PIN was updated successfully. If this wasn't you, please lock your account or contact support immediately.</p>`,
    details: [
      { label: "Event", value: "4-Digit PIN Updated" },
      { label: "Timestamp", value: new Date().toUTCString() },
    ],
  });

EmailObj.pinResetMessage = (req, token, firstName = "Customer") => {
  const resetUrl = `${getBaseUrl(req)}/reset-pin/${encodeURIComponent(token)}`;
  return renderEmailLayout({
    preheader: "Reset your XPSBank 4-digit security PIN.",
    badge: "PIN RECOVERY",
    title: "Security PIN Reset Request",
    greeting: `Hello ${firstName},`,
    bodyHtml: `<p style="margin:0 0 12px;">We received a request to reset the 4-digit security PIN for your ${BRAND_NAME} account. Click the button below to choose a new PIN. This link expires in 1 hour.</p>`,
    ctaLabel: "Reset Security PIN",
    ctaUrl: resetUrl,
  });
};

EmailObj.otpMessage = (firstName, otp) =>
  renderEmailLayout({
    preheader: `Your XPSBank verification OTP is ${otp}.`,
    badge: "ONE-TIME PASSCODE",
    title: "Transfer Authorization OTP",
    greeting: `Hello ${firstName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Use the 6-digit one-time passcode below to authorize your transfer. It expires in 10 minutes.</p>`,
    highlightBox: `<div style="margin:20px 0;padding:18px;border-radius:10px;background-color:#F0FDF4;border:1px solid #BBF7D0;text-align:center;">
      <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#15803D;margin-bottom:6px;">One-Time Passcode</div>
      <div style="font-size:32px;font-weight:800;letter-spacing:0.25em;color:#0F172A;font-family:'SFMono-Regular',Consolas,monospace;">${escapeHtml(otp)}</div>
    </div>`,
  });

module.exports = EmailObj;
