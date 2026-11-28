const { customAlphabet } = require("nanoid");

exports.Login = (user, req, res) => {
  if (user.isBlocked) {
    req.flash(
      "error",
      "Your account has been disabled by an administrator. Please contact support@xpsbank.com."
    );
    return res.redirect("/u/signin");
  }

  req.logIn(user, function (err) {
    if (err) {
      console.error("Login error:", err);
      req.flash("error", "Unable to sign you in right now. Please try again.");
      return res.redirect("/u/signin");
    }
    req.flash("success", `Welcome back, ${user.firstName}!`);
    return res.redirect("/account/dashboard");
  });
};

const refNanoid = customAlphabet("0123456789ABCDEFGHJKLMNPQRSTUVWXYZ", 8);
exports.generateReference = (prefix = "XPS") => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `${prefix}-${datePart}-${refNanoid()}`;
};

// Generate valid Luhn-compliant 16-digit Visa or Mastercard number
exports.generateCardNumber = (brand = "visa") => {
  const normalized = String(brand || "visa").toLowerCase();
  let prefix = "4532";
  if (normalized === "mastercard") {
    const mcPrefixes = ["51", "52", "53", "54", "55"];
    prefix = mcPrefixes[Math.floor(Math.random() * mcPrefixes.length)];
  }
  const digits = prefix.split("").map(Number);
  while (digits.length < 15) {
    digits.push(Math.floor(Math.random() * 10));
  }
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let val = digits[digits.length - 1 - i];
    if (i % 2 === 0) {
      val *= 2;
      if (val > 9) val -= 9;
    }
    sum += val;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  digits.push(checkDigit);
  return digits.join("");
};

exports.generateCVV = () => {
  return String(Math.floor(100 + Math.random() * 900));
};

exports.sanitizeText = (val = "") => {
  return String(val).replace(/[<>]/g, "").trim();
};

exports.isValidEmail = (email = "") => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());
};
