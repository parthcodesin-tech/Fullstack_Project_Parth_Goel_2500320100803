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

    if (search?.trim()) {
      filter.$and = [
        {
          $or: [
            { isPrivate: false },
            { members: req.user.id }
          ]
        },
        {
          $or: [
            { name: { $regex: search.trim(), $options: "i" } },
            { description: { $regex: search.trim(), $options: "i" } }
          ]
        }
      ];
      delete filter.$or;
    }

    const [communities, total] = await Promise.all([
      Community.find(filter)
        .populate("createdBy", "name")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Community.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      communities,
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
    const community = await Community.findById(req.params.id)
      .populate("createdBy", "name")
      .populate("members", "name department year")
      .populate("admins", "name");

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found"
      });
    }

    if (
      community.isPrivate &&
      !community.members.some((member) => String(member._id) === String(req.user.id))
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this private community"
      });
    }

    return res.status(200).json({
      success: true,
      community
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid community ID"
      });
    }
    return handleError(res, error);
  }
};

export const joinCommunity = async (req, res) => {
  try {
    const community = await Community.findOneAndUpdate(
      {
        _id: req.params.id,
        members: { $ne: req.user.id }
      },
      { $addToSet: { members: req.user.id } },
      { new: true }
    );

    if (!community) {
      const existing = await Community.exists({ _id: req.params.id });

      return res.status(existing ? 409 : 404).json({
        success: false,
        message: existing
          ? "You are already a member of this community"
          : "Community not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Joined community successfully",
      community
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid community ID"
      });
    }
    return handleError(res, error);
  }
};

export const leaveCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found"
      });
    }

    const userId = String(req.user.id);
    const isMember = community.members.some((id) => String(id) === userId);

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
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid community ID"
      });
    }
    return handleError(res, error);
  }
};

export const deleteCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({
        success: false,
        message: "Community not found"
      });
    }

    const isAdmin = community.admins.some(
      (id) => String(id) === String(req.user.id)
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
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid community ID"
      });
    }
    return handleError(res, error);
  }
};
