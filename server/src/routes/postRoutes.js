import express from "express";
import protect from "../middleware/authMiddleware.js";

import {
  getPosts,
  createPost,
  toggleLike,
  addComment,
  deletePost,
  deleteComment
} from "../controllers/postController.js";

const router = express.Router();

router.use(protect);

router.get("/", getPosts);
router.post("/", createPost);
router.post("/:id/like", toggleLike);
router.post("/:id/comments", addComment);
router.delete("/:id/comments/:commentId", deleteComment);
router.delete("/:id", deletePost);

export default router;
