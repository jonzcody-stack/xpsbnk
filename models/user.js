const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose");

const { generateReference } = require("../utils/helpers");

const TransactionSchema = new mongoose.Schema({
  reference: { type: String, required: true, default: () => generateReference("TXN") },
  amount: { type: Number, required: true },
  fee: { type: Number, default: 0 },
  balanceAfter: { type: Number },
  date: { type: Date, default: Date.now },
  type: {
    type: String,
    enum: ["credit", "debit", "deposit", "withdrawal", "loan", "transfer", "wire", "card"],
    required: true,
  },
  category: { type: String, default: "Transfer" },
  channel: { type: String, default: "Online Banking" },
  status: {
    type: String,
    default: "completed",
    enum: ["pending", "completed", "approved", "verified", "failed", "declined"],
  },
  description: { type: String, default: "" },
  recipientName: { type: String, default: "" },
  recipientAccount: { type: String, default: "" },
  recipientBank: { type: String, default: "" },
  routingNumber: { type: String, default: "" },
  swiftCode: { type: String, default: "" },
  country: { type: String, default: "" },
  narration: { type: String, default: "" },
});

const UserSchema = new mongoose.Schema({
  unique_id: { type: String, required: true, unique: true },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  accountNumber: { type: Number, required: true, unique: true },
  phone: { type: String, required: true, trim: true },
  dateOfBirth: { type: String, required: true },
  occupation: { type: String, default: "" },
  asu: { type: String, default: "" },
  gender: { type: String, required: true },
  residentialAddress: { type: String, required: true, trim: true },
  country: { type: String, required: true, trim: true },

  // ADMIN CONTROLS (Account Login Disable + Transaction Disable)
  isBlocked: { type: Boolean, default: false },
  transactionsDisabled: { type: Boolean, default: false },
  transactionDisabledReason: {
    type: String,
    default: "Transactions are currently restricted on this account. Please contact XPSBank support for assistance.",
  },

  // PROFILE & MEDIA
  avatar: { type: String, default: "" },
  cloudinary_id: { type: String, default: "" },

  // BALANCES & ACCOUNT
  accountType: { type: String, default: "Savings" },
  currency: { type: String, default: "USD" },
  achRoutingNumber: { type: String, default: "" },
  wireRoutingNumber: { type: String, default: "" },
  balance: { type: Number, default: 0.0 },
  totalDeposit: { type: Number, default: 0.0 },
  totalWithdrawn: { type: Number, default: 0.0 },
  withdrawalStatus: { type: String, default: "active", enum: ["inactive", "active"] },

  // VIRTUAL CARD (VISA & MASTERCARD)
  card: {
    cardBrand: { type: String, default: "visa", enum: ["visa", "mastercard"] },
    cardNumber: { type: String, default: "" },
    cardLimit: { type: Number, default: 10000 },
    cardBalance: { type: Number, default: 0 },
    cardHolder: { type: String, default: "" },
    cardCVV: { type: String, default: "" },
    cardExpiryDate: {
      type: Date,
      default: () => new Date(new Date().setFullYear(new Date().getFullYear() + 3)),
    },
    cardStatus: { type: String, default: "inactive", enum: ["active", "inactive", "processing", "frozen"] },
  },

  deposits: [
    {
      reference: { type: String },
      amount: { type: Number },
      method: { type: String },
      address: { type: String },
      hash: { type: String },
      date: { type: Date, default: Date.now },
      status: { type: String, default: "pending", enum: ["pending", "approved", "verified", "declined"] },
    },
  ],

  withdrawals: [
    {
      reference: { type: String },
      unique_id: { type: String },
      amount: { type: Number },
      date: { type: Date, default: Date.now },
      method: { type: String },
      destination: { type: String },
      bankName: { type: String },
      accountNumber: { type: String },
      routingNumber: { type: String },
      status: { type: String, default: "completed", enum: ["pending", "completed", "approved", "declined"] },
    },
  ],

  loans: [
    {
      reference: { type: String },
      amount: { type: Number },
      durationMonths: { type: Number, default: 12 },
      loanType: { type: String, default: "Personal Loan" },
      receiver: { type: String, default: "Customer Care" },
      narration: { type: String },
      date: { type: Date, default: Date.now },
      status: { type: String, default: "processing", enum: ["processing", "approved", "completed", "declined"] },
    },
  ],

  transactions: [TransactionSchema],

  notifications: [
    {
      title: { type: String, default: "XPSBank Notification" },
      description: { type: String },
      date: { type: Date, default: Date.now },
      status: { type: String, default: "pending", enum: ["pending", "read"] },
    },
  ],

  // SECONDARY DETAILS
  city: { type: String, default: "" },
  state: { type: String, default: "" },
  zipCode: { type: String, default: "" },
  nextOfKinName: { type: String, default: "" },
  nextOfKinAddress: { type: String, default: "" },
  nextOfKinRelationship: { type: String, default: "" },
  nextOfKinPhone: { type: String, default: "" },
  nextOfKinEmail: { type: String, default: "" },
  employmentStatus: { type: String, default: "" },
  pin: { type: String, default: "" },
  otpCode: { type: String, default: null },
  otpExpires: { type: Date, default: null },

  // SECURITY & VERIFICATION
  dateRegistered: { type: Date, default: Date.now },
  emailToken: { type: String, default: null },
  isVerified: { type: Boolean, default: false },
  resetPasswordToken: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },
  resetPinToken: { type: String, default: null },
  resetPinExpires: { type: Date, default: null },
});

UserSchema.virtual("fullName").get(function () {
  return `${this.firstName || ""} ${this.lastName || ""}`.trim();
});

UserSchema.set("toJSON", { virtuals: true });
UserSchema.set("toObject", { virtuals: true });

UserSchema.plugin(passportLocalMongoose, { usernameField: "accountNumber" });

module.exports = mongoose.model("User", UserSchema);
