const { nanoid } = require("nanoid");
const User = require("../models/user");
const {
  sendEmail,
  withdrawalMessage,
  withdrawalMessageAdmin,
  SUPPORT_EMAIL,
} = require("../utils/email");
const { generateReference, sanitizeText } = require("../utils/helpers");

exports.RenderWithdrawalView = (req, res) => {
  res.render("account/withdraw/withdraw");
};

exports.RenderWithdrawalMethod = (req, res) => {
  const method = String(req.body.method || "").toLowerCase();
  if (method === "crypto") {
    return res.redirect("/account/withdraw/crypto");
  }
  if (method === "bank") {
    return res.redirect("/account/withdraw/bank");
  }
  req.flash("error", "Please select a valid withdrawal method.");
  return res.redirect("/account/withdraw");
};

exports.RenderCryptoWithdrawalView = (req, res) => {
  res.render("account/withdraw/withdraw-crypto");
};

exports.RenderBankWithdrawalView = (req, res) => {
  res.render("account/withdraw/withdraw-bank");
};

exports.CryptoWithdrawalLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const amount = Number(req.body.amount);
    const wallet = sanitizeText(req.body.wallet || "");
    const walletAddress = sanitizeText(req.body.walletAddress || req.body.cryptoAddress || "");

    if (!user.isVerified) {
      req.flash(
        "warning",
        "Account verification required: please verify your email in Profile to unlock cryptocurrency withdrawals."
      );
      return res.redirect("/account/withdraw/crypto");
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      req.flash("error", "Please enter a valid withdrawal amount greater than $0.");
      return res.redirect("/account/withdraw/crypto");
    }

    if (!wallet || wallet === "Select method" || !walletAddress || walletAddress.length < 10) {
      req.flash("error", "Please select a cryptocurrency network and enter a valid wallet address.");
      return res.redirect("/account/withdraw/crypto");
    }

    if (Number(user.balance || 0) < amount) {
      req.flash(
        "warning",
        `Amount ($${amount.toLocaleString()}) exceeds your available balance ($${Number(
          user.balance || 0
        ).toLocaleString()}). Please enter an amount less than or equal to your available balance.`
      );
      return res.redirect("/account/withdraw/crypto");
    }

    const reference = generateReference("WDR");
    const now = new Date();
    user.balance = Number((user.balance - amount).toFixed(2));
    user.totalWithdrawn = Number((user.totalWithdrawn + amount).toFixed(2));

    user.withdrawals.push({
      reference,
      unique_id: nanoid(),
      amount,
      date: now,
      method: wallet.toUpperCase(),
      destination: walletAddress,
      status: "completed",
    });

    user.transactions.push({
      reference,
      amount,
      balanceAfter: user.balance,
      date: now,
      type: "withdrawal",
      category: "Crypto Withdrawal",
      channel: wallet.toUpperCase(),
      status: "completed",
      description: `${wallet.toUpperCase()} withdrawal to ${walletAddress.slice(0, 12)}...`,
      recipientAccount: walletAddress,
      recipientBank: wallet.toUpperCase(),
    });

    await user.save();

    await sendEmail({
      to: user.email,
      subject: `XPSBank — Crypto Withdrawal Completed ($${amount.toLocaleString()})`,
      html: withdrawalMessage(
        user.fullName || user.firstName,
        amount,
        wallet.toUpperCase(),
        walletAddress,
        reference,
        user.balance
      ),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — Crypto Withdrawal (${reference})`,
      html: withdrawalMessageAdmin(
        user.fullName || user.firstName,
        user.email,
        amount,
        wallet.toUpperCase(),
        walletAddress,
        reference
      ),
    });

    req.flash(
      "success",
      `Crypto withdrawal of $${amount.toLocaleString()} (${wallet.toUpperCase()}) completed (Ref: ${reference}).`
    );
    return res.redirect("/account/history");
  } catch (err) {
    console.error("[CryptoWithdrawal Error]", err);
    req.flash("error", "Something went wrong processing your withdrawal. Please try again.");
    return res.redirect("/account/withdraw/crypto");
  }
};

exports.BankWithdrawalLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const amount = Number(req.body.amount);
    const bankName = sanitizeText(req.body.bank || req.body.bankName || "");
    const accountNumber = sanitizeText(req.body.accountNumber || "");
    const routingNumber = sanitizeText(req.body.routingNumber || "");

    if (!user.isVerified) {
      req.flash(
        "warning",
        "Account verification required: please verify your email in Profile to unlock bank withdrawals."
      );
      return res.redirect("/account/withdraw/bank");
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      req.flash("error", "Please enter a valid withdrawal amount greater than $0.");
      return res.redirect("/account/withdraw/bank");
    }

    if (!bankName || !accountNumber || !routingNumber) {
      req.flash("error", "Please provide bank name, account number, and routing number.");
      return res.redirect("/account/withdraw/bank");
    }

    if (Number(user.balance || 0) < amount) {
      req.flash(
        "warning",
        `Amount ($${amount.toLocaleString()}) exceeds your available balance ($${Number(
          user.balance || 0
        ).toLocaleString()}). Please enter an amount less than or equal to your available balance.`
      );
      return res.redirect("/account/withdraw/bank");
    }

    const reference = generateReference("WDB");
    const now = new Date();
    user.balance = Number((user.balance - amount).toFixed(2));
    user.totalWithdrawn = Number((user.totalWithdrawn + amount).toFixed(2));

    user.withdrawals.push({
      reference,
      unique_id: nanoid(),
      amount,
      date: now,
      method: "Bank",
      destination: `${bankName} • ${accountNumber}`,
      bankName,
      accountNumber,
      routingNumber,
      status: "completed",
    });

    user.transactions.push({
      reference,
      amount,
      balanceAfter: user.balance,
      date: now,
      type: "withdrawal",
      category: "Bank Withdrawal",
      channel: "ACH Bank Withdrawal",
      status: "completed",
      description: `Bank withdrawal to ${bankName} (${accountNumber})`,
      recipientBank: bankName,
      recipientAccount: accountNumber,
      routingNumber,
    });

    await user.save();

    await sendEmail({
      to: user.email,
      subject: `XPSBank — Bank Withdrawal Completed ($${amount.toLocaleString()})`,
      html: withdrawalMessage(
        user.fullName || user.firstName,
        amount,
        "Bank Withdrawal",
        `${bankName} (${accountNumber})`,
        reference,
        user.balance
      ),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — Bank Withdrawal (${reference})`,
      html: withdrawalMessageAdmin(
        user.fullName || user.firstName,
        user.email,
        amount,
        "Bank Withdrawal",
        `${bankName} (${accountNumber})`,
        reference
      ),
    });

    req.flash(
      "success",
      `Bank withdrawal of $${amount.toLocaleString()} to ${bankName} completed (Ref: ${reference}).`
    );
    return res.redirect("/account/history");
  } catch (err) {
    console.error("[BankWithdrawal Error]", err);
    req.flash("error", "Something went wrong processing your bank withdrawal. Please try again.");
    return res.redirect("/account/withdraw/bank");
  }
};
