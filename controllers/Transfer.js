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
const { UNVERIFIED_DOMESTIC_TRANSFER_LIMIT } = require("../middleware");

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

    if (req.body && req.body.rail === "wire" && !user.isVerified) {
      return res.status(403).json({
        ok: false,
        error: "Email verification required before sending international wire transfers.",
      });
    }

    if (req.body && req.body.amount !== undefined) {
      const requestedAmount = Number(req.body.amount);
      if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
        return res.status(400).json({
          ok: false,
          error: "Please enter a valid amount greater than $0.00.",
        });
      }
      if (requestedAmount > Number(user.balance || 0)) {
        return res.status(400).json({
          ok: false,
          error: `Amount ($${requestedAmount.toLocaleString()}) exceeds your available balance ($${Number(
            user.balance || 0
          ).toLocaleString()}).`,
        });
      }
      if (!user.isVerified && req.body.rail !== "wire" && requestedAmount > UNVERIFIED_DOMESTIC_TRANSFER_LIMIT) {
        return res.status(403).json({
          ok: false,
          error: `Unverified accounts are limited to $${UNVERIFIED_DOMESTIC_TRANSFER_LIMIT.toLocaleString()} per domestic transfer. Verify your email in Profile to send higher amounts.`,
        });
      }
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

    // Graceful fallback if Google Apps Script relay is not configured or fails
    console.log(`[XPSBank Fallback OTP for ${user.email}] reason=${emailResult.reason || "error"} code=${genOtp}`);
    let fallbackMsg = "Could not deliver OTP email. Please verify your Google Apps Script settings or contact support.";
    if (emailResult.fallback) {
      fallbackMsg = `Email service is not configured yet (APPS_SCRIPT_EMAIL_URL / APPS_SCRIPT_EMAIL_SECRET). Use OTP code ${genOtp} to authorize this transfer.`;
    } else if (emailResult.accessDenied) {
      fallbackMsg = "Google Apps Script Web App access is restricted. Redeploy with 'Execute as: Me' and 'Who has access: Anyone'.";
    } else if (emailResult.authError) {
      fallbackMsg = "Email relay secret mismatch. Verify APPS_SCRIPT_EMAIL_SECRET matches EMAIL_SECRET in Google Apps Script.";
    } else if (emailResult.quotaExceeded) {
      fallbackMsg = "Daily Gmail sending limit reached (100/day). Please try again later.";
    }
    return res.json({
      ok: true,
      fallback: true,
      message: fallbackMsg,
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

    if (!user.isVerified && amount > UNVERIFIED_DOMESTIC_TRANSFER_LIMIT) {
      req.flash(
        "warning",
        `Unverified accounts are limited to $${UNVERIFIED_DOMESTIC_TRANSFER_LIMIT.toLocaleString()} per domestic transfer. Please verify your email in Profile to unlock unlimited transfers.`
      );
      return res.redirect("/account/domestic-transfer");
    }

    if (Number(user.balance || 0) < amount) {
      req.flash(
        "warning",
        `Amount ($${amount.toLocaleString()}) exceeds your available balance ($${Number(
          user.balance || 0
        ).toLocaleString()}). Please enter an amount less than or equal to your available balance.`
      );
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

    const reference = generateReference("TRF");
    user.balance = Number((user.balance - amount).toFixed(2));
    user.totalWithdrawn = Number(((Number(user.totalWithdrawn) || 0) + amount).toFixed(2));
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
      status: "successful",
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

    if (!user.isVerified) {
      req.flash(
        "warning",
        "Account verification required: please verify your email in Profile before sending international wire transfers."
      );
      return res.redirect("/account/wire-transfer");
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      req.flash("error", "Please enter a valid wire amount greater than $0.");
      return res.redirect("/account/wire-transfer");
    }

    if (Number(user.balance || 0) < amount) {
      req.flash(
        "warning",
        `Amount ($${amount.toLocaleString()}) exceeds your available balance ($${Number(
          user.balance || 0
        ).toLocaleString()}). Please enter an amount less than or equal to your available balance.`
      );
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

    const reference = generateReference("WIR");
    user.balance = Number((user.balance - amount).toFixed(2));
    user.totalWithdrawn = Number(((Number(user.totalWithdrawn) || 0) + amount).toFixed(2));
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
      status: "successful",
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
