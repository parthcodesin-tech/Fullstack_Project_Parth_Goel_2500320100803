
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Search,
  Plus,
  X,
  LoaderCircle,
  UsersRound,
  Code2,
  Trophy,
  Palette,
  BookOpen,
  Gamepad2,
  Briefcase,
  Layers
} from "lucide-react";
import api from "../services/api.js";

const categories = [
  "All",
  "Technology",
  "Cultural",
  "Sports",
  "Academic",
  "Gaming",
  "Career",
  "Other"
];

const categoryIcons = {
  Technology: Code2,
  Cultural: Palette,
  Sports: Trophy,
  Academic: BookOpen,
  Gaming: Gamepad2,
  Career: Briefcase,
  Other: Layers
};

const Communities = () => {
  const [communities, setCommunities] = useState([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Technology",
    isPrivate: false
  });

  const loadCommunities = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};
      if (category !== "All") params.category = category;
      if (search.trim()) params.search = search.trim();

      const response = await api.get("/communities", { params });
      setCommunities(response.data.communities || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load communities"
      );
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    const timer = setTimeout(loadCommunities, 300);
    const manageMember = async (community, member, action) => {
    const memberId = member._id || member;

    try {
      setError("");

      await api.patch(
        `/communities/${community._id}/members/${memberId}`,
        { action }
      );

      await loadCommunities();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to manage community member"
      );
    }
  };
  return () => clearTimeout(timer);
  }, [loadCommunities]);

  const createCommunity = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      await api.post("/communities", form);

      setForm({
        name: "",
        description: "",
        category: "Technology",
        isPrivate: false
      });

      setShowForm(false);
      await loadCommunities();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create community"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const updateMembership = async (community) => {
    const id = community._id;
    const isMember = Boolean(community.isMember);

    try {
      setError("");

      if (isMember) {
        await api.delete(`/communities/${id}/leave`);
      } else {
        await api.post(`/communities/${id}/join`);
      }

      await loadCommunities();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update membership"
      );
    }
  };

  const manageMember = async (community, member, action) => {
    const memberId = member._id || member;

    try {
      setError("");

      await api.patch(
        `/communities/${community._id}/members/${memberId}`,
        { action }
      );

      await loadCommunities();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to manage community member"
      );
    }
  };
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Campus Communities
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Discover groups and connect with students who share your interests
            </p>
          </div>

          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create Community
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mb-7 flex flex-col gap-4 md:flex-row">
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-3.5 text-slate-400"
              size={19}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search communities..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                category === item
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-600 hover:bg-indigo-50"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {showForm && (
          <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Create a Community
              </h2>
              <button onClick={() => setShowForm(false)}>
                <X size={22} className="text-slate-500" />
              </button>
            </div>

            <form onSubmit={createCommunity} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Community Name
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={80}
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Example: Coding Club"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Description
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe your community..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3"
                >
                  {categories.filter((item) => item !== "All").map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-3 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={form.isPrivate}
                  onChange={(e) =>
                    setForm({ ...form, isPrivate: e.target.checked })
                  }
                />
                Make this community private
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting && <LoaderCircle size={17} className="animate-spin" />}
                Create Community
              </button>
            </form>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <LoaderCircle className="animate-spin text-indigo-600" size={35} />
          </div>
        ) : communities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <UsersRound className="mx-auto mb-4 text-slate-400" size={42} />
            <h3 className="text-lg font-semibold text-slate-800">
              No communities found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try another search or create a new community
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {communities.map((community) => {
              const Icon = categoryIcons[community.category] || Layers;
              const isMember = Boolean(community.isMember);

              const manageMember = async (community, member, action) => {
    const memberId = member._id || member;

    try {
      setError("");

      await api.patch(
        `/communities/${community._id}/members/${memberId}`,
        { action }
      );

      await loadCommunities();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to manage community member"
      );
    }
  };
  return (
                <article
                  key={community._id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-5 flex items-start justify-between">
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                      <Icon size={25} />
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                      {community.category}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    {community.name}
                  </h2>

                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                    {community.description}
                  </p>

                  <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                    <Users size={17} />
                    {community.members?.length || 0} members
                  </div>

                  <button
                    onClick={() => updateMembership(community)}
                    disabled={community.isCreator}
                    className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {community.isCreator ? "Community Creator" : isMember ? "Leave Community" : "Join Community"}
                  </button>

                  {community.isAdmin && (
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <h3 className="mb-3 text-sm font-semibold text-slate-800">
                        Manage Members ({community.members?.length || 0})
                      </h3>

                      <div className="space-y-3">
                        {community.members?.map((member) => {
                          const memberId = member._id || member;
                          const isCreator = String(memberId) === String(community.createdBy?._id || community.createdBy);
                          const isAdmin = community.admins?.some(
                            (admin) => String(admin._id || admin) === String(memberId)
                          );

                          return (
                            <div key={memberId} className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-medium text-slate-800">
                                  {member.name || "Community member"}
                                  {isCreator ? " (Creator)" : isAdmin ? " (Admin)" : ""}
                                </p>
                                {member.department && (
                                  <p className="text-xs text-slate-500">
                                    {member.department}
                                  </p>
                                )}
                              </div>

                              {!isCreator && (
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => manageMember(
                                      community,
                                      member,
                                      isAdmin ? "demote" : "promote"
                                    )}
                                    className="rounded-lg border border-indigo-200 px-2 py-1 text-xs font-medium text-indigo-700"
                                  >
                                    {isAdmin ? "Remove admin" : "Make admin"}
                                  </button>

                                  <button
                                    onClick={() => {
                                      if (window.confirm("Remove this member from the community?")) {
                                        manageMember(community, member, "remove");
                                      }
                                    }}
                                    className="rounded-lg border border-red-200 px-2 py-1 text-xs font-medium text-red-700"
                                  >
                                    Remove
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default Communities;
