const express = require("express");
const router = express.Router();
const { isLoggedIn, ensureTransactionsAllowed } = require("../middleware");

const {
  RenderWithdrawalView,
  RenderWithdrawalMethod,
  RenderCryptoWithdrawalView,
  RenderBankWithdrawalView,
  BankWithdrawalLogic,
  CryptoWithdrawalLogic,
} = require("../controllers/Withdraw");

router.get("/account/withdraw", isLoggedIn, RenderWithdrawalView);
router.post("/account/withdraw", isLoggedIn, ensureTransactionsAllowed, RenderWithdrawalMethod);

router.get("/account/withdraw/crypto", isLoggedIn, RenderCryptoWithdrawalView);
router.post("/account/withdraw/crypto", isLoggedIn, ensureTransactionsAllowed, CryptoWithdrawalLogic);

router.get("/account/withdraw/bank", isLoggedIn, RenderBankWithdrawalView);
router.post("/account/withdraw/bank", isLoggedIn, ensureTransactionsAllowed, BankWithdrawalLogic);

module.exports = router;
