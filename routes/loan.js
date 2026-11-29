const express = require("express");
const router = express.Router();
const { isLoggedIn, isVerified, ensureTransactionsAllowed } = require("../middleware");

const { RenderLoanView, LoanRequestLogic } = require("../controllers/Loan");

router.get("/account/loan", isLoggedIn, RenderLoanView);
router.post("/account/loan/request", isLoggedIn, isVerified, ensureTransactionsAllowed, LoanRequestLogic);

module.exports = router;
