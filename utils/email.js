const https = require("https");
const { Resend } = require("resend");

const BRAND_NAME = "XPSBank";
const BRAND_DOMAIN = "xpsbank.com";
const SUPPORT_EMAIL = process.env.ADMIN_EMAIL || "support@xpsbank.com";
const DEFAULT_FROM = process.env.RESEND_FROM_EMAIL || `${BRAND_NAME} <onboarding@resend.dev>`;

let resendClient = null;
let cachedResendKey = null;
function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY ? process.env.RESEND_API_KEY.trim() : "";
  if (!apiKey) {
    return null;
  }
  if (!resendClient || cachedResendKey !== apiKey) {
    resendClient = new Resend(apiKey);
    cachedResendKey = apiKey;
  }
  return resendClient;
}

function getFromEmail() {
  const configured = process.env.RESEND_FROM_EMAIL ? process.env.RESEND_FROM_EMAIL.trim() : "";
  return configured || DEFAULT_FROM;
}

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

function getBrevoSender() {
  const nameOverride = process.env.BREVO_SENDER_NAME ? process.env.BREVO_SENDER_NAME.trim() : BRAND_NAME;
  const brevoRaw = process.env.BREVO_SENDER_EMAIL ? process.env.BREVO_SENDER_EMAIL.trim() : "";
  if (brevoRaw) {
    return parseSender(brevoRaw, nameOverride);
  }
  const resendRaw = process.env.RESEND_FROM_EMAIL ? process.env.RESEND_FROM_EMAIL.trim() : "";
  if (resendRaw && !resendRaw.toLowerCase().includes("onboarding@resend.dev")) {
    return parseSender(resendRaw, nameOverride);
  }
  return null;
}

function postJsonHttps({ hostname, path, headers, body, timeoutMs = 8000 }) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = https.request(
      {
        hostname,
        port: 443,
        path,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
          Accept: "application/json",
          ...headers,
        },
      },
      (res) => {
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
          resolve({ statusCode: res.statusCode || 0, body: parsed });
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error("Email provider timeout"));
    });

    req.on("error", (err) => reject(err));
    req.write(payload);
    req.end();
  });
}

async function sendViaBrevo({ apiKey, recipients, subject, html, text = "" }) {
  const sender = getBrevoSender();
  if (!sender) {
    console.warn(`[XPSBank Email Fallback] BREVO_API_KEY is set, but BREVO_SENDER_EMAIL is missing or invalid. Skipped sending "${subject}" to ${recipients.join(", ")}`);
    return { ok: false, provider: "brevo", fallback: true, error: "BREVO_SENDER_EMAIL not configured" };
  }

  try {
    const payload = {
      sender,
      to: recipients.map((email) => ({ email })),
      subject,
      htmlContent: html,
    };
    if (text) payload.textContent = text;

    const response = await postJsonHttps({
      hostname: "api.brevo.com",
      path: "/v3/smtp/email",
      headers: { "api-key": apiKey },
      body: payload,
      timeoutMs: 8000,
    });

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return { ok: true, provider: "brevo", id: response.body?.messageId || null };
    }

    const msg =
      (response.body && (response.body.message || response.body.error || response.body.raw)) ||
      `Brevo API returned HTTP ${response.statusCode}`;
    const isUnverifiedSender =
      /sender/i.test(msg) && /(not\s+valid|not\s+verified|unverified|does\s+not\s+exist|not\s+activated)/i.test(msg);

    console.error(
      `[XPSBank Brevo Error] status=${response.statusCode} code=${response.body?.code || "n/a"} from=${sender.email}: ${msg}`
    );
    return {
      ok: false,
      provider: "brevo",
      statusCode: response.statusCode,
      unverifiedSender: isUnverifiedSender,
      senderEmail: sender.email,
      error: msg,
    };
  } catch (err) {
    console.error("[XPSBank Brevo Exception]", err.message);
    return { ok: false, provider: "brevo", error: err.message };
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
  if (req && req.headers && req.headers.host) {
    const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
    return `${proto}://${req.headers.host}`;
  }
  return process.env.APP_URL || "http://localhost:8080";
}

