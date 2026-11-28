const User = require("../models/user");
const {
  sendEmail,
  loanRequestMessage,
  loanRequestMessageAdmin,
  SUPPORT_EMAIL,
} = require("../utils/email");
const { generateReference, sanitizeText } = require("../utils/helpers");

exports.RenderLoanView = (req, res) => {
  res.render("account/loan");
};

exports.LoanRequestLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const amount = Number(req.body.amount);
    const durationMonths = Number(req.body.durationMonths || 12);
    const loanType = sanitizeText(req.body.loanType || "Personal Loan");
    const receiver = sanitizeText(req.body.receiver || "XPSBank Underwriting");
    const narration = sanitizeText(req.body.narration || "");

    if (!Number.isFinite(amount) || amount < 100 || amount > 1000000) {
      req.flash("error", "Loan amount must be between $100 and $1,000,000.");
      return res.redirect("/account/loan");
    }

    if (!narration || narration.length < 5) {
      req.flash("error", "Please enter a brief purpose/narration for your loan request.");
      return res.redirect("/account/loan");
    }

    const reference = generateReference("LN");
    const now = new Date();

    user.loans.push({
      reference,
      amount,
      durationMonths: Number.isFinite(durationMonths) ? durationMonths : 12,
      loanType,
      receiver,
      narration,
      date: now,
      status: "processing",
    });

    user.transactions.push({
      reference,
      amount,
      balanceAfter: user.balance,
      date: now,
      type: "loan",
      category: loanType,
      channel: "Online Banking",
      status: "pending",
      description: `${loanType} application (${durationMonths} months)`,
      recipientName: receiver,
      narration,
    });

    await user.save();

    await sendEmail({
      to: user.email,
      subject: `XPSBank — Loan Application Received (${reference})`,
      html: loanRequestMessage(user.firstName, amount, narration, receiver, reference, loanType),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — New Loan Request ($${amount.toLocaleString()})`,
      html: loanRequestMessageAdmin(
        user.firstName,
        user.email,
        amount,
        narration,
        receiver,
        reference
      ),
    });

    req.flash(
      "success",
      `Your ${loanType} application for $${amount.toLocaleString()} has been submitted (Ref: ${reference}).`
    );
    return res.redirect("/account/history");
  } catch (err) {
    console.error("[LoanRequest Error]", err);
    req.flash("error", "Something went wrong submitting your loan request.");
    return res.redirect("/account/loan");
  }
};
