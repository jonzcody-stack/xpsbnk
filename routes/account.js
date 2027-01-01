const express = require("express");
const router = express.Router();
const upload = require("../utils/multer");
const { isLoggedIn } = require("../middleware");

const {
  RenderDashboardView,
  RenderProfileView,
  UpdateProfileLogic,
  UpdateAvatarLogic,
  UpdatePasswordLogic,
  UpdatePinLogic,
  RenderAccountHistoryView,
  RenderProfileUpdateView,
  RenderAccountManagerView,
  MarkNotificationReadLogic,
  MarkAllNotificationsReadLogic,
} = require("../controllers/Account");

const handleAvatarUpload = (redirectTo) => (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      req.flash("error", err.message || "Unable to process uploaded image.");
      if (req.session && typeof req.session.save === "function") {
        return req.session.save(() => res.redirect(redirectTo));
      }
      return res.redirect(redirectTo);
    }
    return next();
  });
};

router.get("/account/dashboard", isLoggedIn, RenderDashboardView);

// TRANSACTIONS & STATEMENT VIEW (alias both /history and /transactions and /statement)
router.get("/account/history", isLoggedIn, RenderAccountHistoryView);
router.get("/account/transactions", isLoggedIn, RenderAccountHistoryView);
router.get("/account/statement", isLoggedIn, RenderAccountHistoryView);

// PROFILE & SECURITY ROUTES
router.get("/account/profile", isLoggedIn, RenderProfileView);
router.get("/account/profile/update", isLoggedIn, RenderProfileUpdateView);

router.post(
  "/account/profile/avatar",
  isLoggedIn,
  handleAvatarUpload("/account/profile"),
  UpdateAvatarLogic
);

router.put(
  "/account/profile/update/:id",
  isLoggedIn,
  handleAvatarUpload("/account/profile/update"),
  UpdateProfileLogic
);

router.post(
  "/account/profile/update/:id",
  isLoggedIn,
  handleAvatarUpload("/account/profile/update"),
  UpdateProfileLogic
);

router.post("/account/profile/change-password", isLoggedIn, UpdatePasswordLogic);
router.post("/account/profile/change-pin", isLoggedIn, UpdatePinLogic);

router.post("/account/notifications/read-all", isLoggedIn, MarkAllNotificationsReadLogic);
router.post("/account/notifications/:notifId/read", isLoggedIn, MarkNotificationReadLogic);

router.get("/account/account-manager", isLoggedIn, RenderAccountManagerView);

module.exports = router;