function renderEmailLayout({
  preheader = "",
  badge = "ACCOUNT NOTIFICATION",
  title = BRAND_NAME,
  greeting = "Hello,",
  bodyHtml = "",
  details = [],
  ctaLabel = "",
  ctaUrl = "",
  highlightBox = "",
  securityNote = "Never share your password, 4-digit PIN, or one-time passcode with anyone. XPSBank staff will never ask for your credentials.",
}) {
  const detailRows = (details || [])
    .filter((d) => d && d.label && d.value !== undefined && d.value !== null && d.value !== "")
    .map(
      (d) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #1E2330;color:#94A3B8;font-size:13px;font-weight:500;">${escapeHtml(d.label)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #1E2330;color:#F8FAFC;font-size:13px;font-weight:600;text-align:right;font-family:'SFMono-Regular',Consolas,monospace;">${escapeHtml(d.value)}</td>
      </tr>`
    )
    .join("");

  const detailsBlock = detailRows
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;background-color:#0F1218;border:1px solid #1E2330;border-radius:12px;padding:6px 18px;">
        <tbody>${detailRows}</tbody>
      </table>`
    : "";

  const ctaBlock =
    ctaLabel && ctaUrl
      ? `<div style="margin:28px 0 12px;">
          <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background-color:#4BF2A1;color:#0A0B0D;font-weight:700;font-size:14px;text-decoration:none;padding:14px 28px;border-radius:999px;letter-spacing:0.01em;">
            ${escapeHtml(ctaLabel)}
          </a>
        </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} - ${BRAND_NAME}</title>
</head>
<body style="margin:0;padding:0;background-color:#07080B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#E2E8F0;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#07080B;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#11131A;border:1px solid #1F2430;border-radius:20px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0A0B0D;padding:26px 32px;border-bottom:1px solid #1E2330;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <span style="display:inline-block;width:10px;height:10px;border-radius:999px;background-color:#4BF2A1;margin-right:8px;vertical-align:middle;"></span>
                    <span style="color:#FFFFFF;font-size:20px;font-weight:800;letter-spacing:-0.03em;vertical-align:middle;">XPS<span style="color:#4BF2A1;">Bank</span></span>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;background-color:rgba(75,242,161,0.12);color:#4BF2A1;border:1px solid rgba(75,242,161,0.3);font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px;letter-spacing:0.06em;">
                      ${escapeHtml(badge)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;color:#FFFFFF;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;">
                ${escapeHtml(title)}
              </h1>
              <p style="margin:0 0 16px;color:#CBD5E1;font-size:15px;line-height:1.6;">
                ${escapeHtml(greeting)}
              </p>
              <div style="color:#CBD5E1;font-size:15px;line-height:1.65;">
                ${bodyHtml}
              </div>
              ${highlightBox}
              ${detailsBlock}
              ${ctaBlock}
              <div style="margin-top:28px;padding:14px 16px;background-color:#0D1017;border-left:3px solid #4BF2A1;border-radius:8px;">
                <p style="margin:0;color:#94A3B8;font-size:12px;line-height:1.55;">
                  <strong style="color:#E2E8F0;">Security Reminder:</strong> ${escapeHtml(securityNote)}
                </p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#0A0B0D;padding:24px 32px;border-top:1px solid #1E2330;text-align:center;">
              <p style="margin:0 0 8px;color:#E2E8F0;font-size:13px;font-weight:600;">
                ${BRAND_NAME} Digital Banking &bull; Simple &bull; Secure &bull; Borderless
              </p>
              <p style="margin:0 0 10px;color:#64748B;font-size:12px;">
                Need assistance? Contact <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}" style="color:#4BF2A1;text-decoration:none;">${escapeHtml(SUPPORT_EMAIL)}</a>
              </p>
              <p style="margin:0;color:#475569;font-size:11px;">
                &copy; ${new Date().getFullYear()} ${BRAND_NAME}. All rights reserved. (${BRAND_DOMAIN})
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

  // Primary HTTP provider for single verified sender (e.g. Gmail on Render free tier): Brevo
  const brevoApiKey = process.env.BREVO_API_KEY ? process.env.BREVO_API_KEY.trim() : "";
  if (brevoApiKey) {
    return sendViaBrevo({ apiKey: brevoApiKey, recipients, subject, html, text });
  }

  const client = getResendClient();
  if (!client) {
    console.warn(`[XPSBank Email Fallback] Neither BREVO_API_KEY nor RESEND_API_KEY is configured. Skipped sending "${subject}" to ${recipients.join(", ")}`);
    return { ok: false, fallback: true, error: "No email provider API key configured" };
  }

  try {
    const fromEmail = getFromEmail();
    const result = await Promise.race([
      client.emails.send({
        from: fromEmail,
        to: recipients,
        subject,
        html,
        text: text || undefined,
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Email provider timeout")), 8000)
      ),
    ]);

    if (result && result.error) {
      const msg = result.error.message || "Resend delivery failed";
      const match = msg.match(/your own email address \(([^)]+)\)/i);
      const isTestingMode =
        result.error.statusCode === 403 &&
        (result.error.name === "validation_error" || /verify a domain|only send testing emails/i.test(msg));
      if (isTestingMode) {
        console.warn(`[XPSBank Email Notice] Resend testing mode (from: ${fromEmail}) only permits sending to ${match ? match[1] : "your Resend account email"}. Verify a domain at resend.com/domains and set RESEND_FROM_EMAIL on Render to email "${recipients.join(", ")}".`);
        return {
          ok: false,
          provider: "resend",
          unverifiedDomain: true,
          allowedTestEmail: match ? match[1] : null,
          error: msg,
        };
      }
      console.error(`[XPSBank Email Error] status=${result.error.statusCode || "n/a"} name=${result.error.name || "error"} from=${fromEmail}: ${msg}`);
      return { ok: false, provider: "resend", statusCode: result.error.statusCode || null, error: msg };
    }
    return { ok: true, provider: "resend", id: result?.data?.id || null };
  } catch (err) {
    console.error("[XPSBank Email Exception]", err.message);
    return { ok: false, provider: "resend", error: err.message };
  }
}

const EmailObj = {
  BRAND_NAME,
  SUPPORT_EMAIL,
  getBaseUrl,
  sendEmail,
  parseSender,
};

EmailObj.verificationMessage = (hostOrReq, emailToken, firstName = "Customer") => {
  const baseUrl = typeof hostOrReq === "string" ? `http://${hostOrReq}` : getBaseUrl(hostOrReq);
  const verifyUrl = `${baseUrl}/verify-email/?token=${encodeURIComponent(emailToken)}`;
  return renderEmailLayout({
    preheader: "Verify your XPSBank email address to unlock all banking features.",
    badge: "EMAIL VERIFICATION",
    title: "Verify your email address",
    greeting: `Hi ${firstName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Welcome to <strong>${BRAND_NAME}</strong>. Confirm your email address to activate full access to transfers, virtual cards, and account controls.</p>`,
    ctaLabel: "Verify Email Address",
    ctaUrl: verifyUrl,
  });
};

EmailObj.registrationMessage = (firstName, accountNumber, hostOrReq, emailToken) => {
  const baseUrl = typeof hostOrReq === "string" ? `http://${hostOrReq}` : getBaseUrl(hostOrReq);
  const verifyUrl = emailToken ? `${baseUrl}/verify-email/?token=${encodeURIComponent(emailToken)}` : `${baseUrl}/u/signin`;
  return renderEmailLayout({
    preheader: `Welcome to ${BRAND_NAME}! Your account number is ${accountNumber}.`,
    badge: "WELCOME TO XPSBANK",
    title: "Your XPSBank account is ready",
    greeting: `Welcome aboard, ${firstName}!`,
    bodyHtml: `<p style="margin:0 0 12px;">Your new <strong>${BRAND_NAME}</strong> digital banking profile has been created. Keep your account number safe—you can sign in using either your Account Number or Email.</p>`,
    highlightBox: `<div style="margin:20px 0;padding:18px;border-radius:14px;background-color:#0F1218;border:1px solid rgba(75,242,161,0.35);text-align:center;">
      <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#94A3B8;margin-bottom:6px;">Your Account Number</div>
      <div style="font-size:26px;font-weight:800;letter-spacing:0.12em;color:#4BF2A1;font-family:'SFMono-Regular',Consolas,monospace;">${escapeHtml(accountNumber)}</div>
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

EmailObj.depositMessage = (firstName, lastName, depositAmount, method = "Crypto", reference = "") =>
  renderEmailLayout({
    preheader: `Deposit request of $${Number(depositAmount).toLocaleString()} received.`,
    badge: "DEPOSIT RECEIVED",
    title: "Deposit Request Submitted",
    greeting: `Hello ${firstName} ${lastName},`,
    bodyHtml: `<p style="margin:0 0 12px;">We have received your funding submission. Once network confirmation and review are complete, your balance will update automatically.</p>`,
    details: [
      { label: "Reference", value: reference || "Pending Assignment" },
      { label: "Amount", value: `$${Number(depositAmount).toLocaleString()}` },
      { label: "Method", value: method },
      { label: "Status", value: "Pending Verification" },
      { label: "Date", value: new Date().toUTCString() },
    ],
  });

EmailObj.adminDepositMessage = (firstName, lastName, email, hash, method, depositAmount, reference = "") =>
  renderEmailLayout({
    preheader: `New deposit request of $${depositAmount} from ${firstName} ${lastName}`,
    badge: "ADMIN DEPOSIT ALERT",
    title: "New Deposit Verification Request",
    greeting: "Hello Admin,",
    bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(firstName)} ${escapeHtml(lastName)} submitted a deposit request for verification in AdminBro.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Customer", value: `${firstName} ${lastName} (${email})` },
      { label: "Amount", value: `$${Number(depositAmount).toLocaleString()}` },
      { label: "Method", value: method },
      { label: "Tx Hash / Reference", value: hash },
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
      { label: "Status", value: "Completed" },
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
    preheader: `Withdrawal of $${Number(amount).toLocaleString()} processed.`,
    badge: "WITHDRAWAL RECEIPT",
    title: "Withdrawal Processed",
    greeting: `Hello ${fullName},`,
    bodyHtml: `<p style="margin:0 0 12px;">Your withdrawal request has been completed from your ${BRAND_NAME} account.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(amount).toLocaleString()}` },
      { label: "Method", value: method },
      { label: "Destination", value: destination },
      { label: "Balance After", value: balanceAfter !== null ? `$${Number(balanceAfter).toLocaleString()}` : null },
      { label: "Status", value: "Completed" },
      { label: "Timestamp", value: new Date().toUTCString() },
    ],
  });

EmailObj.withdrawalMessageAdmin = (fullName, email, amount, method = "Bank", destination = "", reference = "") =>
  renderEmailLayout({
    preheader: `Withdrawal of $${amount} by ${fullName}`,
    badge: "ADMIN WITHDRAWAL ALERT",
    title: "Customer Withdrawal Completed",
    greeting: "Hello Admin,",
    bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(fullName)} (${escapeHtml(email)}) completed a withdrawal.</p>`,
    details: [
      { label: "Reference", value: reference },
      { label: "Amount", value: `$${Number(amount).toLocaleString()}` },
      { label: "Method", value: method },
      { label: "Destination", value: destination },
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
      { label: "Status", value: "Processing" },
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
    highlightBox: `<div style="margin:20px 0;padding:20px;border-radius:14px;background-color:#0F1218;border:1px solid rgba(75,242,161,0.35);text-align:center;">
      <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#94A3B8;margin-bottom:8px;">One-Time Passcode</div>
      <div style="font-size:34px;font-weight:800;letter-spacing:0.25em;color:#4BF2A1;font-family:'SFMono-Regular',Consolas,monospace;">${escapeHtml(otp)}</div>
    </div>`,
  });

module.exports = EmailObj;
