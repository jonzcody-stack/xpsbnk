const User = require("../models/user");
const { sendEmail, successfulResetMessage } = require("../utils/email");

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
