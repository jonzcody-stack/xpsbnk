const User = require("../models/user");
const {
  sendEmail,
  cardRequestMessage,
  cardRequestMessageAdmin,
  SUPPORT_EMAIL,
} = require("../utils/email");
const { generateCardNumber, generateCVV, generateReference } = require("../utils/helpers");

async function syncApprovedCard(user) {
  if (!user || !user.card || user.card.cardStatus !== "active") return false;
  let changed = false;

  // Ensure card credentials exist if an admin flipped cardStatus directly to active in AdminBro
  if (!user.card.cardNumber || String(user.card.cardNumber).length < 16) {
    const brand = String(user.card.cardBrand || "visa").toLowerCase() === "mastercard" ? "mastercard" : "visa";
    user.card.cardBrand = brand;
    user.card.cardNumber = generateCardNumber(brand);
    changed = true;
  }
  if (!user.card.cardCVV) {
    user.card.cardCVV = generateCVV();
    changed = true;
  }
  if (!user.card.cardHolder) {
    user.card.cardHolder = `${user.firstName} ${user.lastName}`.toUpperCase();
    changed = true;
  }
  if (!user.card.cardLimit) {
    user.card.cardLimit = 10000;
    changed = true;
  }

  // Mark pending card request transactions completed once approved in AdminBro
  if (Array.isArray(user.transactions)) {
    user.transactions.forEach((txn) => {
      if (txn.type === "card" && txn.status === "pending") {
        txn.status = "successful";
        txn.description = `Approved ${String(user.card.cardBrand || "visa").toUpperCase()} virtual card ending ${String(user.card.cardNumber).slice(-4)}`;
        changed = true;
      }
    });
  }

  if (changed) {
    await user.save();
  }
  return changed;
}

exports.syncApprovedCard = syncApprovedCard;

exports.RenderVirtualCardView = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      await syncApprovedCard(user);
      req.user = user;
      if (res.locals) res.locals.currentUser = user;
    }
  } catch (err) {
    console.error("[RenderVirtualCard Error]", err);
  }
  return res.render("account/virtual-card");
};

exports.CardRequestLogic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.redirect("/u/signin");

    if (user.card && user.card.cardStatus === "processing") {
      req.flash(
        "warning",
        "Your virtual card request is already pending administrator approval. Please wait for approval in AdminBro."
      );
      return res.redirect("/account/virtual-card");
    }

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
      cardStatus: "processing",
    };

    user.transactions.push({
      reference: generateReference("CRD"),
      amount: 0,
      balanceAfter: user.balance,
      date: new Date(),
      type: "card",
      category: "Virtual Card Request",
      channel: requestedBrand === "mastercard" ? "Mastercard" : "Visa",
      status: "pending",
      description: `Requested ${requestedBrand.toUpperCase()} virtual card (pending admin approval)`,
    });

    user.notifications.unshift({
      title: "Virtual Card Request Submitted",
      description: `Your ${requestedBrand.toUpperCase()} virtual card request is awaiting administrator approval.`,
      date: new Date(),
      status: "pending",
    });

    await user.save();

    await sendEmail({
      to: user.email,
      subject: `XPSBank — ${requestedBrand.toUpperCase()} Virtual Card Request Pending Approval`,
      html: cardRequestMessage(user.firstName, requestedBrand, cardNumber.slice(-4)),
    });

    await sendEmail({
      to: SUPPORT_EMAIL,
      subject: `XPSBank Admin — Virtual Card Approval Required (${user.firstName})`,
      html: cardRequestMessageAdmin(user.firstName, user.email, requestedBrand),
    });

    req.flash(
      "success",
      `Your ${requestedBrand === "mastercard" ? "Mastercard" : "Visa"} virtual card request has been submitted and is awaiting administrator approval.`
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
      req.flash("error", "No virtual card found.");
      return res.redirect("/account/virtual-card");
    }

    if (user.card.cardStatus === "processing" || user.card.cardStatus === "inactive") {
      req.flash("warning", "Your virtual card must be approved by an administrator before it can be managed.");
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
    }

    return res.redirect("/account/virtual-card");
  } catch (err) {
    console.error("[ToggleCardFreeze Error]", err);
    req.flash("error", "Could not update card status.");
    return res.redirect("/account/virtual-card");
  }
};
