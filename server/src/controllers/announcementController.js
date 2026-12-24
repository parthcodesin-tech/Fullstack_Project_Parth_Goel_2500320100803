import { z } from "zod";
import Announcement from "../models/Announcement.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const announcementSchema = z.object({
  title: z.string().trim().min(3).max(120),
  content: z.string().trim().min(5).max(2000),
  category: z.enum(["general", "academic", "events", "placement", "urgent"])
    .default("general")
});

const getAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find()
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      announcements
    });
  } catch (error) {
    console.error("Get announcements error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch announcements"
    });
  }
};

const createAnnouncement = async (req, res) => {
  try {
    const parsed = announcementSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement details",
        errors: parsed.error.issues.map((issue) => issue.message)
      });
    }

    const announcement = await Announcement.create({
      ...parsed.data,
      createdBy: req.user.id
    });

    const users = await User.find({}, "_id").lean();

    if (users.length > 0) {
      await Notification.insertMany(
        users.map((user) => ({
          user: user._id,
          title: `New ${parsed.data.category} announcement`,
          message: parsed.data.title,
          type: "announcement",
          announcement: announcement._id
        }))
      );
    }

    const populated = await Announcement.findById(announcement._id)
      .populate("createdBy", "name");

    return res.status(201).json({
      success: true,
      message: "Announcement published successfully",
      announcement: populated,
      notificationsCreated: users.length
    });
  } catch (error) {
    console.error("Create announcement error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to publish announcement"
    });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    if (!req.params.id || !req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement ID"
      });
    }

    const announcement = await Announcement.findByIdAndDelete(req.params.id);

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found"
      });
    }

    await Notification.deleteMany({ announcement: announcement._id });

    return res.status(200).json({
      success: true,
      message: "Announcement and related notifications deleted"
    });
  } catch (error) {
    console.error("Delete announcement error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to delete announcement"
    });
  }
};

const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .populate("announcement", "title category")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const unreadCount = await Notification.countDocuments({
      user: req.user.id,
      isRead: false
    });

    return res.status(200).json({
      success: true,
      unreadCount,
      notifications
    });
  } catch (error) {
    console.error("Get notifications error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch notifications"
    });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to update notification"
    });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to update notifications"
    });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to delete notification"
    });
  }
};

export {
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification
};
