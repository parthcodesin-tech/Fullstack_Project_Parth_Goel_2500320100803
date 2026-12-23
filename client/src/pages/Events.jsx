import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  MapPin,
  Clock3,
  Users,
  Search,
  Plus,
  X,
  ArrowLeft,
  LoaderCircle
} from "lucide-react";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const categories = [
  "All",
  "Technology",
  "Cultural",
  "Sports",
  "Workshop",
  "Academic",
  "Other"
];

const initialForm = {
  title: "",
  description: "",
  category: "Technology",
  date: "",
  time: "",
  location: "",
  capacity: 50
};

const Events = () => {
  const { user } = useAuth();

  const [events, setEvents] = useState([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const isAdmin = user?.role === "admin";

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const params = { status: "upcoming", limit: 50 };
      if (category !== "All") params.category = category;
      if (search.trim()) params.search = search.trim();

      const response = await api.get("/events", { params });
      setEvents(response.data.events || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [category, search]);

  const updateForm = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleCreateEvent = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await api.post("/events", {
        ...form,
        capacity: Number(form.capacity)
      });

      setForm(initialForm);
      setShowForm(false);
      setMessage("Event created successfully");
      await loadEvents();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create event. Please check the details and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRegistration = async (eventId, isRegistered) => {
    try {
      setActionId(eventId);
      setError("");
      setMessage("");

      if (isRegistered) {
        await api.delete(`/events/${eventId}/register`);
        setMessage("Your registration has been cancelled");
      } else {
        await api.post(`/events/${eventId}/register`);
        setMessage("You are successfully registered");
      }

      await loadEvents();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update registration");
    } finally {
      setActionId("");
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft size={16} /> Back to dashboard
            </Link>
            <h1 className="text-3xl font-bold text-slate-900">Campus Events</h1>
            <p className="mt-2 text-slate-500">
              Discover events and activities happening on campus
            </p>
          </div>

          {isAdmin && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              {showForm ? "Close form" : "Create event"}
            </button>
          )}
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {message}
          </div>
        )}

        {showForm && isAdmin && (
          <form
            onSubmit={handleCreateEvent}
            className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="mb-5 text-xl font-bold text-slate-900">
              Create a campus event
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <input
                name="title"
                value={form.title}
                onChange={updateForm}
                placeholder="Event title"
                minLength="3"
                maxLength="100"
                required
                className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
              />

              <select
                name="category"
                value={form.category}
                onChange={updateForm}
                className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
              >
                {categories.slice(1).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>

              <input
                name="date"
                type="date"
                value={form.date}
                onChange={updateForm}
                min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                required
                className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
              />

              <input
                name="time"
                type="text"
                value={form.time}
                onChange={updateForm}
                placeholder="Time e.g. 10:00 AM"
                required
                className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
              />

              <input
                name="location"
                value={form.location}
                onChange={updateForm}
                placeholder="Event location"
                required
                className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
              />

              <input
                name="capacity"
                type="number"
                min="1"
                max="100000"
                value={form.capacity}
                onChange={updateForm}
                placeholder="Maximum participants"
                required
                className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500"
              />

              <textarea
                name="description"
                value={form.description}
                onChange={updateForm}
                placeholder="Describe the event"
                rows="4"
                maxLength="2000"
                required
                className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 md:col-span-2"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <LoaderCircle size={17} className="animate-spin" />}
              {saving ? "Creating..." : "Publish event"}
            </button>
          </form>
        )}

        <div className="mb-6 flex flex-col gap-4 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search events or locations..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-indigo-500"
          >
            {categories.map((item) => (
              <option key={item} value={item}>{item} events</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <LoaderCircle className="animate-spin text-indigo-600" size={34} />
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <CalendarDays className="mx-auto mb-4 text-slate-400" size={42} />
            <h3 className="text-lg font-semibold text-slate-800">No events found</h3>
            <p className="mt-2 text-sm text-slate-500">
              Try another search or check back for upcoming events
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {events.map((item) => {
              const registered = item.registrations?.some(
                (id) => String(id?._id || id) === String(user?._id)
              );
              const attendeeCount = item.registrations?.length || 0;
              const isFull = attendeeCount >= item.capacity;

              return (
                <article
                  key={item._id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {item.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {attendeeCount}/{item.capacity} registered
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>

                  <div className="mt-5 space-y-3 text-sm text-slate-600">
                    <div className="flex items-center gap-3">
                      <CalendarDays size={17} className="text-indigo-500" />
                      {formatDate(item.date)}
                    </div>
                    <div className="flex items-center gap-3">
                      <Clock3 size={17} className="text-indigo-500" />
                      {item.time}
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin size={17} className="text-indigo-500" />
                      {item.location}
                    </div>
                    <div className="flex items-center gap-3">
                      <Users size={17} className="text-indigo-500" />
                      {Math.max(0, item.capacity - attendeeCount)} seats remaining
                    </div>
                  </div>

                  <div className="mt-auto pt-6">
                    <button
                      onClick={() => handleRegistration(item._id, registered)}
                      disabled={actionId === item._id || (!registered && isFull)}
                      className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        registered
                          ? "border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      {actionId === item._id
                        ? "Please wait..."
                        : registered
                          ? "Cancel registration"
                          : isFull
                            ? "Event full"
                            : "Register now"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Events;

