import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement
} from "../controllers/announcementController.js";

const router = express.Router();

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required"
    });
  }

  next();
};

router.use(protect);
router.get("/", getAnnouncements);
router.post("/", requireAdmin, createAnnouncement);
router.delete("/:id", requireAdmin, deleteAnnouncement);

export default router;
