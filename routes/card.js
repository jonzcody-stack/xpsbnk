const express = require("express");
const router = express.Router();
const { isLoggedIn, isVerified, ensureTransactionsAllowed } = require("../middleware");

const {
  RenderVirtualCardView,
  CardRequestLogic,
  ToggleCardFreezeLogic,
} = require("../controllers/Card");

router.get("/account/virtual-card", isLoggedIn, RenderVirtualCardView);
router.post("/account/virtual-card/create", isLoggedIn, isVerified, ensureTransactionsAllowed, CardRequestLogic);
router.post("/account/virtual-card/toggle-freeze", isLoggedIn, isVerified, ensureTransactionsAllowed, ToggleCardFreezeLogic);

module.exports = router;
