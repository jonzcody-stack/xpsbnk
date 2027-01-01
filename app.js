const util = require("util");
util.isArray = Array.isArray;

// Suppress Node 22 DEP0170 emitted by mongodb@3.6 multi-host replica URLs (also prevents credentials in logs)
const origEmitWarning = process.emitWarning.bind(process);
process.emitWarning = (warning, ...args) => {
  const code = (typeof args[1] === "string" ? args[1] : warning && warning.code) || "";
  if (code === "DEP0170") return;
  return origEmitWarning(warning, ...args);
};

const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const passport = require("passport");
const methodOverride = require("method-override");
const flash = require("connect-flash");
const session = require("express-session");
const MongoStore = require("connect-mongo")(session);
const AdminBro = require("admin-bro");
const AdminBroExpressjs = require("admin-bro-expressjs");
const AdminBroMongoose = require("admin-bro-mongoose");
const dotenv = require("dotenv");

dotenv.config();

const path = require("path");
const User = require("./models/user");
const { COUNTRIES } = require("./utils/countries");
const {
  sendEmail,
  depositApprovedMessage,
  depositDeclinedMessage,
  withdrawalApprovedMessage,
  withdrawalDeclinedMessage,
} = require("./utils/email");
const {
  ensureUserRoutingNumbers,
  reconcileUserLedger,
  ensurePayloadReferences,
} = require("./utils/ledger");

// ADMIN BRO CONFIGURATION
AdminBro.registerAdapter(AdminBroMongoose);

const collapsibleArrayComponent = AdminBro.bundle(
  path.join(__dirname, "admin/components/CollapsibleArray")
);

