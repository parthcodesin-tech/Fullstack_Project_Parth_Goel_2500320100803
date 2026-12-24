import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  CalendarDays,
  UsersRound,
  MessageSquare,
  ShieldCheck,
  Activity,
  RefreshCw,
  LoaderCircle
} from "lucide-react";
import api from "../services/api.js";

const statCards = [
  {
    key: "totalStudents",
    label: "Students",
    icon: Users,
    color: "bg-blue-50 text-blue-600"
  },
  {
    key: "totalEvents",
    label: "Campus Events",
    icon: CalendarDays,
    color: "bg-violet-50 text-violet-600"
  },
  {
    key: "totalCommunities",
    label: "Communities",
    icon: UsersRound,
    color: "bg-emerald-50 text-emerald-600"
  },
  {
    key: "totalPosts",
    label: "Social Posts",
    icon: MessageSquare,
    color: "bg-amber-50 text-amber-600"
  }
];

const activityIcons = {
  user: Users,
  event: CalendarDays,
  community: UsersRound,
  post: MessageSquare
};

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalAdmins: 0,
    totalEvents: 0,
    totalCommunities: 0,
    totalPosts: 0
  });

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/dashboard");
      setStats(response.data.stats);
      setActivities(response.data.recentActivity || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load admin dashboard"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-indigo-600">
              <ShieldCheck size={20} />
              <span className="text-sm font-semibold">ADMINISTRATION</span>
            </div>
            <h1 className="text-3xl font-bold text-slate-900">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-slate-500">
              Monitor CampusConnect platform activity and statistics
            </p>
          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center text-slate-500">
            <LoaderCircle size={22} className="mr-2 animate-spin" />
            Loading platform statistics...
          </div>
        ) : (
          <>
            <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map((card) => {
                const Icon = card.icon;

                return (
                  <article
                    key={card.key}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500">
                          {card.label}
                        </p>
                        <p className="mt-3 text-3xl font-bold text-slate-900">
                          {stats[card.key] ?? 0}
                        </p>
                      </div>
                      <div className={`rounded-xl p-3 ${card.color}`}>
                        <Icon size={24} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <section className="mt-6 grid gap-5 lg:grid-cols-3">
              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-slate-500">
                  Total platform accounts
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {(stats.totalStudents || 0) + (stats.totalAdmins || 0)}
                </p>
                <div className="mt-4 flex justify-between text-sm text-slate-500">
                  <span>Students</span>
                  <strong className="text-slate-800">
                    {stats.totalStudents || 0}
                  </strong>
                </div>
                <div className="mt-2 flex justify-between text-sm text-slate-500">
                  <span>Administrators</span>
                  <strong className="text-slate-800">
                    {stats.totalAdmins || 0}
                  </strong>
                </div>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="mb-5 flex items-center gap-2">
                  <Activity size={19} className="text-indigo-600" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Recent Platform Activity
                  </h2>
                </div>

                {activities.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No recent activity available
                  </p>
                ) : (
                  <div className="space-y-4">
                    {activities.map((activity, index) => {
                      const Icon = activityIcons[activity.type] || Activity;

                      return (
                        <div
                          key={`${activity.type}-${activity.createdAt}-${index}`}
                          className="flex items-start gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                        >
                          <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                            <Icon size={17} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-800">
                              {activity.title}
                            </p>
                            {activity.detail && (
                              <p className="mt-1 truncate text-xs text-slate-500">
                                {activity.detail}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-slate-400">
                              {new Date(activity.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            </section>
          </>
        )}
      </div>
    </main>
  );
};

export default AdminDashboard;
