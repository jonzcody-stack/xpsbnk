const fs = require("fs");
const User = require("../models/user");
const cloudinary = require("../utils/cloudinary");
const { sendEmail, successfulResetMessage, pinChangedMessage } = require("../utils/email");
const { sanitizeText, isValidEmail } = require("../utils/helpers");
const { syncApprovedCard } = require("./Card");
const { ensureUserRoutingNumbers, reconcileUserLedger } = require("../utils/ledger");

exports.RenderDashboardView = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    await syncApprovedCard(user);
    const routingChanged = await ensureUserRoutingNumbers(user, User);
    const ledgerResult = reconcileUserLedger(user, { source: "dashboard" });

    if (routingChanged || ledgerResult.changed) {
      user.markModified("deposits");
      user.markModified("withdrawals");
      user.markModified("loans");
      user.markModified("transactions");
      user.markModified("notifications");
      await user.save();
      req.user = user;
      if (res.locals) res.locals.currentUser = user;
    }

    return res.render("account/dashboard");
  } catch (err) {
    console.error("[RenderDashboard Error]", err);
    req.flash("error", "Unable to load dashboard right now. Please try again.");
    return res.redirect("/");
  }
};

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const isSafeAvatarDataUrl = (val) => {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 1500000 &&
    /^data:image\/(jpeg|jpg|png|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  );
};

const flushSession = (req) =>
  new Promise((resolve) => {
    if (req.session && typeof req.session.save === "function") {
      return req.session.save(() => resolve());
    }
    return resolve();
  });

async function applyAvatarFromRequest(req, user) {
  const inlineDataUrl =
    req.body && typeof req.body.avatarDataUrl === "string"
      ? req.body.avatarDataUrl.trim()
      : "";

  let fileBuffer = null;
  let fileMime = "image/jpeg";

  if (req.file) {
    if (Buffer.isBuffer(req.file.buffer) && req.file.buffer.length > 0) {
      fileBuffer = req.file.buffer;
    } else if (req.file.path && fs.existsSync(req.file.path)) {
      try {
        fileBuffer = fs.readFileSync(req.file.path);
      } catch (_) {}
    }
    if (req.file.mimetype && req.file.mimetype.startsWith("image/") && !req.file.mimetype.includes("svg")) {
      fileMime = req.file.mimetype;
    }
  }

  const uploadSource = fileBuffer
    ? `data:${fileMime};base64,${fileBuffer.toString("base64")}`
    : isSafeAvatarDataUrl(inlineDataUrl)
      ? inlineDataUrl
      : "";

  if (!uploadSource) {
    return { uploaded: false, noFile: true };
  }

  if (isCloudinaryConfigured()) {
    try {
      if (user.cloudinary_id) {
        await cloudinary.uploader.destroy(user.cloudinary_id).catch(() => {});
      }
      const result = await cloudinary.uploader.upload(uploadSource, {
        folder: `XPSBank/users/${user.unique_id}`,
        transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
      });
      if (result && (result.secure_url || result.url)) {
        user.avatar = result.secure_url || result.url;
        user.cloudinary_id = result.public_id || "";
        return { uploaded: true, source: "cloudinary" };
      }
    } catch (uploadErr) {
      const msg =
        (uploadErr && (uploadErr.message || (uploadErr.error && uploadErr.error.message))) ||
        String(uploadErr);
      console.error("[Cloudinary Upload Fallback]", msg);
    }
  }

  if (isSafeAvatarDataUrl(inlineDataUrl)) {
    user.avatar = inlineDataUrl;
    user.cloudinary_id = "";
    return { uploaded: true, source: "compressed-data-url" };
  }

  const browserRenderableMime = /^image\/(jpeg|jpg|png|webp|gif|avif)$/i.test(fileMime);
  if (fileBuffer && fileBuffer.length <= 1024 * 1024 && browserRenderableMime) {
    user.avatar = `data:${fileMime};base64,${fileBuffer.toString("base64")}`;
    user.cloudinary_id = "";
    return { uploaded: true, source: "inline-file" };
  }

  return {
    uploaded: false,
    error:
      "Profile photo could not be processed (image too large or unsupported format without cloud storage). Please try a JPG, PNG, or WebP photo.",
  };
}

exports.RenderAccountHistoryView = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      const ledgerResult = reconcileUserLedger(user, { source: "dashboard" });
      if (ledgerResult.changed) {
        user.markModified("deposits");
        user.markModified("withdrawals");
        user.markModified("loans");
        user.markModified("transactions");
        user.markModified("notifications");
        await user.save();
      }
      req.user = user;
      if (res.locals) res.locals.currentUser = user;
    }
  } catch (err) {
    console.error("[RenderAccountHistory Error]", err);
  }
  return res.render("account/history");
};

exports.RenderProfileView = async (req, res) => {
  try {
    const freshUser = await User.findById(req.user._id);
    if (freshUser) {
      req.user = freshUser;
      res.locals.currentUser = freshUser;
    }
  } catch (_) {}
  res.render("account/profile");
};