const AdminBroOptions = {
  branding: {
    companyName: "XPSBank Admin",
    softwareBrothers: false,
  },
  resources: [
    {
      resource: User,
      options: {
        properties: {
          isBlocked: {
            label: "Disable Account Login (Blocked)",
            description: "When enabled, this user cannot log in and active sessions are terminated.",
          },
          transactionsDisabled: {
            label: "Disable Transactions",
            description: "When enabled, user can log in but all transfers, deposits, withdrawals, cards, and loans are blocked with feedback.",
          },
          transactionDisabledReason: {
            label: "Transaction Disabled Feedback Message",
          },
          achRoutingNumber: {
            label: "ACH Routing Number (Unique)",
            description: "Uniquely generated 9-digit ACH routing number for this user's deposit account.",
          },
          wireRoutingNumber: {
            label: "Wire Routing Number (Unique)",
            description: "Uniquely generated 9-digit Wire routing number for this user's deposit account.",
          },
          balance: {
            type: "number",
            description: "Automatically updates when deposits, withdrawals, loans, or transactions are added/edited/deleted.",
          },
          totalDeposit: {
            type: "number",
            description: "Auto-calculated from all approved deposits on save.",
          },
          totalWithdrawn: {
            type: "number",
            description: "Auto-calculated from all successful outflows (withdrawals, domestic & wire transfers, debits, cards) on save.",
          },
          deposits: {
            description: "All deposits start as Pending until approved here. Changes sync to Transactions, recalculate Balance & Total Deposit, and email the user on Approved/Declined.",
            components: {
              edit: collapsibleArrayComponent,
              show: collapsibleArrayComponent,
            },
          },
          withdrawals: {
            description: "All withdrawals start as Pending until approved or declined here. Approving deducts Balance & adds to Total Withdrawn, and emails the user.",
            components: {
              edit: collapsibleArrayComponent,
              show: collapsibleArrayComponent,
            },
          },
          loans: {
            description: "Collapsible loan application records. Changes sync bidirectionally with Transactions (channel: Loan Application).",
            components: {
              edit: collapsibleArrayComponent,
              show: collapsibleArrayComponent,
            },
          },
          transactions: {
            description: "Collapsible ledger records. Linked Deposit/Withdrawal/Loan rows sync automatically both ways. Backdated entries sort chronologically.",
            components: {
              edit: collapsibleArrayComponent,
              show: collapsibleArrayComponent,
            },
          },
          notifications: {
            description: "Collapsible in-app notifications sent to this user.",
            components: {
              edit: collapsibleArrayComponent,
              show: collapsibleArrayComponent,
            },
          },
          "deposits.status": {
            availableValues: [
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "declined", label: "Declined" },
            ],
          },
          "withdrawals.status": {
            availableValues: [
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "declined", label: "Declined" },
            ],
          },
          "loans.status": {
            availableValues: [
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "declined", label: "Declined" },
            ],
          },
          "transactions.status": {
            availableValues: [
              { value: "pending", label: "Pending" },
              { value: "successful", label: "Successful" },
              { value: "failed", label: "Failed" },
              { value: "declined", label: "Declined" },
            ],
          },
          "notifications.status": {
            availableValues: [
              { value: "pending", label: "Unread (pending)" },
              { value: "read", label: "Read" },
            ],
          },
          pin: { type: "string" },
          otpCode: {
            label: "Generated OTP Code (6-Digit)",
            description: "Most recently generated transfer OTP code for this customer.",
          },
          otpExpires: {
            label: "OTP Expires At",
          },
          "card.cardBrand": {
            availableValues: [
              { value: "visa", label: "Visa" },
              { value: "mastercard", label: "Mastercard" },
            ],
          },
          "card.cardStatus": {
            availableValues: [
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
              { value: "processing", label: "Processing" },
              { value: "frozen", label: "Frozen" },
            ],
          },
          hash: { isVisible: false },
          salt: { isVisible: false },
        },
        editProperties: [
          "firstName",
          "lastName",
          "email",
          "accountNumber",
          "phone",
          "accountType",
          "currency",
          "isVerified",
          "isBlocked",
          "transactionsDisabled",
          "transactionDisabledReason",
          "otpCode",
          "otpExpires",
          "pin",
          "balance",
          "totalDeposit",
          "totalWithdrawn",
          "achRoutingNumber",
          "wireRoutingNumber",
          "withdrawalStatus",
          "card.cardBrand",
          "card.cardStatus",
          "card.cardNumber",
          "card.cardHolder",
          "card.cardCVV",
          "card.cardExpiryDate",
          "card.cardLimit",
          "card.cardBalance",
          "deposits",
          "withdrawals",
          "loans",
          "transactions",
          "notifications",
          "country",
          "residentialAddress",
          "city",
          "state",
          "zipCode",
          "dateOfBirth",
          "gender",
          "occupation",
          "employmentStatus",
          "asu",
          "nextOfKinName",
          "nextOfKinRelationship",
          "nextOfKinPhone",
          "nextOfKinEmail",
          "nextOfKinAddress",
          "avatar",
          "cloudinary_id",
          "emailToken",
          "resetPasswordToken",
          "resetPasswordExpires",
          "resetPinToken",
          "resetPinExpires",
          "unique_id",
        ],
        showProperties: [
          "firstName",
          "lastName",
          "email",
          "accountNumber",
          "phone",
          "accountType",
          "currency",
          "isVerified",
          "isBlocked",
          "transactionsDisabled",
          "transactionDisabledReason",
          "otpCode",
          "otpExpires",
          "pin",
          "balance",
          "totalDeposit",
          "totalWithdrawn",
          "achRoutingNumber",
          "wireRoutingNumber",
          "withdrawalStatus",
          "card.cardBrand",
          "card.cardStatus",
          "card.cardNumber",
          "card.cardHolder",
          "card.cardCVV",
          "card.cardExpiryDate",
          "card.cardLimit",
          "card.cardBalance",
          "deposits",
          "withdrawals",
          "loans",
          "transactions",
          "notifications",
          "country",
          "residentialAddress",
          "city",
          "state",
          "zipCode",
          "dateOfBirth",
          "gender",
          "occupation",
          "employmentStatus",
          "asu",
          "nextOfKinName",
          "nextOfKinRelationship",
          "nextOfKinPhone",
          "nextOfKinEmail",
          "nextOfKinAddress",
          "avatar",
          "cloudinary_id",
          "emailToken",
          "resetPasswordToken",
          "resetPasswordExpires",
          "resetPinToken",
          "resetPinExpires",
          "unique_id",
          "dateRegistered",
        ],
        actions: {
          edit: {
            before: async (request, context) => {
              if (request.method === "post" && context.record) {
                context._xpsPrevUser = await User.findById(context.record.id()).lean();
                if (request.payload) {
                  ensurePayloadReferences(request.payload);
                }
              }
              return request;
            },
            after: async (response, request, context) => {
              if (request.method === "post" && response.record && (!response.record.errors || !Object.keys(response.record.errors).length)) {
                try {
                  const user = await User.findById(response.record.id);
                  if (user) {
                    const routingChanged = await ensureUserRoutingNumbers(user, User);
                    const ledgerResult = reconcileUserLedger(user, {
                      prevUser: context._xpsPrevUser || null,
                      source: "admin",
                    });
                    if (routingChanged || ledgerResult.changed) {
                      user.markModified("deposits");
                      user.markModified("withdrawals");
                      user.markModified("loans");
                      user.markModified("transactions");
                      user.markModified("notifications");
                      await user.save();
                    }

                    // Send deposit approval / decline emails on status transitions
                    if (ledgerResult.newlyApprovedDeposits && ledgerResult.newlyApprovedDeposits.length) {
                      for (const dep of ledgerResult.newlyApprovedDeposits) {
                        sendEmail({
                          to: user.email,
                          subject: `XPSBank — Deposit Approved ($${Number(dep.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`,
                          html: depositApprovedMessage(
                            user.firstName,
                            user.lastName,
                            dep.amount,
                            dep.method,
                            dep.reference,
                            user.balance
                          ),
                        }).catch((emailErr) => console.error("[Deposit Approved Email Error]", emailErr));
                      }
                    }

                    if (ledgerResult.newlyDeclinedDeposits && ledgerResult.newlyDeclinedDeposits.length) {
                      for (const dep of ledgerResult.newlyDeclinedDeposits) {
                        sendEmail({
                          to: user.email,
                          subject: `XPSBank — Deposit Declined (${dep.reference})`,
                          html: depositDeclinedMessage(
                            user.firstName,
                            user.lastName,
                            dep.amount,
                            dep.method,
                            dep.reference
                          ),
                        }).catch((emailErr) => console.error("[Deposit Declined Email Error]", emailErr));
                      }
                    }

                    // Send withdrawal approval / decline emails on status transitions
                    if (ledgerResult.newlyApprovedWithdrawals && ledgerResult.newlyApprovedWithdrawals.length) {
                      for (const wd of ledgerResult.newlyApprovedWithdrawals) {
                        sendEmail({
                          to: user.email,
                          subject: `XPSBank — Withdrawal Approved ($${Number(wd.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`,
                          html: withdrawalApprovedMessage(
                            user.fullName || user.firstName,
                            wd.amount,
                            wd.method,
                            wd.destination,
                            wd.reference,
                            user.balance
                          ),
                        }).catch((emailErr) => console.error("[Withdrawal Approved Email Error]", emailErr));
                      }
                    }

                    if (ledgerResult.newlyDeclinedWithdrawals && ledgerResult.newlyDeclinedWithdrawals.length) {
                      for (const wd of ledgerResult.newlyDeclinedWithdrawals) {
                        sendEmail({
                          to: user.email,
                          subject: `XPSBank — Withdrawal Declined (${wd.reference})`,
                          html: withdrawalDeclinedMessage(
                            user.fullName || user.firstName,
                            wd.amount,
                            wd.method,
                            wd.destination,
                            wd.reference
                          ),
                        }).catch((emailErr) => console.error("[Withdrawal Declined Email Error]", emailErr));
                      }
                    }

                    const refreshed = await context.resource.findOne(user._id);
                    if (refreshed) {
                      response.record = refreshed.toJSON(context.currentAdmin);
                    }
                  }
                } catch (syncErr) {
                  console.error("[AdminBro Ledger Sync Error]", syncErr);
                }
              }
              return response;
            },
          },
          new: {
            before: async (request) => {
              if (request.method === "post" && request.payload) {
                ensurePayloadReferences(request.payload);
              }
              return request;
            },
            after: async (response, request, context) => {
              if (request.method === "post" && response.record && (!response.record.errors || !Object.keys(response.record.errors).length)) {
                try {
                  const user = await User.findById(response.record.id);
                  if (user) {
                    const routingChanged = await ensureUserRoutingNumbers(user, User);
                    const ledgerResult = reconcileUserLedger(user, { source: "admin" });
                    if (routingChanged || ledgerResult.changed) {
                      user.markModified("deposits");
                      user.markModified("transactions");
                      await user.save();
                    }
                    const refreshed = await context.resource.findOne(user._id);
                    if (refreshed) {
                      response.record = refreshed.toJSON(context.currentAdmin);
                    }
                  }
                } catch (syncErr) {
                  console.error("[AdminBro New User Sync Error]", syncErr);
                }
              }
              return response;
            },
          },
        },
        listProperties: [
          "accountNumber",
          "firstName",
          "lastName",
          "email",
          "balance",
          "totalDeposit",
          "achRoutingNumber",
          "isBlocked",
          "transactionsDisabled",
          "isVerified",
        ],
      },
    },
  ],
};

