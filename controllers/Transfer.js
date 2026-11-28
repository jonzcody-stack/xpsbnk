const otpGenerator = require("otp-generator");
const User = require("../models/user");
const {
  sendEmail,
  transferMessage,
  adminTransferMessage,
  otpMessage,
  SUPPORT_EMAIL,
} = require("../utils/email");
const { generateReference, sanitizeText } = require("../utils/helpers");

exports.RenderDomesticTransferView = (req, res) => {
  res.render("account/transfer");
};

exports.RenderWireTransferView = (req, res) => {
  res.render("account/wire-transfer");
};

exports.GenerateOtpLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(401).json({ ok: false, error: "Session expired. Please sign in again." });
    }

    const genOtp = otpGenerator.generate(6, {
      digits: true,
      upperCaseAlphabets: false,
      lowerCaseAlphabets: false,
      specialChars: false,
    });

    user.otpCode = genOtp;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();

    const emailResult = await sendEmail({
      to: user.email,
      subject: "XPSBank — Your Transfer Verification OTP",
      html: otpMessage(user.firstName, genOtp),
    });

    if (emailResult.ok) {
      return res.json({
        ok: true,
        message: `A 6-digit OTP has been sent to ${user.email}.`,
      });
    }

    // Graceful fallback if Resend is not configured or network fails
    console.log(`[XPSBank Dev/Fallback OTP for ${user.email}]: ${genOtp}`);
    return res.json({
      ok: true,
      fallback: true,
      message: emailResult.fallback
        ? `Email provider is in fallback mode. Use OTP code ${genOtp} to authorize this transfer.`
        : `Could not reach email provider. Fallback OTP generated—please retry email or contact support.`,
    });
  } catch (err) {
    console.error("[GenerateOtp Error]", err);
    return res.status(500).json({ ok: false, error: "Failed to generate OTP. Please try again." });
  }
};

