const express = require("express");
const router = express.Router();
const { isLoggedIn } = require("../middleware");

// CONTROLLERS
const ForgotPassword = require("../controllers/ForgotPassword");
const ResetPassword = require("../controllers/ResetPassword");
const Register = require("../controllers/Register");
const Login = require("../controllers/Login");

// SIGN UP ROUTE
router.get("/u/signup", Register.RenderSignUpForm);

// SIGN UP POST ROUTE HANDLER
router.post("/u/signup", Register.RegistrationLogic);

// EMAIL VERIFICATION ROUTE HANDLERS
router.get("/verify-email", Register.VerifyEmail);
router.get("/verify-email/", Register.VerifyEmail);
router.post("/account/resend-verification", isLoggedIn, Register.ResendVerificationEmail);

// SIGN IN ROUTE
router.get("/u/signin", Login.RenderSignInForm);

// SIGN UP LOGIC
router.post("/u/signin", Login.SignInLogic);

// PIN VERIFICATION VIEW
router.get("/verify-identity", Login.RenderVerifyPinPage);

router.post("/verify-identity", Login.VerifyPin);

// SIGN OUT LOGIC
router.get("/logout", Login.SignOutLogic);
// RENDER FORGOT PASSWORD VIEW
router.get("/u/forgot", ForgotPassword.PasswordResetForm);

// FORGOT PASSWORD POST HANDLER
router.post("/u/forgot", ForgotPassword.PasswordResetLogic);

// RENDER RESET PASSWORD VIEW
router.get("/reset/:token", ResetPassword.RenderResetForm);

// RESET PASSWORD POST HANDLER
router.post("/reset/:token", ResetPassword.ResetPasswordLogic);

// FORGOT PIN & RESET PIN ROUTES
router.get("/u/forgot-pin", ForgotPassword.PinResetForm);
router.post("/u/forgot-pin", ForgotPassword.PinResetLogic);
router.get("/reset-pin/:token", ResetPassword.RenderResetPinForm);
router.post("/reset-pin/:token", ResetPassword.ResetPinLogic);

module.exports = router;
