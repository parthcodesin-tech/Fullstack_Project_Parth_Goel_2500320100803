import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  createCommunity,
  getCommunities,
  getCommunityById,
  joinCommunity,
  leaveCommunity,
  manageCommunityMember,
  deleteCommunity
} from "../controllers/communityController.js";

const router = express.Router();

router.use(protect);

router.get("/", getCommunities);
router.post("/", createCommunity);

router.get("/:id", getCommunityById);
router.post("/:id/join", joinCommunity);
router.delete("/:id/leave", leaveCommunity);
router.patch("/:id/members/:memberId", manageCommunityMember);
router.delete("/:id", deleteCommunity);

export default router;

