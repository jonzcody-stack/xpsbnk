const User = require("../models/user");
const {
  sendEmail,
  depositMessage,
  adminDepositMessage,
  SUPPORT_EMAIL,
} = require("../utils/email");
const { generateReference, sanitizeText } = require("../utils/helpers");
const { ensureUserRoutingNumbers } = require("../utils/ledger");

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

function getSharedBankInfo() {
  return {
    bankName: process.env.DEPOSIT_BANK_NAME || "XPS Bank",
    bankAddress: process.env.DEPOSIT_BANK_ADDRESS || "1801 Main St., Kansas City, MO 64108",
  };
}

function buildUserBankDetails(user) {
  const shared = getSharedBankInfo();
  const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
  return {
    // Fixed from the user's account profile
    accountHolder: fullName || user.fullName || "Account Holder",
    accountNumber: String(user.accountNumber || ""),
    accountType: user.accountType || "Savings",
    // Uniquely generated per user account
    achRouting: String(user.achRoutingNumber || ""),
    wireRouting: String(user.wireRoutingNumber || ""),
    // Shared XPS Bank details across all accounts
    bankName: shared.bankName,
    bankAddress: shared.bankAddress,
  };
}

exports.RenderFundAccountView = async (req, res) => {
  try {
    const activeTab = String(req.query.tab || "bank").toLowerCase() === "crypto" ? "crypto" : "bank";
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const routingChanged = await ensureUserRoutingNumbers(user, User);
    if (routingChanged) {
      await user.save();
    }
    req.user = user;
    if (res.locals) res.locals.currentUser = user;

    return res.render("account/fund", {
      activeTab,
      bankDetails: buildUserBankDetails(user),
      bankTransferMethods: BANK_TRANSFER_METHODS,
      cryptoWallets: CRYPTO_WALLETS,
    });
  } catch (err) {
    console.error("[RenderFundAccount Error]", err);
    req.flash("error", "Unable to load deposit details right now. Please try again.");
    return res.redirect("/account/dashboard");
  }
};

exports.FundAccountLogic = async (req, res) => {
  const rawType = String(req.body.depositType || "").toLowerCase();
  const isBankDeposit =
    rawType === "bank" || String(req.body.method || "").toLowerCase().startsWith("bank transfer");
  const fallbackTab = isBankDeposit ? "bank" : "crypto";

  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    if (isBankDeposit) {
      await ensureUserRoutingNumbers(user, User);
    }

    const amount = Number(req.body.amount);
    const method = sanitizeText(req.body.method);
    const rawHash = sanitizeText(req.body.hash || "");
    const senderName = sanitizeText(req.body.senderName || "");

    const reference = generateReference("DEP");
    const hash = rawHash;

    let address = sanitizeText(req.body.address || "");
    if (isBankDeposit) {
      const bank = buildUserBankDetails(user);
      address = `${bank.bankName} — ${bank.accountHolder} — Acct ${bank.accountNumber} (${bank.accountType}) | ACH: ${bank.achRouting} | Wire: ${bank.wireRouting}`;
    }

    if (!Number.isFinite(amount) || amount < 50) {
      req.flash("error", "Minimum deposit amount is $50.00.");
      return res.redirect(`/account/fund-account?tab=${fallbackTab}`);
    }

    if (isBankDeposit) {
      if (!method || !BANK_TRANSFER_METHODS.includes(method)) {
        req.flash("error", "Please select a valid bank transfer method.");
        return res.redirect("/account/fund-account?tab=bank");
      }
    } else {
      if (!method || !address || !hash || hash.length < 6) {
        req.flash("error", "Please select a payment method and enter a valid transaction hash / reference.");
        return res.redirect("/account/fund-account?tab=crypto");
      }
    }

    const now = new Date();
    const displayRef = hash || reference;
    const shortHash = `${displayRef.slice(0, 14)}${displayRef.length > 14 ? "..." : ""}`;
    const narration = isBankDeposit
      ? `Bank: ${address}${senderName ? ` | Sender: ${senderName}` : ""}${hash ? ` | Ref: ${hash}` : ""}`
      : `Deposit address: ${address} | Hash: ${hash}`;

    user.deposits.push({
      reference,
      amount,
      method,
      address,
      hash: displayRef,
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
        senderName ? `${displayRef} (Sender: ${senderName})` : displayRef,
        method,
        amount,
        reference
      ),
    });

    req.flash(
      "success",
      `Deposit request of $${amount.toLocaleString()} via ${method} submitted (Ref: ${reference}). Status is Pending until approved by an administrator.`
    );
    return res.redirect("/account/history");
  } catch (err) {
    console.error("[FundAccount Error]", err);
    req.flash("error", "Something went wrong submitting your deposit. Please try again.");
    return res.redirect(`/account/fund-account?tab=${fallbackTab}`);
  }
};
