const express = require("express");
const router = express.Router();
const { isLoggedIn, ensureTransactionsAllowed } = require("../middleware");

const { RenderFundAccountView, FundAccountLogic } = require("../controllers/Fund");

router.get("/account/fund-account", isLoggedIn, RenderFundAccountView);
router.post("/account/fund-account", isLoggedIn, ensureTransactionsAllowed, FundAccountLogic);

module.exports = router;
