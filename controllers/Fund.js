const User = require("../models/user");
const {
  sendEmail,
  depositMessage,
  adminDepositMessage,
  SUPPORT_EMAIL,
} = require("../utils/email");
const { generateReference, sanitizeText } = require("../utils/helpers");

exports.RenderFundAccountView = (req, res) => {
  res.render("account/fund");
};

exports.FundAccountLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const amount = Number(req.body.amount);
    const method = sanitizeText(req.body.method);
    const address = sanitizeText(req.body.address);
    const hash = sanitizeText(req.body.hash);

    if (!Number.isFinite(amount) || amount < 50) {
      req.flash("error", "Minimum deposit amount is $50.00.");
      return res.redirect("/account/fund-account");
    }

    if (!method || !address || !hash || hash.length < 6) {
      req.flash("error", "Please select a payment method and enter a valid transaction hash / reference.");
      return res.redirect("/account/fund-account");
    }

    const reference = generateReference("DEP");
    const now = new Date();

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
      category: "Account Funding",
      channel: method,
      status: "pending",
      description: `Deposit via ${method} (Ref: ${hash.slice(0, 14)}${hash.length > 14 ? "..." : ""})`,
      narration: `Deposit address: ${address} | Hash: ${hash}`,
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
        hash,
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
    return res.redirect("/account/fund-account");
  }
};
