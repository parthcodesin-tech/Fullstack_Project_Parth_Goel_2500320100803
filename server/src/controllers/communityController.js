import mongoose from "mongoose";
import { z } from "zod";
import Community from "../models/Community.js";

const communitySchema = z.object({
  name: z.string().trim().min(3).max(80),
  description: z.string().trim().min(10).max(1000),
  category: z.enum([
    "Technology",
    "Cultural",
    "Sports",
    "Academic",
    "Gaming",
    "Career",
    "Other"
  ]),
  imageUrl: z.string().trim().max(500).optional().default(""),
  isPrivate: z.boolean().optional().default(false)
});

const isValidId = (id) => mongoose.isValidObjectId(id);

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const handleError = (res, error) => {
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      success: false,
      message: "Invalid community details",
      errors: error.issues
    });
  }

  console.error("Community API error:", error.message);

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing the community"
  });
};

export const createCommunity = async (req, res) => {
  try {
    const data = communitySchema.parse(req.body);

    const community = await Community.create({
      ...data,
      createdBy: req.user.id,
      members: [req.user.id],
      admins: [req.user.id]
    });

    return res.status(201).json({
      success: true,
      message: "Community created successfully",
      community
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getCommunities = async (req, res) => {
  try {
    const {
      search,
      category,
      page = "1",
      limit = "12"
    } = req.query;

    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));

    const filter = {
      $or: [
        { isPrivate: false },
        { members: req.user.id }
      ]
    };

    if (category && category !== "All") {
      filter.category = category;
    }

    if (typeof search === "string" && search.trim()) {
      const safeSearch = escapeRegex(search.trim());

      filter.$and = [
        {
          $or: [
            { isPrivate: false },
            { members: req.user.id }
          ]
        },
        {
          $or: [
            { name: { $regex: safeSearch, $options: "i" } },
            { description: { $regex: safeSearch, $options: "i" } }
          ]
        }
      ];

      delete filter.$or;
    }

    const [communities, total] = await Promise.all([
      Community.find(filter)
        .populate("createdBy", "name")
        .populate("members", "name department year")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Community.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      communities: communities.map((community) => ({
        ...community.toObject(),
        isMember: community.members.some(
          (member) => String(member._id || member) === String(req.user.id)
        ),
        isAdmin: community.admins.some(
          (adminId) => String(adminId) === String(req.user.id)
        ),
        isCreator: String(community.createdBy?._id || community.createdBy) === String(req.user.id)
      })),
      pagination: {
        total,
        page: pageNumber,
        pages: Math.ceil(total / pageSize),
        limit: pageSize
      }
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getCommunityById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid community ID"
      });
    }

    const community = await Community.findById(id)
      .populate("createdBy", "name")
      .populate("members", "name department year")
      .populate("admins", "name");

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found"
      });
    }

    const isMember = community.members.some(
      (member) => String(member._id) === String(req.user.id)
    );

    if (community.isPrivate && !isMember) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this private community"
      });
    }

    return res.status(200).json({
      success: true,
      community
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const joinCommunity = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid community ID"
      });
    }

    const community = await Community.findById(id);

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found"
      });
    }

    const userId = String(req.user.id);

    const isMember = community.members.some(
      (memberId) => String(memberId) === userId
    );

    if (isMember) {
      return res.status(409).json({
        success: false,
        message: "You are already a member of this community"
      });
    }

    if (community.isPrivate) {
      return res.status(403).json({
        success: false,
        message: "This is a private community. An invitation or admin approval is required."
      });
    }

    community.members.addToSet(req.user.id);
    await community.save();

    return res.status(200).json({
      success: true,
      message: "Joined community successfully",
      community
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const leaveCommunity = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid community ID"
      });
    }

    const community = await Community.findById(id);

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found"
      });
    }

    const userId = String(req.user.id);

    const isMember = community.members.some(
      (memberId) => String(memberId) === userId
    );

    if (!isMember) {
      return res.status(400).json({
        success: false,
        message: "You are not a member of this community"
      });
    }

    if (String(community.createdBy) === userId) {
      return res.status(400).json({
        success: false,
        message: "The community creator cannot leave. Transfer ownership or delete the community first."
      });
    }

    community.members.pull(req.user.id);
    community.admins.pull(req.user.id);
    await community.save();

    return res.status(200).json({
      success: true,
      message: "You left the community successfully"
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const manageCommunityMember = async (req, res) => {
  try {
    const { id, memberId } = req.params;
    const { action } = req.body;

    if (!isValidId(id) || !isValidId(memberId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid community or member ID"
      });
    }

    if (!["promote", "demote", "remove"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be promote, demote or remove"
      });
    }

    const community = await Community.findById(id);

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found"
      });
    }

    const userId = String(req.user.id);
    const targetId = String(memberId);

    const isAdmin = community.admins.some(
      (adminId) => String(adminId) === userId
    );

    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only community admins can manage members"
      });
    }

    const isTargetMember = community.members.some(
      (id) => String(id) === targetId
    );

    if (!isTargetMember) {
      return res.status(404).json({
        success: false,
        message: "Community member not found"
      });
    }

    const isCreator = String(community.createdBy) === targetId;
    const isTargetAdmin = community.admins.some(
      (id) => String(id) === targetId
    );

    if (action === "remove") {
      if (isCreator) {
        return res.status(400).json({
          success: false,
          message: "The community creator cannot be removed"
        });
      }

      if (isTargetAdmin && community.admins.length === 1) {
        return res.status(400).json({
          success: false,
          message: "The last community admin cannot be removed"
        });
      }

      community.members.pull(memberId);
      community.admins.pull(memberId);
    }

    if (action === "promote") {
      community.admins.addToSet(memberId);
    }

    if (action === "demote") {
      if (isCreator) {
        return res.status(400).json({
          success: false,
          message: "The community creator cannot be demoted"
        });
      }

      if (!isTargetAdmin) {
        return res.status(400).json({
          success: false,
          message: "This member is not a community admin"
        });
      }

      if (community.admins.length === 1) {
        return res.status(400).json({
          success: false,
          message: "The last community admin cannot be demoted"
        });
      }

      community.admins.pull(memberId);
    }

    await community.save();

    return res.status(200).json({
      success: true,
      message: `Member ${action} successful`,
      community
    });
  } catch (error) {
    return handleError(res, error);
  }
};
export const deleteCommunity = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid community ID"
      });
    }

    const community = await Community.findById(id);

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found"
      });
    }

    const isAdmin = community.admins.some(
      (adminId) => String(adminId) === String(req.user.id)
    );

    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only community admins can delete this community"
      });
    }

    await community.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Community deleted successfully"
    });
  } catch (error) {
    return handleError(res, error);
  }
};
