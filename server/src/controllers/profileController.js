import { z } from "zod";
import User from "../models/User.js";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(50),
  department: z.string().trim().max(100).optional().or(z.literal("")),
  year: z.coerce.number().int().min(1).max(5).optional(),
  bio: z.string().trim().max(300).optional(),
  profileImage: z.string().trim().url().or(z.literal("")).optional()
});

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email role department year bio profileImage createdAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      profile: user
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch profile"
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const result = profileSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid profile details",
        errors: result.error.issues.map((issue) => issue.message)
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const { name, department, year, bio, profileImage } = result.data;

    user.name = name;
    user.department = department ?? "";
    user.year = year;
    user.bio = bio ?? "";
    user.profileImage = profileImage ?? "";

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        year: user.year,
        bio: user.bio,
        profileImage: user.profileImage,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to update profile"
    });
  }
};

export { getProfile, updateProfile };