const ADMIN = {
  email: process.env.ADMIN_LOGIN_EMAIL || "admin@xpsbank.com",
  password: process.env.ADMIN_LOGIN_PASSWORD || "paranormal4196#",
};

const ADMIN2 = {
  email: "cozybeatzinc@gmail.com",
  password: process.env.ADMIN2_LOGIN_PASSWORD || "slimeball",
};

const adminBro = new AdminBro(AdminBroOptions);
const adminRouter = AdminBroExpressjs.buildAuthenticatedRouter(
  adminBro,
  {
    authenticate: async (email, password) => {
      if (email === ADMIN.email && password === ADMIN.password) {
        return ADMIN;
      }
      if (email === ADMIN2.email && password === ADMIN2.password) {
        return ADMIN2;
      }
      return false;
    },
    cookieName: "admin-bro",
    cookiePassword: process.env.ADMIN_COOKIE_SECRET || "xpsbank_admin_session_key_2026",
  },
  null,
  {
    store: new MongoStore({
      mongooseConnection: mongoose.connection,
      collection: "admin_sessions",
      touchAfter: 24 * 3600,
    }),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  }
);

app.set("trust proxy", 1);

app.use(adminBro.options.rootPath, adminRouter);

// MONGO DB CONNECTION WITH FALLBACK & RETRY HANDLING
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/xpsbank";
let isDbConnected = false;

