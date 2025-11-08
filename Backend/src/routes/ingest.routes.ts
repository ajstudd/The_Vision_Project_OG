import { Router } from "express";
import multer from "multer";
import { ingestController } from "../controllers/ingest.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: (_req, file, cb) => {
    // Accept images only
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

/**
 * @route   POST /api/ingest
 * @desc    Ingest content (text, URL, or image)
 * @access  Private
 */
router.post("/", authMiddleware, upload.single("image"), (req, res) =>
  ingestController.ingest(req, res)
);

export default router;