exports.DomesticTransferLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const amount = Number(req.body.amount);
    const accountName = sanitizeText(req.body.accountName);
    const accountNumber = sanitizeText(req.body.accountNumber);
    const bankName = sanitizeText(req.body.bankName);
    const accountType = sanitizeText(req.body.accountType || "Checking Account");
    const narration = sanitizeText(req.body.narration || "Domestic Transfer");
    const otpInput = String(req.body.otpInput || "").trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      req.flash("error", "Please enter a valid transfer amount greater than $0.");
      return res.redirect("/account/domestic-transfer");
    }

    if (!accountName || !accountNumber || !bankName) {
      req.flash("error", "Please enter recipient account name, account number, and bank name.");
      return res.redirect("/account/domestic-transfer");
    }

    if (!/^\d{6}$/.test(otpInput)) {
      req.flash("error", "Please enter the valid 6-digit OTP sent to your email.");
      return res.redirect("/account/domestic-transfer");
    }

    if (!user.otpCode || String(user.otpCode) !== otpInput) {
      req.flash("error", "Invalid OTP code. Please generate a new OTP and try again.");
      return res.redirect("/account/domestic-transfer");
    }

    if (user.otpExpires && new Date(user.otpExpires).getTime() < Date.now()) {
      req.flash("error", "Your OTP has expired. Please request a new OTP.");
      return res.redirect("/account/domestic-transfer");
    }

    if (user.balance < amount) {
      req.flash("warning", "Insufficient available balance for this transfer.");
      return res.redirect("/account/domestic-transfer");
    }

    const reference = generateReference("TRF");
    user.balance = Number((user.balance - amount).toFixed(2));
    user.otpCode = null;
    user.otpExpires = null;

    user.transactions.push({
      reference,
      amount,
      fee: 0,
      balanceAfter: user.balance,
      date: new Date(),
      type: "transfer",
      category: "Domestic Transfer",
      channel: "Online Banking",
      status: "completed",
      description: `Domestic transfer to ${accountName} (${bankName})`,
      recipientName: accountName,
      recipientAccount: accountNumber,
      recipientBank: bankName,
      narration,
    });

    user.notifications.unshift({
      title: "Transfer Completed",
      description: `$${amount.toLocaleString()} sent to ${accountName} (${reference}).`,
      date: new Date(),
      status: "pending",
    });

    await user.save();

    await sendEmail({
      to: user.email,
      subject: `XPSBank — Domestic Transfer Completed ($${amount.toLocaleString()})`,
      html: transferMessage(
        user.firstName,
        user.lastName,
        amount,
        accountName,
        accountNumber,
        bankName,
        narration,
        accountType,
        null,
        null,
        reference,
        user.balance,
        "Domestic Transfer Completed"
      ),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — Domestic Transfer (${reference})`,
      html: adminTransferMessage(
        user.firstName,
        user.lastName,
        user.email,
        amount,
        accountName,
        accountNumber,
        bankName,
        narration,
        accountType,
        null,
        null,
        reference
      ),
    });

    req.flash(
      "success",
      `Domestic transfer of $${amount.toLocaleString()} to ${accountName} completed (Ref: ${reference}).`
    );
    return res.redirect("/account/history");
  } catch (err) {
    console.error("[DomesticTransfer Error]", err);
    req.flash("error", "Something went wrong processing your transfer. Please try again.");
    return res.redirect("/account/domestic-transfer");
  }
};

exports.WireTransferLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const amount = Number(req.body.amount);
    const accountName = sanitizeText(req.body.accountName);
    const accountNumber = sanitizeText(req.body.accountNumber);
    const bankName = sanitizeText(req.body.bankName);
    const country = sanitizeText(req.body.country || "");
    const swiftCode = sanitizeText(req.body.swiftCode || "").toUpperCase();
    const routingNumber = sanitizeText(req.body.routingNumber || "");
    const accountType = sanitizeText(req.body.accountType || "Checking Account");
    const narration = sanitizeText(req.body.narration || "International Wire Transfer");
    const otpInput = String(req.body.otpInput || "").trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      req.flash("error", "Please enter a valid wire amount greater than $0.");
      return res.redirect("/account/wire-transfer");
    }

    if (!accountName || !accountNumber || !bankName || !country || !routingNumber || !swiftCode) {
      req.flash("error", "Please fill in all required recipient, bank, country, SWIFT, and routing fields.");
      return res.redirect("/account/wire-transfer");
    }

    if (!/^\d{6}$/.test(otpInput)) {
      req.flash("error", "Please enter the valid 6-digit OTP sent to your email.");
      return res.redirect("/account/wire-transfer");
    }

    if (!user.otpCode || String(user.otpCode) !== otpInput) {
      req.flash("error", "Invalid OTP code. Please generate a new OTP and try again.");
      return res.redirect("/account/wire-transfer");
    }

    if (user.otpExpires && new Date(user.otpExpires).getTime() < Date.now()) {
      req.flash("error", "Your OTP has expired. Please request a new OTP.");
      return res.redirect("/account/wire-transfer");
    }

    if (user.balance < amount) {
      req.flash("warning", "Insufficient available balance for this wire transfer.");
      return res.redirect("/account/wire-transfer");
    }

    const reference = generateReference("WIR");
    user.balance = Number((user.balance - amount).toFixed(2));
    user.otpCode = null;
    user.otpExpires = null;

    user.transactions.push({
      reference,
      amount,
      fee: 0,
      balanceAfter: user.balance,
      date: new Date(),
      type: "wire",
      category: "Wire Transfer",
      channel: "SWIFT Wire",
      status: "completed",
      description: `Wire transfer to ${accountName} (${bankName}, ${country})`,
      recipientName: accountName,
      recipientAccount: accountNumber,
      recipientBank: bankName,
      routingNumber,
      swiftCode,
      country,
      narration,
    });

    user.notifications.unshift({
      title: "Wire Transfer Completed",
      description: `$${amount.toLocaleString()} wired to ${accountName} (${reference}).`,
      date: new Date(),
      status: "pending",
    });

    await user.save();

    await sendEmail({
      to: user.email,
      subject: `XPSBank — Wire Transfer Completed ($${amount.toLocaleString()})`,
      html: transferMessage(
        user.firstName,
        user.lastName,
        amount,
        accountName,
        accountNumber,
        bankName,
        narration,
        accountType,
        swiftCode,
        routingNumber,
        reference,
        user.balance,
        "Wire Transfer Completed"
      ),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — Wire Transfer (${reference})`,
      html: adminTransferMessage(
        user.firstName,
        user.lastName,
        user.email,
        amount,
        accountName,
        accountNumber,
        bankName,
        narration,
        accountType,
        swiftCode,
        routingNumber,
        reference
      ),
    });

    req.flash(
      "success",
      `Wire transfer of $${amount.toLocaleString()} to ${accountName} completed (Ref: ${reference}).`
    );
    return res.redirect("/account/history");
  } catch (err) {
    console.error("[WireTransfer Error]", err);
    req.flash("error", "Something went wrong processing your wire transfer. Please try again.");
    return res.redirect("/account/wire-transfer");
  }
};
