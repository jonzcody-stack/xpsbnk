const User = require("../models/user");
const { sendEmail, successfulResetMessage, pinChangedMessage } = require("../utils/email");

exports.RenderResetForm = async (req, res) => {
  try {
    const user = await User.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      req.flash("error", "Password reset token is invalid or has expired.");
      return res.redirect("/u/forgot");
    }

    if (user.isBlocked) {
      req.flash("error", "This account is disabled. Please contact support@xpsbank.com.");
      return res.redirect("/u/signin");
    }

    return res.render("reset/reset", { token: req.params.token });
  } catch (err) {
    console.error("[RenderResetForm Error]", err);
    req.flash("error", "Unable to load password reset form.");
    return res.redirect("/u/forgot");
  }
};

exports.ResetPasswordLogic = async (req, res) => {
  try {
    const user = await User.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      req.flash("error", "Password reset token is invalid or has expired.");
      return res.redirect("/u/forgot");
    }

    if (user.isBlocked) {
      req.flash("error", "This account is disabled. Please contact support@xpsbank.com.");
      return res.redirect("/u/signin");
    }

    const password = String(req.body.password || "");
    const confirm = String(req.body.confirm || "");

    if (password.length < 8) {
      req.flash("error", "New password must be at least 8 characters long.");
      return res.redirect(`/reset/${req.params.token}`);
    }

    if (password !== confirm) {
      req.flash("error", "Passwords do not match.");
      return res.redirect(`/reset/${req.params.token}`);
    }

    await new Promise((resolve, reject) => {
      user.setPassword(password, (err) => {
        if (err) return reject(err);
        return resolve();
      });
    });

    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    await sendEmail({
      to: user.email,
      subject: "XPSBank — Password Successfully Changed",
      html: successfulResetMessage(user.fullName || user.firstName),
    });

    req.logIn(user, (err) => {
      if (err) {
        req.flash("success", "Password updated. Please sign in with your new password.");
        return res.redirect("/u/signin");
      }
      req.flash("success", "Your password has been successfully reset.");
      return res.redirect("/account/dashboard");
    });
  } catch (err) {
    console.error("[ResetPassword Error]", err);
    req.flash("error", "Could not reset password. Please try again.");
    return res.redirect("/u/forgot");
  }
};

exports.RenderResetPinForm = async (req, res) => {
  try {
    const user = await User.findOne({
      resetPinToken: req.params.token,
      resetPinExpires: { $gt: new Date() },
    });

    if (!user) {
      req.flash("error", "Security PIN reset token is invalid or has expired.");
      return res.redirect("/u/forgot-pin");
    }

    if (user.isBlocked) {
      req.flash("error", "This account is disabled. Please contact support@xpsbank.com.");
      return res.redirect("/u/signin");
    }

    return res.render("reset/reset-pin", { token: req.params.token });
  } catch (err) {
    console.error("[RenderResetPinForm Error]", err);
    req.flash("error", "Unable to load PIN reset form.");
    return res.redirect("/u/forgot-pin");
  }
};

exports.ResetPinLogic = async (req, res) => {
  try {
    const user = await User.findOne({
      resetPinToken: req.params.token,
      resetPinExpires: { $gt: new Date() },
    });

    if (!user) {
      req.flash("error", "Security PIN reset token is invalid or has expired.");
      return res.redirect("/u/forgot-pin");
    }

    if (user.isBlocked) {
      req.flash("error", "This account is disabled. Please contact support@xpsbank.com.");
      return res.redirect("/u/signin");
    }

    const pin = String(req.body.pin || "").trim();
    const confirmPin = String(req.body.confirmPin || "").trim();

    if (!/^\d{4}$/.test(pin)) {
      req.flash("error", "PIN must be exactly 4 numeric digits.");
      return res.redirect(`/reset-pin/${req.params.token}`);
    }

    if (pin !== confirmPin) {
      req.flash("error", "PIN and confirmation PIN do not match.");
      return res.redirect(`/reset-pin/${req.params.token}`);
    }

    user.pin = pin;
    user.resetPinToken = null;
    user.resetPinExpires = null;
    await user.save();

    await sendEmail({
      to: user.email,
      subject: "XPSBank — Security PIN Successfully Reset",
      html: pinChangedMessage(user.fullName || user.firstName),
    });

    req.flash("success", "Your 4-digit security PIN has been reset. You can now sign in.");
    return res.redirect("/u/signin");
  } catch (err) {
    console.error("[ResetPin Error]", err);
    req.flash("error", "Could not reset PIN. Please try again.");
    return res.redirect("/u/forgot-pin");
  }
};
