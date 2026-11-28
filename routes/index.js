const express = require("express");
const router = express.Router();

// INDEX CONTROLLERS
const {
  RenderHomePage,
  RenderAboutPage,
  RenderContactPage,
  RenderUltimateCheckingPage,
  RenderHealthSavingsPage,
  RenderIndividualRetirementPage,
  RenderOverdraftProtectionSweepsPage,
  RenderBusinessEssentialCheckingPage,
  RenderBusinessSavingsAccountPage,
  RenderHomeMortgageLoansPage,
  RenderPersonalLoansPage,
  RenderWorkingCapitalLoansPage,
  RenderInvestmentPropertyLoansPage,
  RenderCommercialRealEstateLoansPage,
  RenderBusinessTermLoansPage,
  RenderOnlineBankingPage,
  RenderWireTransfersPage,
  RenderLostCardsPage,
  SubmitContactMessage,
} = require("../controllers/Index");

router.get("/", RenderHomePage);

router.get("/about", RenderAboutPage);

router.get("/contact", RenderContactPage);
router.post("/contact", SubmitContactMessage);

router.get("/ultimate-checking", RenderUltimateCheckingPage);

router.get("/health-savings-account", RenderHealthSavingsPage);

router.get("/individual-retirement-account", RenderIndividualRetirementPage);

router.get("/overdraft-protection-sweeps", RenderOverdraftProtectionSweepsPage);

router.get("/business-essential-checking", RenderBusinessEssentialCheckingPage);

router.get("/business-savings-account", RenderBusinessSavingsAccountPage);

router.get("/home-mortgage-loans", RenderHomeMortgageLoansPage);

router.get("/personal-loans", RenderPersonalLoansPage);

router.get("/working-capital-loans", RenderWorkingCapitalLoansPage);

router.get("/investment-property-loans", RenderInvestmentPropertyLoansPage);

router.get(
  "/commercial-real-estate-loans",
  RenderCommercialRealEstateLoansPage
);

router.get("/business-term-loans", RenderBusinessTermLoansPage);

router.get("/business-term-loans", RenderBusinessTermLoansPage);

router.get("/online-banking", RenderOnlineBankingPage);

router.get("/wire-transfers", RenderWireTransfersPage);

router.get("/lost-cards", RenderLostCardsPage);

module.exports = router;
