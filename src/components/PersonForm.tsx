import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, KeyRound, RefreshCw } from "lucide-react";
import type { Department, NewPerson, Role } from "../types";
import { DEPARTMENTS } from "../data/mockData";
import { todayISO } from "../lib/leave";

type Errors = Partial<Record<string, string>>;

function genPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(
    { length: 10 },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join("");
}

const emptyForm = (role: Role): NewPerson => ({
  role,
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  department: "Engineering",
  position: "",
  location: "",
  status: "onboarding",
  startDate: todayISO(),
  username: "",
  password: "",
  employmentType: role === "employee" ? "full_time" : undefined,
  salary: undefined,
  manager: "",
  mentor: role === "intern" ? "" : undefined,
  durationMonths: role === "intern" ? 6 : undefined,
  stipend: undefined,
  university: role === "intern" ? "" : undefined,
});

export default function PersonForm({
  role,
  onSubmit,
  onCancel,
}: {
  role: Role;
  onSubmit: (data: NewPerson) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<NewPerson>(() => emptyForm(role));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  function set<K extends keyof NewPerson>(key: K, value: NewPerson[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate(): boolean {
    const e: Errors = {};
    if (!form.firstName.trim()) e.firstName = "Required";
    if (!form.lastName.trim()) e.lastName = "Required";
    if (!form.email.trim()) e.email = "Required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = "Enter a valid email";
    if (!form.phone.trim()) e.phone = "Required";
    if (!form.position.trim()) e.position = "Required";
    if (!form.location.trim()) e.location = "Required";
    if (!form.startDate) e.startDate = "Required";
    if (role === "intern") {
      if (!form.mentor?.trim()) e.mentor = "Required";
      if (!form.university?.trim()) e.university = "Required";
    }
    if (!form.password || form.password.length < 6)
      e.password = "Min 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    // simulate async save for nice UX; swap for API call later
    await new Promise((r) => setTimeout(r, 650));
    // default the username to the work email when left blank
    onSubmit({
      ...form,
      username: (form.username || "").trim() || form.email.trim(),
    });
  }

  const field = (name: string) =>
    `input ${errors[name] ? "border-rose-400 ring-4 ring-rose-500/10" : ""}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label">First name</label>
          <input
            className={field("firstName")}
            value={form.firstName}
            onChange={(e) => set("firstName", e.target.value)}
            placeholder="Aarav"
          />
          {errors.firstName && <Err msg={errors.firstName} />}
        </div>
        <div>
          <label className="label">Last name</label>
          <input
            className={field("lastName")}
            value={form.lastName}
            onChange={(e) => set("lastName", e.target.value)}
            placeholder="Sharma"
          />
          {errors.lastName && <Err msg={errors.lastName} />}
        </div>
        <div>
          <label className="label">Work email</label>
          <input
            className={field("email")}
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="name@codeorigin.ai"
          />
          {errors.email && <Err msg={errors.email} />}
        </div>
        <div>
          <label className="label">Phone</label>
          <input
            className={field("phone")}
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
            placeholder="+91 ....."
          />
          {errors.phone && <Err msg={errors.phone} />}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Department</label>
          <select
            className="input"
            value={form.department}
            onChange={(e) => set("department", e.target.value as Department)}
          >
            {DEPARTMENTS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">
            {role === "employee" ? "Position" : "Role / Position"}
          </label>
          <input
            className={field("position")}
            value={form.position}
            onChange={(e) => set("position", e.target.value)}
            placeholder={
              role === "employee" ? "Backend Engineer" : "Frontend Intern"
            }
          />
          {errors.position && <Err msg={errors.position} />}
        </div>
        <div>
          <label className="label">Location</label>
          <input
            className={field("location")}
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="Bengaluru, IN"
          />
          {errors.location && <Err msg={errors.location} />}
        </div>
        <div>
          <label className="label">Start date</label>
          <input
            type="date"
            className={field("startDate")}
            value={form.startDate}
            onChange={(e) => set("startDate", e.target.value)}
          />
          {errors.startDate && <Err msg={errors.startDate} />}
        </div>
      </section>

      {role === "employee" ? (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Employment type</label>
            <select
              className="input"
              value={form.employmentType}
              onChange={(e) =>
                set(
                  "employmentType",
                  e.target.value as NewPerson["employmentType"],
                )
              }
            >
              <option value="full_time">Full-time</option>
              <option value="part_time">Part-time</option>
              <option value="contract">Contract</option>
            </select>
          </div>
          <div>
            <label className="label">Annual CTC (₹)</label>
            <input
              type="number"
              className="input"
              value={form.salary ?? ""}
              onChange={(e) =>
                set(
                  "salary",
                  e.target.value ? Number(e.target.value) : undefined,
                )
              }
              placeholder="2400000"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Reporting manager</label>
            <input
              className="input"
              value={form.manager ?? ""}
              onChange={(e) => set("manager", e.target.value)}
              placeholder="Nikhil Rao"
            />
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Mentor</label>
            <input
              className={field("mentor")}
              value={form.mentor ?? ""}
              onChange={(e) => set("mentor", e.target.value)}
              placeholder="Assigned mentor"
            />
            {errors.mentor && <Err msg={errors.mentor} />}
          </div>
          <div>
            <label className="label">University / College</label>
            <input
              className={field("university")}
              value={form.university ?? ""}
              onChange={(e) => set("university", e.target.value)}
              placeholder="IIT Bombay"
            />
            {errors.university && <Err msg={errors.university} />}
          </div>
          <div>
            <label className="label">Duration (months)</label>
            <input
              type="number"
              className="input"
              value={form.durationMonths ?? ""}
              onChange={(e) =>
                set(
                  "durationMonths",
                  e.target.value ? Number(e.target.value) : undefined,
                )
              }
              placeholder="6"
            />
          </div>
          <div>
            <label className="label">Monthly stipend (₹)</label>
            <input
              type="number"
              className="input"
              value={form.stipend ?? ""}
              onChange={(e) =>
                set(
                  "stipend",
                  e.target.value ? Number(e.target.value) : undefined,
                )
              }
              placeholder="35000"
            />
          </div>
        </section>
      )}

      {/* HR-managed login access */}
      <section className="rounded-2xl border border-brand-200/70 bg-brand-50/50 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-700">
          <KeyRound size={16} /> Login access
          <span className="font-normal text-slate-500">
            — share these with the {role}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Username</label>
            <input
              className="input"
              value={form.username || ""}
              onChange={(e) => set("username", e.target.value)}
              placeholder="defaults to work email"
            />
          </div>
          <div>
            <label className="label">Temporary password</label>
            <div className="flex gap-2">
              <input
                className={field("password")}
                value={form.password || ""}
                onChange={(e) => set("password", e.target.value)}
                placeholder="min 6 characters"
              />
              <button
                type="button"
                onClick={() => set("password", genPassword())}
                className="btn-ghost shrink-0 px-3"
                title="Generate password"
              >
                <RefreshCw size={16} />
              </button>
            </div>
            {errors.password && <Err msg={errors.password} />}
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <motion.button
          type="submit"
          className="btn-primary min-w-[150px]"
          disabled={saving}
          whileTap={{ scale: 0.97 }}
        >
          {saving ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Saving…
            </>
          ) : (
            <>Register {role === "employee" ? "employee" : "intern"}</>
          )}
        </motion.button>
      </div>
    </form>
  );
}

function Err({ msg }: { msg: string }) {
  return (
    <motion.p
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-1 text-xs font-medium text-rose-500"
    >
      {msg}
    </motion.p>
  );
}
