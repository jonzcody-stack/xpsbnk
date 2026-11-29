const multer = require("multer");
const path = require("path");

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
    fieldSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();
    const allowedExt = [
      ".jpg",
      ".jpeg",
      ".png",
      ".webp",
      ".gif",
      ".jfif",
      ".avif",
      ".bmp",
      ".heic",
      ".heif",
    ];

    if (ext === ".svg" || mime.includes("svg")) {
      cb(new Error("SVG images are not allowed for security reasons."), false);
      return;
    }

    const isRasterMime = mime.startsWith("image/") || (mime === "application/octet-stream" && allowedExt.includes(ext));
    if ((!ext || allowedExt.includes(ext)) && isRasterMime) {
      cb(null, true);
      return;
    }

    cb(new Error("Only JPG, JPEG, PNG, WebP, GIF, AVIF, or HEIC images up to 15MB are allowed."), false);
  },
});
