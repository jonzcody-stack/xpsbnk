const crypto = require("crypto");
const User = require("../models/user");
const { sendEmail, passwordResetMessage, pinResetMessage, getBaseUrl } = require("../utils/email");
const { isValidEmail } = require("../utils/helpers");

exports.PasswordResetForm = (req, res) => {
  res.render("reset/forgot");
};

exports.PasswordResetLogic = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email || !isValidEmail(email)) {
      req.flash("error", "Please enter a valid email address.");
      return res.redirect("/u/forgot");
    }

    const user = await User.findOne({ email });
    if (!user) {
      req.flash("error", "No registered XPSBank account found with that email address.");
      return res.redirect("/u/forgot");
    }

    if (user.isBlocked) {
      req.flash("error", "This account is disabled. Please contact support@xpsbank.com.");
      return res.redirect("/u/forgot");
    }

    const token = crypto.randomBytes(24).toString("hex");
    user.resetPasswordToken = token;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const emailResult = await sendEmail({
      to: user.email,
      subject: "XPSBank — Password Reset Request",
      html: passwordResetMessage(req, token),
    });

    if (!emailResult.ok) {
      const resetUrl = `${getBaseUrl(req)}/reset/${token}`;
      if (emailResult.reason === "smtp_key_instead_of_api_key") {
        console.log(`[XPSBank Password Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          "Brevo is misconfigured: BREVO_API_KEY must be a v3 API key (xkeysib-...), not an SMTP key (xsmtpsib-...)."
        );
      } else if (emailResult.ipBlocked) {
        console.log(`[XPSBank Password Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          "Brevo blocked the request due to Authorised IPs restriction. Disable IP restriction in Brevo Security settings and retry."
        );
      } else if (emailResult.unverifiedSender) {
        console.log(`[XPSBank Password Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          `Sender email (${emailResult.senderEmail || "your configured sender"}) is not yet verified in Brevo. Verify it in Brevo under Senders & IP, then retry.`
        );
      } else if (emailResult.authError) {
        console.log(`[XPSBank Password Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          "Brevo rejected the API key (HTTP 401). Please check BREVO_API_KEY and Authorised IPs in your Brevo dashboard."
        );
      } else if (emailResult.fallback) {
        console.log(`[XPSBank Password Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          "Email service is not configured yet. Add BREVO_API_KEY and BREVO_SENDER_EMAIL in Render environment variables."
        );
      } else {
        req.flash(
          "warning",
          "We generated your reset request, but our email service is temporarily unavailable. Please try again shortly or contact support@xpsbank.com."
        );
      }
      return res.redirect("/u/forgot");
    }

    req.flash("success", `Password reset instructions have been sent to ${user.email}.`);
    return res.redirect("/u/forgot");
  } catch (err) {
    console.error("[ForgotPassword Error]", err);
    req.flash("error", "Something went wrong. Please try again.");
    return res.redirect("/u/forgot");
  }
};

exports.PinResetForm = (req, res) => {
  res.render("reset/forgot-pin");
};

exports.PinResetLogic = async (req, res) => {
  try {
    const identifier = String(req.body.identifier || req.body.email || "").trim();
    if (!identifier) {
      req.flash("error", "Please enter your registered email address or account number.");
      return res.redirect("/u/forgot-pin");
    }

    let user = null;
    if (identifier.includes("@")) {
      if (!isValidEmail(identifier.toLowerCase())) {
        req.flash("error", "Please enter a valid email address.");
        return res.redirect("/u/forgot-pin");
      }
      user = await User.findOne({ email: identifier.toLowerCase() });
    } else if (/^\d+$/.test(identifier)) {
      user = await User.findOne({ accountNumber: Number(identifier) });
    }

    if (!user) {
      req.flash("error", "No registered XPSBank account found matching those details.");
      return res.redirect("/u/forgot-pin");
    }

    if (user.isBlocked) {
      req.flash("error", "This account is disabled. Please contact support@xpsbank.com.");
      return res.redirect("/u/forgot-pin");
    }

    const token = crypto.randomBytes(24).toString("hex");
    user.resetPinToken = token;
    user.resetPinExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const emailResult = await sendEmail({
      to: user.email,
      subject: "XPSBank — Security PIN Reset Request",
      html: pinResetMessage(req, token, user.firstName),
    });

    if (!emailResult.ok) {
      const resetUrl = `${getBaseUrl(req)}/reset-pin/${token}`;
      if (emailResult.reason === "smtp_key_instead_of_api_key") {
        console.log(`[XPSBank PIN Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          "Brevo is misconfigured: BREVO_API_KEY must be a v3 API key (xkeysib-...), not an SMTP key (xsmtpsib-...)."
        );
      } else if (emailResult.ipBlocked) {
        console.log(`[XPSBank PIN Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          "Brevo blocked the request due to Authorised IPs restriction. Disable IP restriction in Brevo Security settings and retry."
        );
      } else if (emailResult.unverifiedSender) {
        console.log(`[XPSBank PIN Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          `Sender email (${emailResult.senderEmail || "your configured sender"}) is not yet verified in Brevo. Verify it in Brevo under Senders & IP, then retry.`
        );
      } else if (emailResult.authError) {
        console.log(`[XPSBank PIN Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          "Brevo rejected the API key (HTTP 401). Please check BREVO_API_KEY and Authorised IPs in your Brevo dashboard."
        );
      } else if (emailResult.fallback) {
        console.log(`[XPSBank PIN Reset URL for ${user.email}]: ${resetUrl}`);
        req.flash(
          "warning",
          "Email service is not configured yet. Add BREVO_API_KEY and BREVO_SENDER_EMAIL in Render environment variables."
        );
      } else {
        req.flash(
          "warning",
          "We generated your PIN reset request, but our email service is temporarily unavailable. Please try again shortly."
        );
      }
      return res.redirect("/u/forgot-pin");
    }

    req.flash("success", `Security PIN reset instructions have been sent to ${user.email}.`);
    return res.redirect("/u/forgot-pin");
  } catch (err) {
    console.error("[ForgotPin Error]", err);
    req.flash("error", "Something went wrong. Please try again.");
    return res.redirect("/u/forgot-pin");
  }
};
