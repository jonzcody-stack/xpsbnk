const express = require("express");
const router = express.Router();
const { isLoggedIn, isVerified, ensureTransactionsAllowed } = require("../middleware");

const {
  RenderDomesticTransferView,
  DomesticTransferLogic,
  RenderWireTransferView,
  WireTransferLogic,
  GenerateOtpLogic,
} = require("../controllers/Transfer");

router.get("/account/domestic-transfer", isLoggedIn, RenderDomesticTransferView);
router.post("/account/domestic-transfer", isLoggedIn, ensureTransactionsAllowed, DomesticTransferLogic);

router.get("/account/wire-transfer", isLoggedIn, RenderWireTransferView);
router.post("/account/wire-transfer", isLoggedIn, isVerified, ensureTransactionsAllowed, WireTransferLogic);

router.post("/account/generate-otp", isLoggedIn, ensureTransactionsAllowed, GenerateOtpLogic);

module.exports = router;
