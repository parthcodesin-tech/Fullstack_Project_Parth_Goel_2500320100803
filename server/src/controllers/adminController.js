import User from "../models/User.js";
import Event from "../models/Event.js";
import Community from "../models/Community.js";
import Post from "../models/Post.js";

const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalStudents,
      totalAdmins,
      totalEvents,
      totalCommunities,
      totalPosts,
      latestUsers,
      latestEvents,
      latestCommunities,
      latestPosts
    ] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "admin" }),
      Event.countDocuments(),
      Community.countDocuments(),
      Post.countDocuments(),
      User.find().select("name email role createdAt").sort({ createdAt: -1 }).limit(5).lean(),
      Event.find().select("title name createdAt").sort({ createdAt: -1 }).limit(5).lean(),
      Community.find().select("name createdAt").sort({ createdAt: -1 }).limit(5).lean(),
      Post.find().select("content createdAt").sort({ createdAt: -1 }).limit(5).lean()
    ]);

    const recentActivity = [
      ...latestUsers.map((item) => ({
        type: "user",
        title: `${item.name} joined CampusConnect`,
        detail: item.email,
        createdAt: item.createdAt
      })),
      ...latestEvents.map((item) => ({
        type: "event",
        title: `Event added: ${item.title || item.name || "Untitled event"}`,
        detail: "Campus event",
        createdAt: item.createdAt
      })),
      ...latestCommunities.map((item) => ({
        type: "community",
        title: `Community created: ${item.name}`,
        detail: "Campus community",
        createdAt: item.createdAt
      })),
      ...latestPosts.map((item) => ({
        type: "post",
        title: "New post published",
        detail: String(item.content || "").slice(0, 100),
        createdAt: item.createdAt
      }))
    ]
      .filter((item) => item.createdAt)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalAdmins,
        totalEvents,
        totalCommunities,
        totalPosts
      },
      recentActivity
    });
  } catch (error) {
    console.error("Admin dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load admin dashboard"
    });
  }
};

export { getAdminDashboard };