exports.RenderProfileUpdateView = async (req, res) => {
  try {
    const freshUser = await User.findById(req.user._id);
    if (freshUser) {
      req.user = freshUser;
      res.locals.currentUser = freshUser;
    }
  } catch (_) {}
  res.render("account/update-profile");
};

exports.UpdateAvatarLogic = async (req, res) => {
  const cleanupTempFile = () => {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (_) {}
    }
  };

  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      cleanupTempFile();
      req.flash("error", "Account not found.");
      return res.redirect("/u/signin");
    }

    const avatarResult = await applyAvatarFromRequest(req, user);
    cleanupTempFile();

    if (!avatarResult.uploaded) {
      req.flash(
        "error",
        avatarResult.error || "Please select a valid JPG, PNG, or WebP image to upload."
      );
      return res.redirect("/account/profile");
    }

    await user.save();
    req.user = user;
    if (res.locals) res.locals.currentUser = user;
    req.flash("success", "Your profile picture has been updated.");
    await flushSession(req);
    return res.redirect("/account/profile");
  } catch (err) {
    cleanupTempFile();
    console.error("[UpdateAvatar Error]", err);
    req.flash("error", "Unable to update profile picture right now. Please try again.");
    return res.redirect("/account/profile");
  }
};

exports.UpdateProfileLogic = async (req, res) => {
  const userId = req.params.id;
  if (String(req.user._id) !== String(userId)) {
    req.flash("error", "Unauthorized profile update attempt.");
    return res.redirect("/account/profile");
  }

  const cleanupTempFile = () => {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (_) {}
    }
  };

  try {
    const user = await User.findById(userId);
    if (!user) {
      cleanupTempFile();
      req.flash("error", "Account not found.");
      return res.redirect("/u/signin");
    }

    const input = req.body.data || req.body || {};
    const firstName = sanitizeText(input.firstName || user.firstName);
    const lastName = sanitizeText(input.lastName || user.lastName);
    const email = sanitizeText(input.email || user.email).toLowerCase();
    const phone = sanitizeText(input.phone || user.phone);
    const dateOfBirth = sanitizeText(input.dateOfBirth || user.dateOfBirth);
    const gender = sanitizeText(input.gender || user.gender);
    const residentialAddress = sanitizeText(input.residentialAddress || user.residentialAddress);
    const country = sanitizeText(input.country || user.country);
    const city = sanitizeText(input.city !== undefined ? input.city : user.city);
    const state = sanitizeText(input.state !== undefined ? input.state : user.state);
    const zipCode = sanitizeText(input.zipCode !== undefined ? input.zipCode : user.zipCode);
    const occupation = sanitizeText(input.occupation !== undefined ? input.occupation : user.occupation);

    if (!firstName || !lastName || !email || !phone || !residentialAddress || !country) {
      cleanupTempFile();
      req.flash("error", "First name, last name, email, phone, address, and country are required.");
      return res.redirect("/account/profile/update");
    }

    if (!isValidEmail(email)) {
      cleanupTempFile();
      req.flash("error", "Please provide a valid email address.");
      return res.redirect("/account/profile/update");
    }

    if (email !== user.email) {
      const existing = await User.findOne({ email, _id: { $ne: user._id } });
      if (existing) {
        cleanupTempFile();
        req.flash("error", "That email address is already linked to another account.");
        return res.redirect("/account/profile/update");
      }
    }

    const avatarResult = await applyAvatarFromRequest(req, user);
    cleanupTempFile();
    if (avatarResult.error) {
      req.flash("error", avatarResult.error);
      return res.redirect("/account/profile/update");
    }

    user.firstName = firstName;
    user.lastName = lastName;
    user.email = email;
    user.phone = phone;
    user.dateOfBirth = dateOfBirth;
    user.gender = gender;
    user.residentialAddress = residentialAddress;
    user.country = country;
    user.city = city;
    user.state = state;
    user.zipCode = zipCode;
    user.occupation = occupation;

    if (user.card) {
      user.card.cardHolder = `${firstName} ${lastName}`.toUpperCase();
    }

    await user.save();
    req.user = user;
    if (res.locals) res.locals.currentUser = user;
    req.flash("success", "Your XPSBank profile has been updated.");
    await flushSession(req);
    return res.redirect("/account/profile");
  } catch (err) {
    cleanupTempFile();
    console.error("[UpdateProfile Error]", err);
    req.flash("error", "Something went wrong updating your profile. Please try again.");
    return res.redirect("/account/profile/update");
  }
};

