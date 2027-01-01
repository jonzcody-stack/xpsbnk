const crypto = require("crypto");
const User = require("../models/user");
const { sendEmail, passwordResetMessage, pinResetMessage, getBaseUrl } = require("../utils/email");
const { isValidEmail } = require("../utils/helpers");

function handleResetEmailFailure({ req, emailResult, userEmail, resetUrl, label }) {
  if (emailResult.accountInactive) {
    console.log(`[XPSBank ${label} URL for ${userEmail}]: ${resetUrl}`);
    req.flash(
      "warning",
      "Mailjet account sending is not yet activated. Complete sender/account verification or contact Mailjet support."
    );
  } else if (emailResult.unverifiedSender) {
    console.log(`[XPSBank ${label} URL for ${userEmail}]: ${resetUrl}`);
    req.flash(
      "warning",
      `Sender email (${emailResult.senderEmail || "your configured sender"}) is not yet verified in Mailjet. Verify it in your Mailjet dashboard, then retry.`
    );
  } else if (emailResult.authError) {
    console.log(`[XPSBank ${label} URL for ${userEmail}]: ${resetUrl}`);
    req.flash(
      "warning",
      "Mailjet rejected the API credentials (HTTP 401). Please verify MAILJET_API_KEY and MAILJET_SECRET_KEY in Render environment variables."
    );
  } else if (emailResult.fallback) {
    console.log(`[XPSBank ${label} URL for ${userEmail}]: ${resetUrl}`);
    req.flash(
      "warning",
      "Email service is not configured yet. Add MAILJET_API_KEY, MAILJET_SECRET_KEY, and MAILJET_SENDER_EMAIL in Render environment variables."
    );
  } else {
    console.error(`[XPSBank ${label} Email Failed for ${userEmail}]: ${emailResult.error || "Unknown error"}`);
    req.flash(
      "warning",
      "We generated your reset request, but our email service is temporarily unavailable. Please try again shortly or contact support@xpsbank.com."
    );
  }
}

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
      handleResetEmailFailure({
        req,
        emailResult,
        userEmail: user.email,
        resetUrl,
        label: "Password Reset",
      });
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
      handleResetEmailFailure({
        req,
        emailResult,
        userEmail: user.email,
        resetUrl,
        label: "PIN Reset",
      });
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
