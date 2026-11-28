const User = require("../models/user");
const {
  sendEmail,
  cardRequestMessage,
  cardRequestMessageAdmin,
  SUPPORT_EMAIL,
} = require("../utils/email");
const { generateCardNumber, generateCVV, generateReference } = require("../utils/helpers");

exports.RenderVirtualCardView = (req, res) => {
  res.render("account/virtual-card");
};

exports.CardRequestLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    const requestedBrand =
      String(req.body.cardBrand || user.card?.cardBrand || "visa").toLowerCase() === "mastercard"
        ? "mastercard"
        : "visa";

    const needsNewNumber =
      !user.card?.cardNumber ||
      user.card?.cardBrand !== requestedBrand ||
      String(user.card?.cardNumber).length < 16;

    const cardNumber = needsNewNumber ? generateCardNumber(requestedBrand) : String(user.card.cardNumber);
    const cardCVV = needsNewNumber ? generateCVV() : String(user.card.cardCVV || generateCVV());
    const cardExpiryDate = new Date(new Date().setFullYear(new Date().getFullYear() + 3));

    user.card = {
      cardBrand: requestedBrand,
      cardNumber,
      cardHolder: `${user.firstName} ${user.lastName}`.toUpperCase(),
      cardCVV,
      cardLimit: user.card?.cardLimit > 0 ? user.card.cardLimit : 10000,
      cardBalance: user.card?.cardBalance || 0,
      cardExpiryDate,
      cardStatus: "active",
    };

    user.transactions.push({
      reference: generateReference("CRD"),
      amount: 0,
      balanceAfter: user.balance,
      date: new Date(),
      type: "card",
      category: "Virtual Card Issuance",
      channel: requestedBrand === "mastercard" ? "Mastercard" : "Visa",
      status: "completed",
      description: `Issued ${requestedBrand.toUpperCase()} virtual card ending ${cardNumber.slice(-4)}`,
    });

    await user.save();

    await sendEmail({
      to: user.email,
      subject: `XPSBank — Your ${requestedBrand.toUpperCase()} Virtual Card is Active`,
      html: cardRequestMessage(user.firstName, requestedBrand, cardNumber.slice(-4)),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — Virtual Card Issued (${user.firstName})`,
      html: cardRequestMessageAdmin(user.firstName, user.email, requestedBrand),
    });

    req.flash(
      "success",
      `Your XPSBank ${requestedBrand === "mastercard" ? "Mastercard" : "Visa"} virtual card ending in ${cardNumber.slice(-4)} is now active!`
    );
    return res.redirect("/account/virtual-card");
  } catch (err) {
    console.error("[CardRequest Error]", err);
    req.flash("error", "Unable to process virtual card request. Please try again.");
    return res.redirect("/account/virtual-card");
  }
};

exports.ToggleCardFreezeLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || !user.card || !user.card.cardNumber) {
      req.flash("error", "No active virtual card found.");
      return res.redirect("/account/virtual-card");
    }

    if (user.card.cardStatus === "active") {
      user.card.cardStatus = "frozen";
      await user.save();
      req.flash("warning", "Your virtual card has been frozen.");
    } else if (user.card.cardStatus === "frozen") {
      user.card.cardStatus = "active";
      await user.save();
      req.flash("success", "Your virtual card has been unfrozen and is active.");
    } else {
      req.flash("error", "Request a card first before freezing or unfreezing.");
    }

    return res.redirect("/account/virtual-card");
  } catch (err) {
    console.error("[ToggleCardFreeze Error]", err);
    req.flash("error", "Could not update card status.");
    return res.redirect("/account/virtual-card");
  }
};
