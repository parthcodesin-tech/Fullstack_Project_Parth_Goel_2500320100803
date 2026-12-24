
import { z } from "zod";
import mongoose from "mongoose";
import Post from "../models/Post.js";
import Community from "../models/Community.js";

const postSchema = z.object({
  content: z.string().trim().min(1).max(3000),
  community: z.string().optional().nullable()
});

const isValidId = (id) => mongoose.isValidObjectId(id);

const handlePostError = (res, error, message) => {
  console.error("Post API error:", error.message);
  return res.status(500).json({ success: false, message });
};

const commentSchema = z.object({
  text: z.string().trim().min(1).max(500)
});

export const getPosts = async (req, res) => {
  try {
    const filter = {};

    if (req.query.community) {
      if (!mongoose.isValidObjectId(req.query.community)) {
        return res.status(400).json({
          success: false,
          message: "Invalid community ID"
        });
      }

      filter.community = req.query.community;
    }

    const posts = await Post.find(filter)
      .populate("author", "name profileImage department")
      .populate("community", "name category")
      .populate("comments.user", "name profileImage")
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: posts.length,
      posts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch posts"
    });
  }
};

export const createPost = async (req, res) => {
  try {
    const parsed = postSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Enter valid post content"
      });
    }

    const { content, community } = parsed.data;

    if (community) {
      if (!mongoose.isValidObjectId(community)) {
        return res.status(400).json({
          success: false,
          message: "Invalid community ID"
        });
      }

      const group = await Community.findById(community);

      if (!group) {
        return res.status(404).json({
          success: false,
          message: "Community not found"
        });
      }

      const isMember = group.members.some(
        (id) => id.toString() === req.user.id.toString()
      );

      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: "Join the community before posting"
        });
      }
    }

    const post = await Post.create({
      author: req.user.id,
      community: community || null,
      content
    });

    await post.populate("author", "name profileImage department");
    await post.populate("community", "name category");

    res.status(201).json({
      success: true,
      message: "Post published successfully",
      post
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to create post"
    });
  }
};

export const toggleLike = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid post ID" });
    }
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    const userId = req.user.id.toString();
    const alreadyLiked = post.likes.some(
      (id) => id.toString() === userId
    );

    if (alreadyLiked) {
      post.likes.pull(req.user.id);
    } else {
      post.likes.addToSet(req.user.id);
    }

    await post.save();

    res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likes: post.likes.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update like"
    });
  }
};

export const addComment = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid post ID" });
    }
    const parsed = commentSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid comment"
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    post.comments.push({
      user: req.user.id,
      text: parsed.data.text
    });

    await post.save();
    await post.populate("comments.user", "name profileImage");

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comments: post.comments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to add comment"
    });
  }
};

export const deletePost = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid post ID" });
    }
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    const isAuthor = post.author.toString() === req.user.id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this post"
      });
    }

    await post.deleteOne();

    res.status(200).json({
      success: true,
      message: "Post deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete post"
    });
  }
};

export const deleteComment = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid post ID" });
    }
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    if (!isValidId(req.params.commentId)) {
      return res.status(400).json({ success: false, message: "Invalid comment ID" });
    }

    const comment = post.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found"
      });
    }

    const isAuthor = comment.user.toString() === req.user.id.toString();
    const isPostAuthor = post.author.toString() === req.user.id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isAuthor && !isPostAuthor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this comment"
      });
    }

    comment.deleteOne();
    await post.save();

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete comment"
    });
  }
};


