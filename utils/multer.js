const multer = require("multer");
const path = require("path");

module.exports = multer({
  storage: multer.diskStorage({}),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();
    const allowedExt = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".jfif", ".avif", ".bmp"];
    const isRasterMime = mime.startsWith("image/") && !mime.includes("svg");

    if ((!ext || allowedExt.includes(ext)) && isRasterMime) {
      cb(null, true);
      return;
    }

    cb(new Error("Only JPG, JPEG, PNG, WebP, GIF, or AVIF images up to 8MB are allowed."), false);
  },
});
