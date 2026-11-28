const { sendEmail, SUPPORT_EMAIL } = require("../utils/email");
const { sanitizeText, isValidEmail } = require("../utils/helpers");

exports.RenderHomePage = async (req, res, next) => {
  res.render("index");
};

exports.SubmitContactMessage = async (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const email = sanitizeText(req.body.email).toLowerCase();
    const phone = sanitizeText(req.body.phone);
    const message = sanitizeText(req.body.message);

    if (!name || !isValidEmail(email) || !message) {
      req.flash("error", "Please enter your name, a valid email address, and your message.");
      return res.redirect("/contact");
    }

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Contact Inquiry from ${name}`,
      html: `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p><strong>Phone:</strong> ${phone || "N/A"}</p><p><strong>Message:</strong></p><p>${message}</p>`,
    });

    req.flash("success", "Thank you for contacting XPSBank. Our support team will respond shortly.");
    return res.redirect("/contact");
  } catch (err) {
    console.error("[Contact Error]", err);
    req.flash("error", "Could not send message right now. Please email support@xpsbank.com directly.");
    return res.redirect("/contact");
  }
};

exports.RenderAboutPage = async (req, res, next) => {
  res.render("about");
};

exports.RenderContactPage = async (req, res, next) => {
  res.render("contact");
};

exports.RenderUltimateCheckingPage = async (req, res, next) => {
  res.render("services/ultimate-checking");
};

exports.RenderHealthSavingsPage = async (req, res, next) => {
  res.render("services/health-savings-account");
};

exports.RenderIndividualRetirementPage = async (req, res, next) => {
  res.render("services/individual-retirement-account");
};

exports.RenderOverdraftProtectionSweepsPage = async (req, res, next) => {
  res.render("services/overdraft-protection-sweeps");
};

exports.RenderBusinessEssentialCheckingPage = async (req, res, next) => {
  res.render("services/business-essential-checking");
};

exports.RenderBusinessSavingsAccountPage = async (req, res, next) => {
  res.render("services/business-savings-account");
};

exports.RenderHomeMortgageLoansPage = async (req, res, next) => {
  res.render("services/home-mortgage-loans");
};

exports.RenderPersonalLoansPage = async (req, res, next) => {
  res.render("services/personal-loans");
};

exports.RenderWorkingCapitalLoansPage = async (req, res, next) => {
  res.render("services/working-capital-loans");
};

exports.RenderInvestmentPropertyLoansPage = async (req, res, next) => {
  res.render("services/investment-property-loans");
};

exports.RenderCommercialRealEstateLoansPage = async (req, res, next) => {
  res.render("services/commercial-real-estate-loans");
};

exports.RenderBusinessTermLoansPage = async (req, res, next) => {
  res.render("services/business-term-loans");
};

exports.RenderOnlineBankingPage = async (req, res, next) => {
  res.render("services/online-banking");
};

exports.RenderWireTransfersPage = async (req, res, next) => {
  res.render("services/wire-transfers");
};

exports.RenderLostCardsPage = async (req, res, next) => {
  res.render("services/lost-cards");
};
