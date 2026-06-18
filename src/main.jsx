import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  ClipboardList,
  Flame,
  Menu,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
} from "lucide-react";
import "./styles.css";

const STORAGE_KEY = "adt_tasks_v1_react";
const quotes = [
  "Small steps every day beat one big leap once a year.",
  "Discipline is choosing between what you want now and what you want most.",
  "You do not have to be great to start, but you have to start to be great.",
  "Success is the sum of small efforts repeated day in and day out.",
  "The future depends on what you do today.",
];
const subjects = [
  "Data Structures",
  "Physics",
  "Web Design",
  "Mathematics",
  "Chemistry",
  "English Literature",
  "History",
  "Operating Systems",
  "Algorithms",
  "Statistics",
];
const baseSchedule = [
  { time: "9:00 AM", subject: "Data Structures", done: false },
  { time: "11:00 AM", subject: "Physics", done: false },
  { time: "2:00 PM", subject: "Web Design", done: false },
  { time: "5:00 PM", subject: "Mathematics", done: false },
];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function seedTasks() {
  return [
    {
      id: uid(),
      title: "Research Paper on AI Ethics",
      subject: "Computer Science",
      dueDate: dateOffset(2),
      priority: "high",
      description: "10-page paper with citations.",
      status: "todo",
    },
    {
      id: uid(),
      title: "Calculus Problem Set 6",
      subject: "Mathematics",
      dueDate: dateOffset(5),
      priority: "medium",
      description: "Chapters 9-10 problems.",
      status: "progress",
    },
    {
      id: uid(),
      title: "Lab Report: Pendulum",
      subject: "Physics",
      dueDate: dateOffset(-1),
      priority: "low",
      description: "Submitted online.",
      status: "done",
    },
    {
      id: uid(),
      title: "Web Design Mockup",
      subject: "Web Design",
      dueDate: dateOffset(8),
      priority: "medium",
      description: "Figma prototype for portfolio.",
      status: "todo",
    },
  ];
}

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || seedTasks();
  } catch {
    return seedTasks();
  }
}