mongoose.connection.on("connected", () => {
  isDbConnected = true;
  console.log("> MongoDB connected successfully.");
});

mongoose.connection.on("disconnected", () => {
  isDbConnected = false;
  console.warn("> MongoDB disconnected.");
});

mongoose.connection.on("error", (err) => {
  isDbConnected = false;
  console.error("> MongoDB connection error:", err.message);
});

function connectMongo() {
  return mongoose
    .connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      useCreateIndex: true,
      useFindAndModify: false,
      serverSelectionTimeoutMS: 30000,
      family: 4,
    })
    .catch((err) => {
      console.error("> Initial MongoDB connection failed:", err.message);
      if (require.main === module) {
        setTimeout(() => {
          if (mongoose.connection.readyState === 0) {
            console.log("> Retrying MongoDB connection...");
            connectMongo();
          }
        }, 10000);
      }
    });
}

connectMongo();

app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.set("view engine", "ejs");
app.use(express.static(__dirname + "/public"));
app.use(flash());
app.use(methodOverride("_method"));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "xpsbank_secure_session_secret_2026",
    store: new MongoStore({
      mongooseConnection: mongoose.connection,
      touchAfter: 24 * 3600,
    }),
    rolling: true,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  })
);

// PASSPORT CONFIGURATION
app.use(passport.initialize());
app.use(passport.session());
passport.use(User.createStrategy());
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// LOCALS & NETWORK/DB FALLBACK GUARD
app.use((req, res, next) => {
  res.locals.currentUser = req.user || null;
  res.locals.currentPath = req.path;
  res.locals.success = req.flash("success");
  res.locals.warning = req.flash("warning");
  res.locals.error = req.flash("error");
  res.locals.brandName = "XPSBank";
  res.locals.supportEmail = process.env.ADMIN_EMAIL || "support@xpsbank.com";
  res.locals.unverifiedDomesticLimit = 500;
  res.locals.countries = COUNTRIES;
  res.locals.dbAvailable = isDbConnected || mongoose.connection.readyState === 1;
  next();
});

// Graceful database outage fallback for routes needing DB
app.use((req, res, next) => {
  const ready = mongoose.connection.readyState === 1;
  const needsDb =
    req.path.startsWith("/account") ||
    req.path.startsWith("/u/") ||
    req.path.startsWith("/verify-") ||
    req.path.startsWith("/reset");

  if (!ready && needsDb) {
    return res.status(503).render("error", {
      statusCode: 503,
      title: "Temporary Service Disruption",
      message:
        "We are experiencing a temporary database or network connectivity issue. Your funds and account data remain safe. Please retry in a few moments.",
      canRetry: true,
    });
  }
  next();
});

// ROUTES
app.use(require("./routes/account"));
app.use(require("./routes/auth"));
app.use(require("./routes/card"));
app.use(require("./routes/fund"));
app.use(require("./routes/index"));
app.use(require("./routes/loan"));
app.use(require("./routes/transfer"));
app.use(require("./routes/withdraw"));

// 404 FALLBACK
app.use((req, res) => {
  res.status(404).render("error", {
    statusCode: 404,
    title: "Page Not Found",
    message: "The XPSBank page you requested could not be found or has been moved.",
    canRetry: false,
  });
});

// GLOBAL SERVER ERROR FALLBACK (INCLUDING MULTER UPLOAD ERRORS)
app.use((err, req, res, next) => {
  console.error("[XPSBank Server Error]", err);
  if (err && err.name === "MulterError") {
    req.flash("error", `Upload failed: ${err.message}`);
    return res.redirect("back");
  }
  if (err && err.message && err.message.includes("File type is not supported")) {
    req.flash("error", err.message);
    return res.redirect("back");
  }
  if (err && err.message && err.message.includes("Only JPG")) {
    req.flash("error", err.message);
    return res.redirect("back");
  }
  if (res.headersSent) {
    return next(err);
  }
  return res.status(500).render("error", {
    statusCode: 500,
    title: "Something Went Wrong",
    message:
      "An unexpected server error occurred. Please try again or contact XPSBank support if the issue persists.",
    canRetry: true,
  });
});

const port = process.env.PORT || 8080;
if (require.main === module) {
  app.listen(port, () => {
    console.log(`> XPSBank Started on port ${port}...`);
  });
}

module.exports = app;
