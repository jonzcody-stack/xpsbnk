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

const User = require("./models/user");

// ADMIN BRO CONFIGURATION
AdminBro.registerAdapter(AdminBroMongoose);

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
          balance: { type: "number" },
          pin: { type: "string" },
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
        listProperties: [
          "accountNumber",
          "firstName",
          "lastName",
          "email",
          "balance",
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
const adminRouter = AdminBroExpressjs.buildAuthenticatedRouter(adminBro, {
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
});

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
      serverSelectionTimeoutMS: 15000,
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
