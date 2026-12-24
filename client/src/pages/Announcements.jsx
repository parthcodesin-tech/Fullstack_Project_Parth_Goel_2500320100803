import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Megaphone,
  Plus,
  Trash2,
  Check,
  CheckCheck,
  RefreshCw,
  LoaderCircle,
  CalendarDays,
  AlertCircle
} from "lucide-react";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const categories = [
  { value: "general", label: "General" },
  { value: "academic", label: "Academic" },
  { value: "events", label: "Events" },
  { value: "placement", label: "Placement" },
  { value: "urgent", label: "Urgent" }
];

const categoryStyles = {
  general: "bg-slate-100 text-slate-700",
  academic: "bg-blue-100 text-blue-700",
  events: "bg-violet-100 text-violet-700",
  placement: "bg-emerald-100 text-emerald-700",
  urgent: "bg-red-100 text-red-700"
};

const Announcements = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [announcements, setAnnouncements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState("announcements");

  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "general"
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [announcementResponse, notificationResponse] = await Promise.all([
        api.get("/announcements"),
        api.get("/notifications")
      ]);

      setAnnouncements(announcementResponse.data.announcements || []);
      setNotifications(notificationResponse.data.notifications || []);
      setUnreadCount(notificationResponse.data.unreadCount || 0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load announcements and notifications"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePublish = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await api.post("/announcements", form);
      setForm({ title: "", content: "", category: "general" });
      setShowForm(false);
      setMessage("Announcement published and notifications sent");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.errors?.join(", ") ||
        err.response?.data?.message ||
        "Unable to publish announcement"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    if (!window.confirm("Delete this announcement and its notifications?")) {
      return;
    }

    try {
      await api.delete(`/announcements/${id}`);
      setAnnouncements((previous) =>
        previous.filter((item) => item._id !== id)
      );
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete announcement");
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update notification");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update notifications");
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      const target = notifications.find((item) => item._id === id);
      await api.delete(`/notifications/${id}`);
      setNotifications((previous) =>
        previous.filter((item) => item._id !== id)
      );
      if (target && !target.isRead) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete notification");
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-indigo-600">
              <Megaphone size={20} />
              <span className="text-sm font-semibold">CAMPUS CONNECT</span>
            </div>
            <h1 className="text-3xl font-bold text-slate-900">
              Announcements & Notifications
            </h1>
            <p className="mt-2 text-slate-500">
              Stay informed about the latest campus updates
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {message}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 rounded-xl bg-slate-200/70 p-1">
            <button
              onClick={() => setActiveTab("announcements")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                activeTab === "announcements"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Megaphone size={16} />
                Announcements ({announcements.length})
              </span>
            </button>

            <button
              onClick={() => setActiveTab("notifications")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                activeTab === "notifications"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Bell size={16} />
                Notifications
                {unreadCount > 0 && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">
                    {unreadCount}
                  </span>
                )}
              </span>
            </button>
          </div>

          {isAdmin && activeTab === "announcements" && (
            <button
              onClick={() => setShowForm((previous) => !previous)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={17} />
              {showForm ? "Close Form" : "Publish Announcement"}
            </button>
          )}
        </div>

        {showForm && isAdmin && (
          <form
            onSubmit={handlePublish}
            className="mb-6 space-y-4 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Create Campus Announcement
            </h2>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Announcement Title
              </span>
              <input
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                minLength={3}
                maxLength={120}
                required
                placeholder="Enter announcement title"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Category
              </span>
              <select
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3"
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Announcement Details
              </span>
              <textarea
                value={form.content}
                onChange={(event) =>
                  setForm({ ...form, content: event.target.value })
                }
                minLength={5}
                maxLength={2000}
                rows={5}
                required
                placeholder="Write the announcement for campus users..."
                className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <span className="mt-1 block text-right text-xs text-slate-400">
                {form.content.length}/2000 characters
              </span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Megaphone size={18} />
              )}
              {saving ? "Publishing..." : "Publish to Campus"}
            </button>
          </form>
        )}

        {loading ? (
          <div className="flex min-h-56 items-center justify-center text-slate-500">
            <LoaderCircle size={22} className="mr-2 animate-spin" />
            Loading campus updates...
          </div>
        ) : activeTab === "announcements" ? (
          <section className="space-y-4">
            {announcements.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <Megaphone className="mx-auto mb-3 text-slate-300" size={34} />
                <h2 className="font-semibold text-slate-700">
                  No announcements yet
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  New campus announcements will appear here
                </p>
              </div>
            ) : (
              announcements.map((item) => (
                <article
                  key={item._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase ${
                          categoryStyles[item.category] || categoryStyles.general
                        }`}
                      >
                        {item.category}
                      </span>
                      <h2 className="mt-3 text-lg font-bold text-slate-900">
                        {item.title}
                      </h2>
                    </div>

                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteAnnouncement(item._id)}
                        title="Delete announcement"
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {item.content}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={14} />
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                    <span>
                      Published by {item.createdBy?.name || "Campus Admin"}
                    </span>
                  </div>
                </article>
              ))
            )}
          </section>
        ) : (
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500">
                {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
              </p>

              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <CheckCheck size={17} />
                  Mark all as read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <Bell className="mx-auto mb-3 text-slate-300" size={34} />
                <h2 className="font-semibold text-slate-700">
                  You're all caught up
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Your notifications will appear here
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((item) => (
                  <article
                    key={item._id}
                    className={`flex items-start gap-3 rounded-xl border p-4 ${
                      item.isRead
                        ? "border-slate-200 bg-white"
                        : "border-indigo-200 bg-indigo-50/60"
                    }`}
                  >
                    <div className="rounded-lg bg-white p-2 text-indigo-600">
                      <Bell size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-800">
                          {item.title}
                        </h3>
                        {!item.isRead && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            NEW
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-600">
                        {item.message}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {!item.isRead && (
                        <button
                          onClick={() => handleMarkRead(item._id)}
                          title="Mark as read"
                          className="rounded-lg p-2 text-indigo-600 hover:bg-white"
                        >
                          <Check size={17} />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteNotification(item._id)}
                        title="Delete notification"
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
};

export default Announcements;
