exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
    req.flash("error", "Please sign in to access your XPSBank account.");
    return res.redirect("/u/signin");
  }

  if (req.user.isBlocked) {
    const logoutFn = req.logout.bind(req);
    const finishRedirect = () => {
      req.flash(
        "error",
        "Your account has been disabled. Please contact XPSBank support (support@xpsbank.com)."
      );
      return res.redirect("/u/signin");
    };
    if (logoutFn.length > 0) {
      return logoutFn(() => finishRedirect());
    }
    logoutFn();
    return finishRedirect();
  }

  return next();
};

exports.UNVERIFIED_DOMESTIC_TRANSFER_LIMIT = 500;

exports.isVerified = (req, res, next) => {
  if (req.user && req.user.isVerified === true) {
    return next();
  }
  const msg =
    "Account verification required: please verify your email in Profile to unlock wire transfers, withdrawals, virtual cards, and loan applications.";
  if (req.xhr || (req.headers.accept && req.headers.accept.includes("application/json"))) {
    return res.status(403).json({ ok: false, error: msg });
  }
  req.flash("warning", msg);
  const referer = req.get("Referrer") || "";
  if (referer.includes("/account/")) {
    return res.redirect("back");
  }
  return res.redirect("/account/profile");
};

exports.ensureTransactionsAllowed = (req, res, next) => {
  if (req.user && req.user.transactionsDisabled) {
    const reason =
      req.user.transactionDisabledReason ||
      "Transactions are currently disabled on your account. Please contact XPSBank support.";
    if (req.xhr || (req.headers.accept && req.headers.accept.includes("application/json"))) {
      return res.status(403).json({ ok: false, error: reason });
    }
    req.flash("error", reason);
    return res.redirect("back");
  }
  return next();
};
