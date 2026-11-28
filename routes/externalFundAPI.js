const express = require("express"),
  router = express.Router();

const {
  FundExternalWallet,
  PurhaseTruck,
} = require("../controllers/ExternalFundAPI");

router.post("/fund-api/", FundExternalWallet);

router.post("/purchase-truck/", PurhaseTruck);

module.exports = router;


