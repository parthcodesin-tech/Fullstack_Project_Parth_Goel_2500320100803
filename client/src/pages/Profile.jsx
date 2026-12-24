import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, UserRound, Save, LoaderCircle } from "lucide-react";
import api from "../services/api.js";

const Profile = () => {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    department: "",
    year: "",
    bio: "",
    profileImage: "",
    role: "",
    createdAt: ""
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await api.get("/profile/me");
        const data = response.data.profile;

        setProfile({
          name: data.name || "",
          email: data.email || "",
          department: data.department || "",
          year: data.year || "",
          bio: data.bio || "",
          profileImage: data.profileImage || "",
          role: data.role || "student",
          createdAt: data.createdAt || ""
        });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load profile");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await api.put("/profile/me", {
        name: profile.name,
        department: profile.department,
        year: profile.year === "" ? undefined : Number(profile.year),
        bio: profile.bio,
        profileImage: profile.profileImage
      });

      const updated = response.data.profile;

      setProfile((previous) => ({
        ...previous,
        ...updated,
        year: updated.year || ""
      }));

      setMessage("Your profile has been updated successfully");
    } catch (err) {
      setError(
        err.response?.data?.errors?.join(", ") ||
        err.response?.data?.message ||
        "Unable to update profile"
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-600">
        <LoaderCircle className="mr-2 animate-spin" size={20} />
        Loading profile...
      </div>
    );
  }

  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-8 text-white sm:px-8">
            <div className="flex items-center gap-4">
              {profile.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={profile.name}
                  className="h-20 w-20 rounded-full border-4 border-white/30 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/30 bg-white/20 text-2xl font-bold">
                  {initials || <UserRound size={30} />}
                </div>
              )}

              <div>
                <h1 className="text-2xl font-bold">My Profile</h1>
                <p className="mt-1 text-sm text-indigo-100">
                  Manage your CampusConnect information
                </p>
                <span className="mt-2 inline-block rounded-full bg-white/20 px-3 py-1 text-xs capitalize">
                  {profile.role}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-8">
            {message && (
              <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                {message}
              </div>
            )}

            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Full Name
                </span>
                <input
                  name="name"
                  value={profile.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={50}
                  required
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </span>
                <input
                  value={profile.email}
                  disabled
                  className="w-full rounded-lg border border-slate-200 bg-slate-100 px-4 py-3 text-slate-500"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Department
                </span>
                <input
                  name="department"
                  value={profile.department}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="e.g. Computer Science"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Academic Year
                </span>
                <select
                  name="year"
                  value={profile.year}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="">Select year</option>
                  {[1, 2, 3, 4, 5].map((year) => (
                    <option key={year} value={year}>
                      Year {year}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Profile Image URL
              </span>
              <input
                name="profileImage"
                type="url"
                value={profile.profileImage}
                onChange={handleChange}
                placeholder="https://example.com/profile.jpg"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                About Me
              </span>
              <textarea
                name="bio"
                value={profile.bio}
                onChange={handleChange}
                maxLength={300}
                rows={4}
                placeholder="Tell the campus community a little about yourself..."
                className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <span className="mt-1 block text-right text-xs text-slate-400">
                {profile.bio.length}/300 characters
              </span>
            </label>

            {profile.createdAt && (
              <p className="text-xs text-slate-500">
                Member since{" "}
                {new Date(profile.createdAt).toLocaleDateString()}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {saving ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
};

export default Profile;
