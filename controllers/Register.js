const { nanoid } = require("nanoid");
const crypto = require("crypto");
const User = require("../models/user");
const {
  sendEmail,
  registrationMessage,
  adminRegistrationMessage,
  verificationMessage,
  getBaseUrl,
  SUPPORT_EMAIL,
} = require("../utils/email");
const {
  generateCardNumber,
  generateCVV,
  sanitizeText,
  isValidEmail,
} = require("../utils/helpers");
const { ensureUserRoutingNumbers } = require("../utils/ledger");

exports.RenderSignUpForm = (req, res) => {
  if (req.user) {
    req.flash("info", "You are already signed in.");
    return res.redirect("/account/dashboard");
  }
  return res.render("auth/signup");
};

exports.RegistrationLogic = async (req, res) => {
  try {
    const firstName = sanitizeText(req.body.firstName);
    const lastName = sanitizeText(req.body.lastName);
    const email = sanitizeText(req.body.email).toLowerCase();
    const phone = sanitizeText(req.body.phone);
    const dateOfBirth = sanitizeText(req.body.dateOfBirth);
    const gender = sanitizeText(req.body.gender);
    const country = sanitizeText(req.body.country);
    const residentialAddress = sanitizeText(req.body.residentialAddress);
    const asu = sanitizeText(req.body.asu || "");
    const city = sanitizeText(req.body.city || "");
    const state = sanitizeText(req.body.state || "");
    const zipCode = sanitizeText(req.body.zipCode || req.body.zipcode || "");
    const occupation = sanitizeText(req.body.occupation || "");
    const accountType = sanitizeText(req.body.accountType || "Savings");
    const currency = sanitizeText(req.body.currency || "USD");
    const cardBrand = String(req.body.cardBrand || "visa").toLowerCase() === "mastercard" ? "mastercard" : "visa";
    const pin = sanitizeText(req.body.pin || "");
    const password = String(req.body.password || "");
    const confirm = String(req.body.confirm || "");

    // Server-side validation
    if (!firstName || !lastName || !email || !phone || !dateOfBirth || !gender || !country || !residentialAddress) {
      req.flash("error", "Please complete all required personal and address fields.");
      return res.redirect("/u/signup");
    }

    if (!isValidEmail(email)) {
      req.flash("error", "Please enter a valid email address.");
      return res.redirect("/u/signup");
    }

    if (password.length < 8) {
      req.flash("error", "Password must be at least 8 characters long.");
      return res.redirect("/u/signup");
    }

    if (password !== confirm) {
      req.flash("error", "Passwords do not match. Please re-enter them.");
      return res.redirect("/u/signup");
    }

    if (pin && !/^\d{4}$/.test(pin)) {
      req.flash("error", "Security PIN must be exactly 4 numeric digits.");
      return res.redirect("/u/signup");
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      req.flash("error", "An XPSBank account with that email address already exists. Please sign in.");
      return res.redirect("/u/signin");
    }

    // Generate unique 9-digit account number
    let accountNumber = Math.floor(100000000 + Math.random() * 900000000);
    while (await User.findOne({ accountNumber })) {
      accountNumber = Math.floor(100000000 + Math.random() * 900000000);
    }

    const emailToken = crypto.randomBytes(16).toString("hex");
    const newUser = new User({
      unique_id: nanoid(),
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      gender,
      country,
      residentialAddress,
      asu,
      city,
      state,
      zipCode,
      occupation,
      accountType,
      currency,
      pin: pin || "",
      emailToken,
      accountNumber,
      dateRegistered: new Date(),
      isVerified: false,
      card: {
        cardBrand,
        cardNumber: generateCardNumber(cardBrand),
        cardHolder: `${firstName} ${lastName}`.toUpperCase(),
        cardCVV: generateCVV(),
        cardLimit: 10000,
        cardBalance: 0,
        cardStatus: "inactive",
      },
      notifications: [
        {
          title: "Welcome to XPSBank",
          description: `Your ${accountType} account (${accountNumber}) has been created.`,
          date: new Date(),
          status: "pending",
        },
      ],
    });

    await ensureUserRoutingNumbers(newUser, User);

    await new Promise((resolve, reject) => {
      User.register(newUser, password, (err) => {
        if (err) return reject(err);
        return resolve();
      });
    });

    // Send welcome + verification email and admin notification (resilient fallback)
    const userEmailResult = await sendEmail({
      to: email,
      subject: "Welcome to XPSBank — Your New Account Details",
      html: registrationMessage(firstName, accountNumber, req, emailToken),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — New Customer Registered (${firstName} ${lastName})`,
      html: adminRegistrationMessage(firstName, lastName, email, accountNumber),
    });

    // Store newly generated account number in session so signin page displays a dedicated welcome card
    req.session.newAccountBanner = {
      accountNumber,
      firstName,
      email,
      cardBrand,
      emailSent: userEmailResult.ok,
    };

    if (userEmailResult.ok) {
      req.flash(
        "success",
        `Account created! Your XPSBank Account Number is ${accountNumber}. We also sent a welcome & verification email to ${email}.`
      );
    } else {
      req.flash(
        "success",
        `Account created! Your XPSBank Account Number is ${accountNumber}. You can sign in right away using your Account Number or Email.`
      );
    }

    return res.redirect("/u/signin");
  } catch (err) {
    console.error("[XPSBank Registration Error]", err);
    req.flash("error", err.message || "Unable to complete registration. Please check your details and try again.");
    return res.redirect("/u/signup");
  }
};

exports.VerifyEmail = async (req, res, next) => {
  try {
    const token = String(req.query.token || "").trim();
    if (!token) {
      req.flash("error", "Verification token is missing.");
      return res.redirect("/u/signin");
    }

    const user = await User.findOne({ emailToken: token });
    if (!user) {
      req.flash("error", "Verification token is invalid or has already been used.");
      return res.redirect("/u/signin");
    }

    if (user.isBlocked) {
      req.flash("error", "Your account has been disabled. Please contact support@xpsbank.com.");
      return res.redirect("/u/signin");
    }

    user.emailToken = null;
    user.isVerified = true;
    await user.save();

    req.login(user, (err) => {
      if (err) return next(err);
      req.flash("success", `Email verified! Welcome to your XPSBank dashboard, ${user.firstName}.`);
      return res.redirect("/account/dashboard");
    });
  } catch (err) {
    console.error("[XPSBank VerifyEmail Error]", err);
    req.flash("error", "Unable to verify email right now. Please try again.");
    return res.redirect("/u/signin");
  }
};

exports.ResendVerificationEmail = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.redirect("/u/signin");
    if (user.isVerified) {
      req.flash("success", "Your email is already verified.");
      return res.redirect("/account/profile");
    }
    const token = crypto.randomBytes(16).toString("hex");
    user.emailToken = token;
    await user.save();

    const result = await sendEmail({
      to: user.email,
      subject: "XPSBank — Verify Your Email Address",
      html: verificationMessage(req, token, user.firstName),
    });

    if (result.ok) {
      req.flash("success", `Verification link sent to ${user.email}.`);
    } else {
      const verifyUrl = `${getBaseUrl(req)}/verify-email/?token=${encodeURIComponent(token)}`;
      if (result.reason === "smtp_key_instead_of_api_key") {
        console.warn(`[XPSBank Verification URL for ${user.email}]: ${verifyUrl}`);
        req.flash(
          "warning",
          "Brevo is misconfigured: BREVO_API_KEY must be a v3 API key (xkeysib-...), not an SMTP key (xsmtpsib-...)."
        );
      } else if (result.ipBlocked) {
        console.warn(`[XPSBank Verification URL for ${user.email}]: ${verifyUrl}`);
        req.flash(
          "warning",
          "Brevo blocked the request due to Authorised IPs restriction. Disable IP restriction in Brevo Security settings and retry."
        );
      } else if (result.unverifiedSender) {
        console.warn(`[XPSBank Verification URL for ${user.email}]: ${verifyUrl}`);
        req.flash(
          "warning",
          `Sender email (${result.senderEmail || "your configured sender"}) is not yet verified in Brevo. Verify it in your Brevo dashboard under Senders & IP, then try again.`
        );
      } else if (result.authError) {
        console.warn(`[XPSBank Verification URL for ${user.email}]: ${verifyUrl}`);
        req.flash(
          "warning",
          "Brevo rejected the API key (HTTP 401). Please verify BREVO_API_KEY and Authorised IPs in your Brevo dashboard."
        );
      } else if (result.fallback) {
        console.warn(`[XPSBank Verification URL for ${user.email}]: ${verifyUrl}`);
        req.flash(
          "warning",
          "Email service is not configured yet. Add BREVO_API_KEY and BREVO_SENDER_EMAIL in Render environment variables."
        );
      } else {
        console.error(`[XPSBank Resend Verification Failed for ${user.email}]: ${result.error || "Unknown error"}`);
        req.flash("warning", "Email service is currently unavailable. Please try again later.");
      }
    }
    return res.redirect("/account/profile");
  } catch (err) {
    console.error("[Resend Verification Error]", err);
    req.flash("error", "Could not send verification email.");
    return res.redirect("/account/profile");
  }
};
