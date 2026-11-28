const crypto = require("crypto");
const User = require("../models/user");
const { sendEmail, passwordResetMessage } = require("../utils/email");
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
      req.flash(
        "warning",
        "We generated your reset request, but our email service is temporarily unavailable. Please try again shortly or contact support@xpsbank.com."
      );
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
