const multer = require("multer");
const path = require("path");

module.exports = multer({
  storage: multer.diskStorage({}),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const allowedExt = [".jpg", ".jpeg", ".png", ".webp"];
    const allowedMime = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

    if (!allowedExt.includes(ext) || !allowedMime.includes(file.mimetype)) {
      cb(new Error("Only JPG, JPEG, PNG, and WebP images up to 5MB are allowed."), false);
      return;
    }
    cb(null, true);
  },
});
