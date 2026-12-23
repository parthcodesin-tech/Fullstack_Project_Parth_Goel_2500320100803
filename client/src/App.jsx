
import { useState } from "react";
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
  ChevronRight
} from "lucide-react";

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
    title: "Campus Coding Challenge",
    category: "COMPETITION",
    date: "28 DEC",
    time: "02:00 PM",
    location: "Computer Science Block",
    color: "bg-blue-100 text-blue-700"
  },
  {
    title: "Winter Cultural Evening",
    category: "CULTURAL",
    date: "30 DEC",
    time: "05:00 PM",
    location: "Open Air Theatre",
    color: "bg-amber-100 text-amber-700"
  }
];

const activities = [
  {
    name: "Computer Science Community",
    action: "shared a new discussion",
    time: "15 minutes ago",
    initials: "CS",
    color: "bg-violet-100 text-violet-700"
  },
  {
    name: "Placement Cell",
    action: "posted a placement announcement",
    time: "1 hour ago",
    initials: "PC",
    color: "bg-blue-100 text-blue-700"
  },
  {
    name: "Cultural Society",
    action: "announced an upcoming event",
    time: "3 hours ago",
    initials: "CS",
    color: "bg-amber-100 text-amber-700"
  }
];

const navigation = [
  { label: "Dashboard", icon: Home },
  { label: "Events", icon: CalendarDays },
  { label: "Communities", icon: Users },
  { label: "Messages", icon: MessageSquare },
  { label: "Notifications", icon: Bell }
];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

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
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <nav className="space-y-1">
            {navigation.map(({ label, icon: Icon }) => (
              <button
                key={label}
                onClick={() => {
                  setActivePage(label);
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
                {label === "Notifications" && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-rose-500" />
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
              PG
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Parth Goel</p>
              <p className="text-xs text-slate-400">Student Account</p>
            </div>
          </div>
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
              onClick={() => setActivePage("Notifications")}
              className="relative rounded-xl border border-slate-200 p-2.5 hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500" />
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
              PG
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
                Welcome back, Parth!
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 md:text-base">
                Stay connected with your campus, discover upcoming events,
                collaborate with communities and never miss an opportunity.
              </p>
              <button
                onClick={() => setActivePage("Events")}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
              >
                Explore campus events <ArrowUpRight size={17} />
              </button>
            </div>
            <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full border-[45px] border-white/10" />
            <div className="pointer-events-none absolute -bottom-36 right-40 h-72 w-72 rounded-full border-[35px] border-white/10" />
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Upcoming Events", value: "08", icon: CalendarDays, color: "bg-blue-50 text-blue-600" },
              { label: "Communities Joined", value: "06", icon: Users, color: "bg-violet-50 text-violet-600" },
              { label: "Unread Messages", value: "12", icon: MessageSquare, color: "bg-emerald-50 text-emerald-600" },
              { label: "Notifications", value: "04", icon: Bell, color: "bg-amber-50 text-amber-600" }
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                    <Icon size={21} />
                  </div>
                  <ArrowUpRight size={17} className="text-slate-300" />
                </div>
                <p className="mt-5 text-2xl font-bold">{value}</p>
                <p className="mt-1 text-sm text-slate-500">{label}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Upcoming Events</h3>
                  <p className="mt-1 text-sm text-slate-400">What's happening around campus</p>
                </div>
                <button
                  onClick={() => setActivePage("Events")}
                  className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  View all <ChevronRight size={16} />
                </button>
              </div>

              <div className="space-y-4">
                {events.map((event) => (
                  <article key={event.title} className="flex gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-indigo-200 hover:bg-slate-50">
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                      <span className="text-xs font-bold">{event.date.split(" ")[0]}</span>
                      <span className="text-xs font-semibold">{event.date.split(" ")[1]}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className={`rounded-md px-2 py-1 text-[10px] font-bold tracking-wide ${event.color}`}>
                        {event.category}
                      </span>
                      <h4 className="mt-2 font-semibold">{event.title}</h4>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><Clock3 size={13} />{event.time}</span>
                        <span className="flex items-center gap-1"><MapPin size={13} />{event.location}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => setActivePage("Events")}
                      aria-label={`View ${event.title}`}
                      className="self-center rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      <ArrowUpRight size={18} />
                    </button>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Campus Activity</h3>
                  <p className="mt-1 text-sm text-slate-400">Latest community updates</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Live feed
                </span>
              </div>

              <div className="space-y-6">
                {activities.map((activity, index) => (
                  <div key={`${activity.name}-${index}`} className="flex gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${activity.color}`}>
                      {activity.initials}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{activity.name}</p>
                      <p className="mt-1 text-sm text-slate-500">{activity.action}</p>
                      <p className="mt-2 text-xs text-slate-400">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setActivePage("Communities")}
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              >
                Explore communities <ArrowUpRight size={16} />
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <BookOpen size={23} />
                </div>
                <div>
                  <h3 className="font-bold">Make the most of your campus</h3>
                  <p className="mt-1 text-sm text-slate-500">Join a community or discover your next campus event.</p>
                </div>
              </div>
              <button
                onClick={() => setActivePage("Communities")}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Plus size={17} /> Get involved
              </button>
            </div>
          </section>

          <footer className="pb-4 text-center text-xs text-slate-400">
            © 2026 CampusConnect · Smart Campus Management and Student Collaboration Platform
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;