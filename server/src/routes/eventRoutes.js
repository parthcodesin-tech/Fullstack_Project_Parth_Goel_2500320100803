import express from "express";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  registerForEvent,
  cancelEventRegistration
} from "../controllers/eventController.js";

const router = express.Router();

router.get("/", protect, getEvents);
router.get("/:id", protect, getEventById);

router.post("/", protect, adminOnly, createEvent);
router.patch("/:id", protect, adminOnly, updateEvent);
router.delete("/:id", protect, adminOnly, deleteEvent);

router.post("/:id/register", protect, registerForEvent);
router.delete("/:id/register", protect, cancelEventRegistration);

export default router;
