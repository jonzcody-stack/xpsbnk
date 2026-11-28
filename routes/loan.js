const express = require("express");
const router = express.Router();
const { isLoggedIn, ensureTransactionsAllowed } = require("../middleware");

const { RenderLoanView, LoanRequestLogic } = require("../controllers/Loan");

router.get("/account/loan", isLoggedIn, RenderLoanView);
router.post("/account/loan/request", isLoggedIn, ensureTransactionsAllowed, LoanRequestLogic);

module.exports = router;
