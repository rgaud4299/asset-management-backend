import multer from "multer";
import path from "path";
import os from "os";

// Use OS temp dir — always writable in Docker/ECS even on read-only root filesystems
const tempDir = os.tmpdir();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, tempDir);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(
      Math.random() * 1e9
    )}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const isDocument = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/plain",
      "text/csv",
      "application/csv",
      "application/octet-stream",
    ].includes(file.mimetype);
    const isSpreadsheetExt = [".csv", ".xlsx", ".xls"].includes(ext);

    if (
      !file.mimetype.startsWith("image/") &&
      !file.mimetype.startsWith("video/") &&
      !file.mimetype.startsWith("audio/") &&
      !isDocument &&
      !isSpreadsheetExt
    ) {
      cb(new Error("Only image, video, audio or document allowed"));
    } else {
      cb(null, true);
    }
  },
});