exports.UpdatePasswordLogic = async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    if (!currentPassword || !newPassword || !confirmPassword) {
      req.flash("error", "Please complete all password fields.");
      return res.redirect("/account/profile#security");
    }

    if (newPassword.length < 8) {
      req.flash("error", "New password must be at least 8 characters long.");
      return res.redirect("/account/profile#security");
    }

    if (newPassword !== confirmPassword) {
      req.flash("error", "New password and confirmation do not match.");
      return res.redirect("/account/profile#security");
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    await new Promise((resolve, reject) => {
      user.changePassword(currentPassword, newPassword, (err) => {
        if (err) return reject(err);
        return resolve();
      });
    });

    await sendEmail({
      to: user.email,
      subject: "XPSBank — Password Changed",
      html: successfulResetMessage(user.fullName || user.firstName),
    });

    req.flash("success", "Your password has been updated securely.");
    return res.redirect("/account/profile");
  } catch (err) {
    console.error("[UpdatePassword Error]", err);
    const msg =
      err && err.name === "IncorrectPasswordError"
        ? "Current password is incorrect."
        : "Could not update password. Please verify your current password.";
    req.flash("error", msg);
    return res.redirect("/account/profile#security");
  }
};

exports.UpdatePinLogic = async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPin = String(req.body.newPin || "").trim();
    const confirmPin = String(req.body.confirmPin || "").trim();

    if (!currentPassword || !newPin || !confirmPin) {
      req.flash("error", "Please enter your current password and new 4-digit PIN.");
      return res.redirect("/account/profile#security");
    }

    if (!/^\d{4}$/.test(newPin)) {
      req.flash("error", "PIN must be exactly 4 numeric digits.");
      return res.redirect("/account/profile#security");
    }

    if (newPin !== confirmPin) {
      req.flash("error", "New PIN and confirmation PIN do not match.");
      return res.redirect("/account/profile#security");
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const authResult = await new Promise((resolve) => {
      user.authenticate(currentPassword, (err, model) => {
        if (err || !model) return resolve(false);
        return resolve(true);
      });
    });

    if (!authResult) {
      req.flash("error", "Current password verification failed. PIN was not changed.");
      return res.redirect("/account/profile#security");
    }

    user.pin = newPin;
    await user.save();

    await sendEmail({
      to: user.email,
      subject: "XPSBank — Security PIN Updated",
      html: pinChangedMessage(user.fullName || user.firstName),
    });

    req.flash("success", "Your 4-digit security PIN has been updated.");
    return res.redirect("/account/profile");
  } catch (err) {
    console.error("[UpdatePin Error]", err);
    req.flash("error", "Unable to update PIN right now. Please try again.");
    return res.redirect("/account/profile#security");
  }
};

exports.MarkNotificationReadLogic = async (req, res) => {
  const wantsJson =
    req.xhr || (req.headers.accept && req.headers.accept.includes("application/json"));
  try {
    const notifId = String(req.params.notifId || "").trim();
    const user = await User.findById(req.user._id);
    if (!user) {
      if (wantsJson) return res.status(401).json({ ok: false, error: "Session expired." });
      return res.redirect("/u/signin");
    }

    const notifications = Array.isArray(user.notifications) ? user.notifications : [];
    const target = notifications.find((n) => n && String(n._id) === notifId);
    if (!target) {
      if (wantsJson) return res.status(404).json({ ok: false, error: "Notification not found." });
      return res.redirect("back");
    }

    if (target.status !== "read") {
      target.status = "read";
      user.markModified("notifications");
      await user.save();
    }

    const unreadCount = notifications.filter((n) => n && n.status !== "read").length;
    req.user = user;
    if (res.locals) res.locals.currentUser = user;

    if (wantsJson) {
      return res.json({ ok: true, unreadCount });
    }
    return res.redirect("back");
  } catch (err) {
    console.error("[MarkNotificationRead Error]", err);
    if (wantsJson) return res.status(500).json({ ok: false, error: "Could not update notification." });
    req.flash("error", "Could not update notification.");
    return res.redirect("back");
  }
};

exports.MarkAllNotificationsReadLogic = async (req, res) => {
  const wantsJson =
    req.xhr || (req.headers.accept && req.headers.accept.includes("application/json"));
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      if (wantsJson) return res.status(401).json({ ok: false, error: "Session expired." });
      return res.redirect("/u/signin");
    }

    const notifications = Array.isArray(user.notifications) ? user.notifications : [];
    let changed = false;
    notifications.forEach((n) => {
      if (n && n.status !== "read") {
        n.status = "read";
        changed = true;
      }
    });

    if (changed) {
      user.markModified("notifications");
      await user.save();
    }

    req.user = user;
    if (res.locals) res.locals.currentUser = user;

    if (wantsJson) {
      return res.json({ ok: true, unreadCount: 0 });
    }
    req.flash("success", "All notifications marked as read.");
    return res.redirect("back");
  } catch (err) {
    console.error("[MarkAllNotificationsRead Error]", err);
    if (wantsJson) return res.status(500).json({ ok: false, error: "Could not mark notifications as read." });
    req.flash("error", "Could not mark notifications as read.");
    return res.redirect("back");
  }
};

exports.RenderAccountManagerView = (req, res) => {
  res.render("account/account-manager");
};
