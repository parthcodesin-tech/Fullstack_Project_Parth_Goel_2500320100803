import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  CalendarDays,
  Users,
  Bell,
  MessageSquare,
  Search,
  Menu,
  X,
  ArrowUpRight,
  Clock3,
  MapPin,
  Plus,
  GraduationCap,
  BookOpen,
  ChevronRight,
  LogOut
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";

const events = [
  {
    title: "Annual Tech Fest 2026",
    category: "TECHNOLOGY",
    date: "26 DEC",
    time: "10:00 AM",
    location: "Main Auditorium",
    color: "bg-violet-100 text-violet-700"
  },
  {
    title: "Campus Sports Meet",
    category: "SPORTS",
    date: "28 DEC",
    time: "09:00 AM",
    location: "Sports Ground",
    color: "bg-emerald-100 text-emerald-700"
  },
  {
    title: "Developer Community Meetup",
    category: "COMMUNITY",
    date: "30 DEC",
    time: "02:00 PM",
    location: "Seminar Hall",
    color: "bg-blue-100 text-blue-700"
  }
];

const activities = [
  {
    title: "New announcement from the department",
    description: "Check the latest academic updates",
    time: "2 hours ago"
  },
  {
    title: "Upcoming campus events",
    description: "Explore events happening this week",
    time: "5 hours ago"
  },
  {
    title: "Community discussion updated",
    description: "New posts are waiting for your response",
    time: "Yesterday"
  }
];

const navigation = [
  { label: "Dashboard", icon: Home },
  { label: "Events", icon: CalendarDays },
  { label: "Communities", icon: Users },
  { label: "Messages", icon: MessageSquare },
  { label: "Notifications", icon: Bell }
];

function Dashboard() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const fetchUnreadNotifications = async () => {
      try {
        const response = await api.get("/notifications");
        const payload = response.data;

        const notifications = Array.isArray(payload)
          ? payload
          : Array.isArray(payload.notifications)
            ? payload.notifications
            : Array.isArray(payload.data)
              ? payload.data
              : Array.isArray(payload.data?.notifications)
                ? payload.data.notifications
                : [];

        if (isMounted) {
          setUnreadCount(
            notifications.filter((notification) => !notification.isRead).length
          );
        }
      } catch (error) {
        console.error("Unable to fetch notifications:", error);
      }
    };

    fetchUnreadNotifications();

    const interval = setInterval(fetchUnreadNotifications, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const fullName = user?.name || "Student";
  const initials = fullName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap size={23} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">CampusConnect</h1>
              <p className="text-xs text-slate-400">Your campus, connected.</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-4">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <nav className="space-y-1">
            {navigation.map(({ label, icon: Icon }) => (
              <button
                key={label}
                onClick={() => {
                  if (label === "Notifications") {
                    navigate("/announcements");
                  } else {
                    setActivePage(label);
                  }
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                  activePage === label
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon size={19} />
                {label}
                {label === "Notifications" && unreadCount > 0 && (
                  <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{fullName}</p>
              <p className="truncate text-xs text-slate-400">
                {user?.department || "Student"} Account
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
        />
      )}

      <main className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-xs text-slate-400">CampusConnect / Workspace</p>
              <h2 className="text-lg font-bold">{activePage}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:flex">
              <Search size={17} className="text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search campus..."
                className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </div>
            <button
              onClick={() => navigate("/announcements")}
              className="relative rounded-xl border border-slate-200 p-2.5 hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell size={19} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
              {initials}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-8 p-5 md:p-8">
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 p-7 text-white md:p-10">
            <div className="relative z-10 max-w-2xl">
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold tracking-wide">
                STUDENT DASHBOARD
              </span>
              <h2 className="mt-5 text-3xl font-bold tracking-tight md:text-4xl">
                Welcome back, {fullName.split(" ")[0]}!
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 md:text-base">
                Stay connected with your campus, discover events, join communities and keep up with everything happening around you.
              </p>
              <button
                onClick={() => setActivePage("Events")}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
              >
                Explore events <ArrowUpRight size={17} />
              </button>
            </div>
            <div className="absolute -right-12 -top-20 h-72 w-72 rounded-full border-[35px] border-white/10" />
            <div className="absolute -bottom-28 right-28 h-64 w-64 rounded-full bg-white/5" />
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Upcoming Events", value: "08", icon: CalendarDays, color: "bg-blue-50 text-blue-600" },
              { label: "Communities Joined", value: "06", icon: Users, color: "bg-violet-50 text-violet-600" },
              { label: "Unread Messages", value: "12", icon: MessageSquare, color: "bg-emerald-50 text-emerald-600" },
              { label: "Notifications", value: String(unreadCount).padStart(2, "0"), icon: Bell, color: "bg-amber-50 text-amber-600" }
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                    <Icon size={21} />
                  </div>
                  <span className="text-xs font-medium text-emerald-600">Active</span>
                </div>
                <p className="mt-5 text-2xl font-bold">{value}</p>
                <p className="mt-1 text-sm text-slate-500">{label}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Upcoming Events</h3>
                  <p className="mt-1 text-sm text-slate-400">Don't miss what's happening on campus</p>
                </div>
                <button
                  onClick={() => setActivePage("Events")}
                  className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  View all <ChevronRight size={17} />
                </button>
              </div>

              <div className="space-y-4">
                {events.map((event) => (
                  <div key={event.title} className="flex gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-indigo-200 hover:bg-slate-50">
                    <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-50 py-2">
                      <span className="text-lg font-bold text-slate-800">{event.date.split(" ")[0]}</span>
                      <span className="text-xs font-semibold text-slate-400">{event.date.split(" ")[1]}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className={`inline-block rounded-md px-2 py-1 text-[10px] font-bold tracking-wide ${event.color}`}>
                        {event.category}
                      </span>
                      <h4 className="mt-2 truncate text-sm font-bold">{event.title}</h4>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><Clock3 size={13} />{event.time}</span>
                        <span className="flex items-center gap-1"><MapPin size={13} />{event.location}</span>
                      </div>
                    </div>
                    <ArrowUpRight className="shrink-0 text-slate-300" size={18} />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Campus Activity</h3>
                  <p className="mt-1 text-sm text-slate-400">Latest updates from your campus</p>
                </div>
                <button
                  onClick={() => navigate("/announcements")}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-50"
                  aria-label="View notifications"
                >
                  <Plus size={19} />
                </button>
              </div>

              <div className="space-y-6">
                {activities.map((activity, index) => (
                  <div key={activity.title} className="flex gap-3">
                    <div className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${index === 0 ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500"}`}>
                      <BookOpen size={16} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold">{activity.title}</h4>
                      <p className="mt-1 text-xs text-slate-400">{activity.description}</p>
                      <p className="mt-2 text-[11px] font-medium text-slate-400">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;

