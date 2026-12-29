const User = require("../models/user");
const {
  sendEmail,
  depositMessage,
  adminDepositMessage,
  SUPPORT_EMAIL,
} = require("../utils/email");
const { generateReference, sanitizeText } = require("../utils/helpers");

const CRYPTO_WALLETS = [
  { name: "Bitcoin (BTC)", addr: "bc1qsv4m57ldyxu3nfnn57v7y0utmp5wplu3vpy8m8", tag: "BTC Network" },
  { name: "USDT (TRC-20)", addr: "TUQH6g13gFKPTj9rzyGUDPQpp47GQPCGvW", tag: "TRON Network" },
  { name: "USDT (ERC-20)", addr: "0xd94D0A4aE4F29bf408c48d8217fB53cb68a11Db9", tag: "Ethereum Network" },
  { name: "Ethereum (ETH)", addr: "0xd94D0A4aE4F29bf408c48d8217fB53cb68a11Db9", tag: "Mainnet ETH" },
];

const BANK_TRANSFER_METHODS = [
  "Bank Transfer (FedNow / RTP)",
  "Bank Transfer (ACH)",
  "Bank Transfer (Wire)",
];

function getDepositBankDetails() {
  return {
    accountHolder: process.env.DEPOSIT_BANK_ACCOUNT_HOLDER || "Daniel Okwukogu",
    accountNumber: process.env.DEPOSIT_BANK_ACCOUNT_NUMBER || "218765247438",
    accountType: process.env.DEPOSIT_BANK_ACCOUNT_TYPE || "Checking",
    achRouting: process.env.DEPOSIT_BANK_ACH_ROUTING || "101019644",
    bankName: process.env.DEPOSIT_BANK_NAME || "Lead",
    bankAddress: process.env.DEPOSIT_BANK_ADDRESS || "1801 Main St., Kansas City, MO 64108",
    wireRouting: process.env.DEPOSIT_BANK_WIRE_ROUTING || "101019644",
  };
}

exports.RenderFundAccountView = (req, res) => {
  const activeTab = String(req.query.tab || "bank").toLowerCase() === "crypto" ? "crypto" : "bank";
  res.render("account/fund", {
    activeTab,
    bankDetails: getDepositBankDetails(),
    bankTransferMethods: BANK_TRANSFER_METHODS,
    cryptoWallets: CRYPTO_WALLETS,
  });
};

exports.FundAccountLogic = async (req, res) => {
  const rawType = String(req.body.depositType || "").toLowerCase();
  const isBankDeposit =
    rawType === "bank" || String(req.body.method || "").toLowerCase().startsWith("bank transfer");
  const fallbackTab = isBankDeposit ? "bank" : "crypto";

  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const amount = Number(req.body.amount);
    const method = sanitizeText(req.body.method);
    const hash = sanitizeText(req.body.hash);
    const senderName = sanitizeText(req.body.senderName || "");

    let address = sanitizeText(req.body.address);
    if (isBankDeposit) {
      const bank = getDepositBankDetails();
      address = `${bank.bankName} Bank — ${bank.accountHolder} — Acct ${bank.accountNumber} (${bank.accountType})`;
    }

    if (!Number.isFinite(amount) || amount < 50) {
      req.flash("error", "Minimum deposit amount is $50.00.");
      return res.redirect(`/account/fund-account?tab=${fallbackTab}`);
    }

    if (!method || !address || !hash || hash.length < 6) {
      req.flash(
        "error",
        isBankDeposit
          ? "Please select a bank transfer method and enter a valid transfer reference (min 6 characters)."
          : "Please select a payment method and enter a valid transaction hash / reference."
      );
      return res.redirect(`/account/fund-account?tab=${fallbackTab}`);
    }

    if (isBankDeposit && !BANK_TRANSFER_METHODS.includes(method)) {
      req.flash("error", "Please select a valid bank transfer method.");
      return res.redirect("/account/fund-account?tab=bank");
    }

    const reference = generateReference("DEP");
    const now = new Date();
    const shortHash = `${hash.slice(0, 14)}${hash.length > 14 ? "..." : ""}`;
    const narration = isBankDeposit
      ? `Bank: ${address}${senderName ? ` | Sender: ${senderName}` : ""} | Ref: ${hash}`
      : `Deposit address: ${address} | Hash: ${hash}`;

    user.deposits.push({
      reference,
      amount,
      method,
      address,
      hash,
      date: now,
      status: "pending",
    });

    user.transactions.push({
      reference,
      amount,
      balanceAfter: user.balance,
      date: now,
      type: "deposit",
      category: isBankDeposit ? "Bank Deposit" : "Account Funding",
      channel: method,
      status: "pending",
      description: `Deposit via ${method} (Ref: ${shortHash})`,
      narration,
    });

    await user.save();

    await sendEmail({
      to: user.email,
      subject: `XPSBank — Deposit Request Received ($${amount.toLocaleString()})`,
      html: depositMessage(user.firstName, user.lastName, amount, method, reference),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — New Deposit Request ($${amount.toLocaleString()})`,
      html: adminDepositMessage(
        user.firstName,
        user.lastName,
        user.email,
        senderName ? `${hash} (Sender: ${senderName})` : hash,
        method,
        amount,
        reference
      ),
    });

    req.flash(
      "success",
      `Deposit request of $${amount.toLocaleString()} via ${method} submitted (Ref: ${reference}). It will be credited upon confirmation.`
    );
    return res.redirect("/account/history");
  } catch (err) {
    console.error("[FundAccount Error]", err);
    req.flash("error", "Something went wrong submitting your deposit. Please try again.");
    return res.redirect(`/account/fund-account?tab=${fallbackTab}`);
  }
};
