import { useState } from "react";

// Placeholder study spaces until the backend spaces endpoint is wired up in Week 5.
const SPACES = [
  { id: "1", name: "Room A (4 seats)" },
  { id: "2", name: "Room B (6 seats)" },
  { id: "3", name: "Quiet Study Pod (1 seat)" },
];

// Local date as YYYY-MM-DD (toISOString would give the UTC date, which can be off by a day).
function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function SpaceBookingPage() {
  const [form, setForm] = useState({
    spaceId: "",
    date: "",
    startTime: "",
    endTime: "",
  });
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(null);

  const todayString = getTodayString();

  function handleChange(e) {
    setError(null);
    setSubmitted(null);
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!form.spaceId || !form.date || !form.startTime || !form.endTime) {
      setSubmitted(null);
      setError("Please fill in all fields before requesting a booking.");
      return;
    }

    if (form.endTime <= form.startTime) {
      setSubmitted(null);
      setError("End time must be later than start time.");
      return;
    }

    if (form.date < todayString) {
      setSubmitted(null);
      setError("Booking date cannot be in the past.");
      return;
    }

    // Week 5: POST the form to the bookings endpoint here, with the JWT in the
    // Authorization header. For now we only show what would be sent.
    const selectedSpace = SPACES.find((s) => s.id === form.spaceId);
    setError(null);
    setSubmitted({
      spaceName: selectedSpace ? selectedSpace.name : form.spaceId,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
    });
  }

  return (
    <div className="mx-auto max-w-md p-4">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">
        Book a Study Space
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="spaceId"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Study Space
          </label>
          <select
            id="spaceId"
            name="spaceId"
            value={form.spaceId}
            onChange={handleChange}
            className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
          >
            <option value="">Select a study space</option>
            {SPACES.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="date"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Date
          </label>
          <input
            id="date"
            name="date"
            type="date"
            min={todayString}
            value={form.date}
            onChange={handleChange}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="startTime"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Start Time
          </label>
          <input
            id="startTime"
            name="startTime"
            type="time"
            value={form.startTime}
            onChange={handleChange}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="endTime"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            End Time
          </label>
          <input
            id="endTime"
            name="endTime"
            type="time"
            value={form.endTime}
            onChange={handleChange}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        {submitted && (
          <p role="status" className="text-sm text-green-700">
            Booking request for {submitted.spaceName} on {submitted.date} from{" "}
            {submitted.startTime} to {submitted.endTime}. Nothing has been saved
            yet: booking will be connected next week.
          </p>
        )}

        <button
          type="submit"
          className="w-full rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Request Booking
        </button>
      </form>
    </div>
  );
}