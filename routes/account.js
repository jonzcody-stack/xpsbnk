const express = require("express");
const router = express.Router();
const upload = require("../utils/multer");
const { isLoggedIn } = require("../middleware");

const {
  RenderDashboardView,
  RenderProfileView,
  UpdateProfileLogic,
  UpdatePasswordLogic,
  UpdatePinLogic,
  RenderAccountHistoryView,
  RenderProfileUpdateView,
  RenderAccountManagerView,
} = require("../controllers/Account");

router.get("/account/dashboard", isLoggedIn, RenderDashboardView);

// TRANSACTIONS & STATEMENT VIEW (alias both /history and /transactions and /statement)
router.get("/account/history", isLoggedIn, RenderAccountHistoryView);
router.get("/account/transactions", isLoggedIn, RenderAccountHistoryView);
router.get("/account/statement", isLoggedIn, RenderAccountHistoryView);

// PROFILE & SECURITY ROUTES
router.get("/account/profile", isLoggedIn, RenderProfileView);
router.get("/account/profile/update", isLoggedIn, RenderProfileUpdateView);

router.put(
  "/account/profile/update/:id",
  isLoggedIn,
  upload.single("image"),
  UpdateProfileLogic
);

router.post("/account/profile/change-password", isLoggedIn, UpdatePasswordLogic);
router.post("/account/profile/change-pin", isLoggedIn, UpdatePinLogic);

router.get("/account/account-manager", isLoggedIn, RenderAccountManagerView);

module.exports = router;