function daysUntil(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dateString);
  due.setHours(0, 0, 0, 0);
  return Math.round((due - today) / 86400000);
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tasks, setTasksState] = useState(loadTasks);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [schedule, setSchedule] = useState(baseSchedule);
  const [quote, setQuote] = useState(quotes[0]);
  const [dragId, setDragId] = useState(null);
  const [form, setForm] = useState({
    title: "",
    subject: "",
    dueDate: "",
    priority: "medium",
    description: "",
  });

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.status === "done").length;
    const pending = total - completed;
    const upcoming = tasks.filter((task) => {
      const days = daysUntil(task.dueDate);
      return task.status !== "done" && days >= 0 && days <= 7;
    }).length;
    const rate = total ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, upcoming, rate };
  }, [tasks]);

  const plannerPct = Math.round(
    (schedule.filter((item) => item.done).length / schedule.length) * 100,
  );

  function setTasks(next) {
    setTasksState(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function notify(type, title, body) {
    setNotifications((items) => [
      { id: uid(), type, title, body, time: new Date() },
      ...items.slice(0, 7),
    ]);
  }

  function toast(message, type = "success") {
    const id = uid();
    setToasts((items) => [...items, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((items) => items.filter((item) => item.id !== id));
    }, 2800);
  }

  function addTask(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.subject.trim() || !form.dueDate) {
      toast("Please fill all required fields", "error");
      return;
    }
    const task = { id: uid(), ...form, status: "todo" };
    setTasks([task, ...tasks]);
    setForm({
      title: "",
      subject: "",
      dueDate: "",
      priority: "medium",
      description: "",
    });
    toast("Assignment added");
    notify("add", "Assignment Added", `"${task.title}" was added to To Do.`);
    document.getElementById("kanban")?.scrollIntoView({ behavior: "smooth" });
  }

  function deleteTask(id) {
    const task = tasks.find((item) => item.id === id);
    setTasks(tasks.filter((item) => item.id !== id));
    toast("Task deleted", "warn");
    if (task) notify("done", "Task Removed", `"${task.title}" was removed.`);
  }

  function editTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    const title = window.prompt("Edit title:", task.title);
    if (title === null) return;
    const dueDate = window.prompt("Edit due date (YYYY-MM-DD):", task.dueDate);
    if (dueDate === null) return;
    setTasks(
      tasks.map((item) =>
        item.id === id
          ? { ...item, title: title.trim() || item.title, dueDate: dueDate || item.dueDate }
          : item,
      ),
    );
    toast("Task updated");
  }

  function moveTask(id, status) {
    const task = tasks.find((item) => item.id === id);
    setTasks(tasks.map((item) => (item.id === id ? { ...item, status } : item)));
    toast(`Moved to ${status.toUpperCase()}`);
    if (task && status === "done") {
      notify("done", "Task Completed", `"${task.title}" is complete.`);
    }
  }

  function cycleTask(id) {
    const order = ["todo", "progress", "done"];
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    moveTask(id, order[(order.indexOf(task.status) + 1) % order.length]);
  }

  function regenerateSchedule() {
    const times = ["8:00 AM", "10:00 AM", "1:00 PM", "3:30 PM", "6:00 PM"];
    const shuffled = [...subjects].sort(() => Math.random() - 0.5).slice(0, 4);
    setSchedule(shuffled.map((subject, index) => ({ time: times[index], subject, done: false })));
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);
    toast("Fresh schedule generated");
  }

  function markNextSession() {
    const nextIndex = schedule.findIndex((item) => !item.done);
    if (nextIndex === -1) {
      toast("All sessions done for today");
      return;
    }
    setSchedule(
      schedule.map((item, index) => (index === nextIndex ? { ...item, done: true } : item)),
    );
    toast(`Marked ${schedule[nextIndex].subject} as done`);
  }

  const deadlines = [...tasks]
    .filter((task) => task.status !== "done")
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  return (
    <>
      <header className="navbar">
        <div className="nav-inner">
          <a href="#hero" className="logo">
            <span className="logo-mark">
              <BookOpen size={18} />
            </span>
            <span>DeadlineTracker</span>
          </a>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
            <Menu />
          </button>
          <nav className={`nav-links ${menuOpen ? "open" : ""}`}>
            {["dashboard", "kanban", "add", "deadlines", "planner", "analytics"].map((id) => (
              <a href={`#${id}`} key={id} onClick={() => setMenuOpen(false)}>
                {id === "kanban" ? "Board" : id[0].toUpperCase() + id.slice(1)}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <section className="hero" id="hero">
        <div className="hero-bg" />
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">For students who refuse to miss deadlines</span>
            <h1>
              Assignment <span className="accent">Deadline</span> Tracker
            </h1>
            <p className="subtitle">
              Never miss a submission. Your personal academic productivity assistant.
            </p>
            <div className="hero-cta">
              <a href="#add" className="btn btn-primary">
                Get Started
              </a>
              <a href="#dashboard" className="btn btn-ghost">
                View Dashboard
              </a>
            </div>
            <div className="hero-stats">
              <Stat value={stats.total} label="Tasks Tracked" />
              <Stat value={stats.completed} label="Completed" />
              <Stat value={`${stats.rate}%`} label="Productivity" />
            </div>
          </div>
          <div className="hero-art">
            <img src="/images/hero.jpg" alt="Student productivity workspace" />
          </div>
        </div>
      </section>

      <section className="section" id="dashboard">
        <SectionHead
          title="Dashboard Overview"
          text="A quick glance at where your academic life stands today."
        />
        <div className="cards-grid">
          <DashboardCard icon={<ClipboardList />} count={stats.total} label="Total Assignments" text="Everything on your plate" />
          <DashboardCard icon={<Calendar />} count={stats.pending} label="Pending Tasks" text="Waiting for action" variant="orange" />
          <DashboardCard icon={<Check />} count={stats.completed} label="Completed Tasks" text="Great work, keep going" />
          <DashboardCard icon={<Flame />} count={stats.upcoming} label="Upcoming Deadlines" text="Due in the next 7 days" variant="red" />
        </div>
      </section>

      <section className="section" id="kanban">
        <SectionHead title="Kanban Board" text="Drag and drop tasks between columns to track progress." />
        <div className="kanban">
          {[
            ["todo", "To Do"],
            ["progress", "In Progress"],
            ["done", "Completed"],
          ].map(([status, title]) => (
            <div className="column" key={status}>
              <div className="column-head">
                <h3>{title}</h3>
                <span className="counter">{tasks.filter((task) => task.status === status).length}</span>
              </div>
              <div
                className="column-body"
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => dragId && moveTask(dragId, status)}
              >
                {tasks.filter((task) => task.status === status).length ? (
                  tasks
                    .filter((task) => task.status === status)
                    .map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onDrag={() => setDragId(task.id)}
                        onEdit={() => editTask(task.id)}
                        onMove={() => cycleTask(task.id)}
                        onDelete={() => deleteTask(task.id)}
                      />
                    ))
                ) : (
                  <div className="empty">Drop tasks here</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="add">
        <div className="form-wrap">
          <div className="form-copy">
            <h2>Add a New Assignment</h2>
            <p>
              Capture every project the moment it lands. We keep the count, countdown,
              and chaos under control.
            </p>
            <ul className="bullets">
              <li>Auto-saved to your device</li>
              <li>Smart deadline tracking</li>
              <li>Priority-based sorting</li>
            </ul>
          </div>
          <form className="form glass" onSubmit={addTask}>
            <Field label="Assignment Title">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Research Paper on AI" />
            </Field>
            <div className="row">
              <Field label="Subject">
                <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Computer Science" />
              </Field>
              <Field label="Due Date">
                <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </Field>
            </div>
            <Field label="Priority">
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Field>
            <Field label="Description">
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="3" placeholder="Brief notes about the task" />
            </Field>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit">
                <Plus size={18} /> Add Assignment
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => setForm({ title: "", subject: "", dueDate: "", priority: "medium", description: "" })}>
                Reset
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="section" id="deadlines">
        <SectionHead title="Upcoming Deadlines" text="Color-coded by urgency. Green is safe, orange is close, red is now." />
        <div className="deadline-list">
          {deadlines.length ? deadlines.map((task) => <Deadline key={task.id} task={task} />) : <div className="empty white">No upcoming deadlines. You are all caught up.</div>}
        </div>
      </section>

      <section className="section" id="planner">
        <div className="planner-grid">
          <div className="planner-card glass">
            <h2>Daily Study Planner</h2>
            <p className="muted">Your auto-generated schedule for today.</p>
            <ul className="schedule">
              {schedule.map((item, index) => (
                <li
                  key={`${item.time}-${item.subject}`}
                  className={item.done ? "done" : ""}
                  onClick={() =>
                    setSchedule(schedule.map((entry, i) => (i === index ? { ...entry, done: !entry.done } : entry)))
                  }
                >
                  <span className="time">{item.time}</span>
                  <span className="subj">{item.subject}</span>
                  <span className="chk">{item.done ? <Check size={14} /> : null}</span>
                </li>
              ))}
            </ul>
            <Progress label="Daily Study Target" value={plannerPct} />
            <blockquote className="quote">"{quote}"</blockquote>
          </div>
          <div className="planner-side glass">
            <h3>Today's Focus</h3>
            <Focus label="Sessions planned" value={schedule.length} />
            <Focus label="Total time" value="5h 30m" />
            <Focus label="Streak" value="1 day" />
            <button className="btn btn-primary full" onClick={markNextSession}>Mark Session Done</button>
            <button className="btn btn-ghost full" onClick={regenerateSchedule}>Regenerate Schedule</button>
          </div>
        </div>
      </section>

      <section className="section" id="analytics">
        <SectionHead title="Productivity Analytics" text="How are you actually doing? The numbers tell the story." />
        <div className="analytics-grid">
          <AnalyticsCard title="Completion Rate" value={`${stats.rate}%`} progress={stats.rate} />
          <AnalyticsCard title="Pending Tasks" value={stats.pending} progress={stats.total ? (stats.pending / stats.total) * 100 : 0} orange />
          <div className="analytics-card glass">
            <h4>Weekly Progress</h4>
            <div className="weekly">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, index) => (
                <div className="bar" style={{ height: `${[40, 65, 30, 80, 55, 90, stats.completed ? Math.min(100, stats.completed * 15 + 40) : 20][index]}%` }} key={day}>
                  <span>{day}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="notifications">
        <SectionHead title="Notifications" text="Stay in the loop on every move you make." />
        <div className="notif-list">
          {notifications.length ? notifications.map((item) => <Notification key={item.id} item={item} />) : <div className="empty white">No notifications yet.</div>}
        </div>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <div>
            <div className="logo">
              <span className="logo-mark"><BookOpen size={18} /></span> DeadlineTracker
            </div>
            <p className="muted small">Built for students who care about getting it done on time.</p>
          </div>
          <div className="footer-cols">
            <a href="#hero">About</a>
            <a href="#add">Contact</a>
            <a href="#hero">Privacy Policy</a>
            <a href="https://github.com" target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
        <div className="footer-bottom">Copyright {new Date().getFullYear()} Assignment Deadline Tracker. All rights reserved.</div>
      </footer>

      <div className="toast-container">
        {toasts.map((item) => (
          <div className={`toast ${item.type}`} key={item.id}>{item.message}</div>
        ))}
      </div>
    </>
  );
}

function SectionHead({ title, text }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function DashboardCard({ icon, count, label, text, variant = "green" }) {
  return (
    <div className="stat-card glass">
      <div className={`stat-icon ${variant}`}>{icon}</div>
      <div className="stat-count">{count}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-desc">{text}</div>
    </div>
  );
}

function TaskCard({ task, onDrag, onEdit, onMove, onDelete }) {
  const days = daysUntil(task.dueDate);
  const dueLabel = days < 0 ? `Overdue ${Math.abs(days)}d` : days === 0 ? "Due today" : `${days}d left`;
  return (
    <article className="task" draggable onDragStart={onDrag} data-priority={task.priority}>
      <div className="task-top">
        <div className="task-title">{task.title}</div>
        <span className={`tag ${task.priority}`}>{task.priority}</span>
      </div>
      <div className="task-meta">
        <span>{task.subject}</span>
        <span>{formatDate(task.dueDate)}</span>
        <span>{dueLabel}</span>
      </div>
      {task.description ? <div className="task-meta"><span>{task.description}</span></div> : null}
      <div className="task-actions">
        <button className="icon-btn" onClick={onEdit}><Pencil size={14} /> Edit</button>
        <button className="icon-btn" onClick={onMove}><TrendingUp size={14} /> Move</button>
        <button className="icon-btn danger" onClick={onDelete}><Trash2 size={14} /> Delete</button>
      </div>
    </article>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Deadline({ task }) {
  const days = daysUntil(task.dueDate);
  const cls = days <= 2 ? "urgent" : days <= 5 ? "warn" : "safe";
  const label = days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? "Today" : `${days} days`;
  return (
    <div className={`deadline ${cls}`}>
      <span className="dot" />
      <div>
        <div className="deadline-name">{task.title}</div>
        <div className="deadline-sub">{task.subject}</div>
      </div>
      <div className="deadline-date">{formatDate(task.dueDate)}</div>
      <div className="deadline-days">{label}</div>
    </div>
  );
}

function Progress({ label, value }) {
  return (
    <div className="progress-wrap">
      <div className="progress-head">
        <span>{label}</span>
        <span>{Math.round(value)}%</span>
      </div>
      <div className="progress">
        <div className="progress-bar" style={{ width: `${Math.round(value)}%` }} />
      </div>
    </div>
  );
}

function Focus({ label, value }) {
  return (
    <div className="focus-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function AnalyticsCard({ title, value, progress, orange }) {
  return (
    <div className="analytics-card glass">
      <h4>{title}</h4>
      <div className="big-num">{value}</div>
      <div className="progress">
        <div className={`progress-bar ${orange ? "orange" : ""}`} style={{ width: `${Math.round(progress)}%` }} />
      </div>
    </div>
  );
}

function Notification({ item }) {
  return (
    <div className={`notif ${item.type}`}>
      <div className="ni">{item.type === "add" ? <Plus /> : item.type === "warn" ? <Flame /> : <Check />}</div>
      <div>
        <strong>{item.title}</strong>
        <p>{item.body}</p>
        <time>{item.time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
