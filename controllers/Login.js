const User = require("../models/user");
const { Login } = require("../utils/helpers");

exports.RenderSignInForm = (req, res) => {
  if (req.user) {
    return res.redirect("/account/dashboard");
  }
  const newAccountBanner = req.session.newAccountBanner || null;
  if (req.session.newAccountBanner) {
    delete req.session.newAccountBanner;
  }
  return res.render("auth/signin", { newAccountBanner });
};

exports.SignInLogic = async (req, res, next) => {
  try {
    const rawIdentifier = String(req.body.accountNumber || req.body.identifier || "").trim();
    const password = String(req.body.password || "");

    if (!rawIdentifier || !password) {
      req.flash("error", "Please enter your Account Number (or Email) and Password.");
      return res.redirect("/u/signin");
    }

    let targetUser = null;
    if (rawIdentifier.includes("@")) {
      targetUser = await User.findOne({ email: rawIdentifier.toLowerCase() });
    } else if (/^\d+$/.test(rawIdentifier)) {
      targetUser = await User.findOne({ accountNumber: Number(rawIdentifier) });
    }

    if (!targetUser) {
      req.flash("error", "The credentials you entered do not match our records.");
      return res.redirect("/u/signin");
    }

    if (targetUser.isBlocked) {
      req.flash(
        "error",
        "Your account has been disabled by an administrator. You cannot sign in at this time. Contact support@xpsbank.com."
      );
      return res.redirect("/u/signin");
    }

    const authenticate = User.authenticate();
    authenticate(targetUser.accountNumber, password, (err, user) => {
      if (err) {
        console.error("[SignIn Auth Error]", err);
        req.flash("error", "Authentication service error. Please try again.");
        return res.redirect("/u/signin");
      }
      if (!user) {
        req.flash("error", "Invalid Account Number/Email or Password.");
        return res.redirect("/u/signin");
      }

      if (user.isBlocked) {
        req.flash(
          "error",
          "Your account has been disabled by an administrator. You cannot sign in."
        );
        return res.redirect("/u/signin");
      }

      const hasPin = user.pin !== undefined && user.pin !== null && String(user.pin).trim() !== "";
      if (!hasPin) {
        return Login(user, req, res);
      }

      req.session.pendingPinAccount = user.accountNumber;
      return res.redirect(`/verify-identity?accountNumber=${user.accountNumber}`);
    });
  } catch (err) {
    console.error("[SignIn Error]", err);
    req.flash("error", "Something went wrong while signing in. Please try again.");
    return res.redirect("/u/signin");
  }
};

exports.RenderVerifyPinPage = (req, res) => {
  if (req.user) {
    return res.redirect("/account/dashboard");
  }
  const accountNumber = req.query.accountNumber || req.session.pendingPinAccount || "";
  if (!accountNumber) {
    req.flash("error", "Please sign in first.");
    return res.redirect("/u/signin");
  }
  return res.render("auth/verify-pin", { accountNumber });
};

exports.VerifyPin = async (req, res) => {
  try {
    const accountNumberRaw = req.body.accountNumber || req.session.pendingPinAccount;
    const pinRaw = String(req.body.pin || "").trim();

    if (!accountNumberRaw || !/^\d{4}$/.test(pinRaw)) {
      req.flash("error", "Please enter your valid 4-digit security PIN.");
      return res.redirect(`/verify-identity?accountNumber=${encodeURIComponent(accountNumberRaw || "")}`);
    }

    const user = await User.findOne({ accountNumber: Number(accountNumberRaw) });
    if (!user) {
      req.flash("error", "Account session expired. Please sign in again.");
      return res.redirect("/u/signin");
    }

    if (user.isBlocked) {
      req.flash(
        "error",
        "Your account has been disabled by an administrator. You cannot log in."
      );
      return res.redirect("/u/signin");
    }

    const storedPin = String(user.pin || "").padStart(4, "0");
    if (storedPin === pinRaw) {
      delete req.session.pendingPinAccount;
      return Login(user, req, res);
    }

    req.flash("error", "Incorrect PIN. Please try again.");
    return res.redirect(`/verify-identity?accountNumber=${user.accountNumber}`);
  } catch (err) {
    console.error("[VerifyPin Error]", err);
    req.flash("error", "Could not verify PIN. Please try again.");
    return res.redirect("/u/signin");
  }
};

exports.SignOutLogic = (req, res) => {
  const finish = () => {
    req.flash("success", "You have securely signed out of XPSBank.");
    return res.redirect("/u/signin");
  };
  if (req.logout.length > 0) {
    return req.logout(() => finish());
  }
  req.logout();
  return finish();
};
