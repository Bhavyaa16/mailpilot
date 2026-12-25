import { useEffect, useState } from "react";
import api from "../services/api";

const COLUMNS = [
    ["applied", "Applied", "border-t-blue-500"],
    ["test", "Test", "border-t-cyan-500"],
    ["interview", "Interview", "border-t-amber-500"],
    ["offer", "Offer", "border-t-emerald-500"],
    ["rejected", "Rejected", "border-t-rose-500"]
];
const EMPTY = { company: "", role: "", status: "applied" };
const INPUT = "rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100";

const StatusSelect = ({ value, onChange, label, className }) => (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={className}>
        {COLUMNS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
);

function Applications() {
    const [cards, setCards] = useState(null);
    const [form, setForm] = useState(null); // null = closed; has _id when editing
    const [error, setError] = useState("");

    useEffect(() => {
        api.get("/applications")
            .then(({ data }) => setCards(data))
            .catch(() => setError("Could not load your applications."));
    }, []);

    const attempt = async (action) => {
        setError("");
        try {
            await action();
        } catch (e) {
            setError(e.response?.data?.message || "Something went wrong. Please try again.");
        }
    };

    const update = async (id, changes) => {
        const { data } = await api.patch(`/applications/${id}`, changes);
        setCards((all) => all.map((c) => (c._id === id ? data : c)));
    };

    const save = (event) => {
        event.preventDefault();
        const { _id, company, role, status } = form;
        attempt(async () => {
            if (_id) {
                await update(_id, { company, role, status });
            } else {
                const { data } = await api.post("/applications", { company, role, status });
                setCards((all) => [data, ...(all ?? [])]);
            }
            setForm(null);
        });
    };

    const remove = (card) => {
        if (!window.confirm(`Remove ${card.company} from the tracker? Your emails are not affected.`)) return;
        attempt(async () => {
            await api.delete(`/applications/${card._id}`);
            setCards((all) => all.filter((c) => c._id !== card._id));
        });
    };

    const field = (name) => ({
        value: form[name],
        onChange: (e) => setForm({ ...form, [name]: e.target.value })
    });

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold">Job Applications</h1>
                    <p className="mt-2 text-sm text-slate-400">
                        Filled in from your emails after each scan. Changes you make are kept until a newer email arrives.
                    </p>
                </div>
                <button onClick={() => setForm(EMPTY)} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium transition hover:bg-emerald-500">
                    Add application
                </button>
            </div>

            {form && (
                <form onSubmit={save} className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                    <input autoFocus required maxLength={80} aria-label="Company" placeholder="Company" className={INPUT} {...field("company")} />
                    <input maxLength={120} aria-label="Role" placeholder="Role (optional)" className={INPUT} {...field("role")} />
                    <StatusSelect label="Status" value={form.status} onChange={(status) => setForm({ ...form, status })} className={INPUT} />
                    <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500">Save</button>
                    <button type="button" onClick={() => setForm(null)} className="rounded-lg bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700">Cancel</button>
                </form>
            )}

            {error && <p role="alert" className="mt-4 text-sm text-rose-400">{error}</p>}
            {!cards && !error && <p className="mt-6 text-slate-400">Loading...</p>}
            {cards?.length === 0 && (
                <p className="mt-6 text-slate-400">No applications found yet. Scan your emails on the dashboard, or add one yourself.</p>
            )}

            {cards && (
                <div className="mt-6 grid gap-4 md:grid-cols-2 2xl:grid-cols-5">
                    {COLUMNS.map(([id, name, colour]) => {
                        const inColumn = cards.filter((c) => c.status === id);
                        return (
                            <section key={id} aria-label={name} className={`rounded-2xl border border-t-4 border-slate-800 bg-slate-900/80 p-4 ${colour}`}>
                                <h2 className="mb-3 font-semibold">{name} ({inColumn.length})</h2>
                                <div className="space-y-3">
                                    {inColumn.map((card) => (
                                        <article key={card._id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                            <h3 className="break-words font-semibold text-white">{card.company}</h3>
                                            {card.role && <p className="break-words text-sm text-slate-300">{card.role}</p>}
                                            <p className="mt-1 text-xs text-slate-400">Since {new Date(card.statusAt).toLocaleDateString("en-GB")}</p>
                                            {card.lastSubject && <p className="mt-2 break-words text-xs text-slate-400">Last email: {card.lastSubject}</p>}
                                            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                                                <StatusSelect
                                                    label={`Status for ${card.company}`}
                                                    value={card.status}
                                                    onChange={(status) => attempt(() => update(card._id, { status }))}
                                                    className="rounded border border-slate-700 bg-slate-800 px-2 py-1"
                                                />
                                                <button onClick={() => setForm(card)} className="text-slate-300 hover:underline">Edit</button>
                                                <button onClick={() => remove(card)} className="text-rose-400 hover:underline">Remove</button>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default Applications;
