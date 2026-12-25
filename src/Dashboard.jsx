import { useEffect, useState } from "react";
import {
    PieChart,
    Pie,
    Tooltip,
    Legend,
    Cell
} from "recharts";
import api, { API_URL, deleteAccount, logout } from "./services/api";

const CATEGORY_COLORS = {
    updates: "#F59E0B",
    promotions: "#3B82F6",
    verify_code: "#06B6D4",
    forum: "#8B5CF6",
    social_media: "#10B981",
    spam: "#EF4444",
    personal: "#EC4899",
    job: "#84CC16"
};

function Dashboard() {

    const [user, setUser] = useState(null);
    const [emailCount, setEmailCount] = useState(10);
    const [stats, setStats] = useState(null);
    const [scan, setScan] = useState({ status: "idle" });
    const [category, setCategory] = useState("");
    const [page, setPage] = useState(1);
    const [list, setList] = useState({ emails: [], total: 0, pages: 0 });
    const [loaded, setLoaded] = useState(false);
    const [fixing, setFixing] = useState(null); // id of the email being corrected
    const [fixError, setFixError] = useState("");

    const scanning = scan.status === "running";
    const data = Object.entries(stats?.categories ?? {})
        .map(([name, value]) => ({ name, value }));

    useEffect(() => {
        Promise.all([api.get("/current-user"), api.get("/stats"), api.get("/emails/scan")])
            .then(([me, saved, running]) => {
                localStorage.setItem("user", JSON.stringify(me.data));
                setUser(me.data);
                setStats(saved.data);
                setScan(running.data);
            })
            .catch(console.error)
            .finally(() => setLoaded(true));
    }, []);

    // Reload the list when the filter, page or number of finished emails changes.
    useEffect(() => {
        let current = true; // ignore a slow reply once the choice has changed
        api.get("/emails", { params: { category, page } })
            .then(({ data }) => { if (current) setList(data); })
            .catch(console.error);
        return () => { current = false; };
    }, [category, page, scan.done, scan.status]);

    // While a scan runs, ask for its progress every second.
    useEffect(() => {
        if (!scanning) return;
        const timer = setInterval(async () => {
            try {
                const { data } = await api.get("/emails/scan");
                if (data.status === "done") setStats((await api.get("/stats")).data);
                setScan(data);
            } catch (error) {
                console.error(error);
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [scanning]);

    const startScan = async () => {
        try {
            setScan((await api.post("/emails/scan", { count: emailCount })).data);
        } catch (error) {
            setScan({
                status: "failed",
                message: error.response?.data?.message || "Could not reach the server."
            });
        }
    };

    const correct = async (id, name) => {
        setFixError("");
        try {
            const { data } = await api.patch(`/emails/${id}/category`, { category: name });
            setList((old) => ({
                ...old,
                emails: old.emails.map((e) => (e._id === id ? { ...e, ...data } : e))
            }));
            setFixing(null);
            setStats((await api.get("/stats")).data);
        } catch (error) {
            setFixError(error.response?.data?.message || "Could not save the correction.");
        }
    };

    const chooseCategory = (name) => {
        setFixing(null);
        setCategory(name);
        setPage(1);
    };

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-6xl flex-col gap-6">
                <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h1 className="text-3xl font-semibold">Dashboard</h1>
                            <h2 className="mt-2 text-xl text-slate-300">Welcome {user?.name}</h2>
                            <p className="mt-1 text-sm text-slate-400">Email: {user?.email}</p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <button onClick={logout} className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium transition hover:bg-slate-700">
                                Logout
                            </button>
                            <button onClick={deleteAccount} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium transition hover:bg-rose-500">
                                Delete Account
                            </button>
                        </div>
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    <div className="flex flex-wrap gap-3">
                        {[10, 50, 100, 500, 1000].map((count) => (
                            <button key={count} onClick={() => setEmailCount(count)} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${emailCount === count ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                                {count} Emails
                            </button>
                        ))}
                        <button onClick={startScan} disabled={scanning} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50">
                            {scanning ? "Scanning..." : "Scan"}
                        </button>
                    </div>
                    {scanning && (
                        <div className="mt-5">
                            <progress value={scan.done} max={scan.total || 1} className="h-2 w-full accent-emerald-500" />
                            <p className="mt-2 text-sm text-slate-400">
                                {scan.done} of {scan.total} emails. Gmail allows about 300 new emails a minute.
                            </p>
                        </div>
                    )}
                    {scan.status === "done" && (
                        <p className="mt-4 text-sm text-emerald-400">
                            Scanned {scan.total} emails in {scan.seconds} seconds ({scan.fetched} new).
                        </p>
                    )}
                    {scan.status === "failed" && (
                        <p className="mt-4 text-sm text-rose-400">
                            {scan.message}{" "}
                            {scan.code === "GOOGLE_RECONNECT" && (
                                <a href={`${API_URL}/auth/google`} className="underline">Sign in with Google</a>
                            )}
                        </p>
                    )}
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    {!stats && <h3 className="text-lg text-slate-300">{loaded ? "No scan yet. Choose how many emails and press Scan." : "Loading Gmail Stats..."}</h3>}
                    {stats && (
                        <div className="space-y-3">
                            <h3 className="text-lg font-medium text-slate-200">Emails Analysed: {stats.emailsAnalysed}</h3>
                            <h3 className="text-lg font-medium text-slate-200">Last Scan: {new Date(stats.updatedAt).toLocaleString()}</h3>
                        </div>
                    )}

                    {stats?.categories && (
                        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {Object.entries(stats.categories).map(([name, value]) => (
                                <div key={name} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                    <p className="text-sm text-slate-400">{name}</p>
                                    <p className="text-xl font-semibold text-white">{value}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {stats && (
                        <div className="mt-6 flex justify-center">
                            <PieChart width={500} height={400}>
                                <Pie
    data={data}
    cx="50%"
    cy="50%"
    outerRadius={120}
    dataKey="value"
    label
>
    {data.map((entry, index) => (
        <Cell
            key={`cell-${index}`}
            fill={CATEGORY_COLORS[entry.name]}
        />
    ))}
</Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </div>
                    )}
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-xl font-semibold">Classified Emails ({list.total})</h2>
                        <select aria-label="Category" value={category} onChange={(e) => chooseCategory(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm">
                            <option value="">All categories</option>
                            {Object.keys(CATEGORY_COLORS).map((name) => <option key={name}>{name}</option>)}
                        </select>
                    </div>
                    <div className="space-y-3">
                        {list.emails.map((email) => (
                            <div key={email._id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                                <h4 className="font-semibold text-white">{email.subject}</h4>
                                <p className="mt-2 text-sm text-slate-400">{email.snippet}</p>
                                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                                    <p className="font-medium text-emerald-400">
                                        Category: {email.category}{email.correctedAt && " (corrected by you)"}
                                    </p>
                                    {fixing === email._id ? (
                                        <>
                                            <select autoFocus aria-label="Correct category" value="" onChange={(e) => correct(email._id, e.target.value)} className="rounded border border-slate-700 bg-slate-800 px-2 py-1">
                                                <option value="" disabled>Choose the right one</option>
                                                {Object.keys(CATEGORY_COLORS).filter((name) => name !== email.category).map((name) => <option key={name}>{name}</option>)}
                                            </select>
                                            <button onClick={() => setFixing(null)} className="text-slate-400 hover:underline">Cancel</button>
                                            {fixError && <span role="alert" className="text-rose-400">{fixError}</span>}
                                        </>
                                    ) : (
                                        <button onClick={() => { setFixError(""); setFixing(email._id); }} className="text-slate-400 hover:underline">Wrong category?</button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                    {list.pages > 1 && (
                        <div className="mt-5 flex items-center justify-center gap-4 text-sm">
                            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg bg-slate-800 px-4 py-2 disabled:opacity-50">Previous</button>
                            <span>Page {page} of {list.pages}</span>
                            <button disabled={page >= list.pages} onClick={() => setPage(page + 1)} className="rounded-lg bg-slate-800 px-4 py-2 disabled:opacity-50">Next</button>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default Dashboard;