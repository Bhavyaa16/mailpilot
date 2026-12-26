import { useEffect, useState } from "react";
import CategoryCharts from "./Components/CategoryCharts";
import EmailTable from "./Components/EmailTable";
import api, { API_URL, deleteAccount, logout } from "./services/api";

// In this order, neighbours stay distinct for colour-blind readers too.
const CATEGORY_COLORS = {
    promotions: "#338ced",
    job: "#e76624",
    social_media: "#00a888",
    updates: "#d28e05",
    personal: "#e24d8b",
    verify_code: "#0aac23",
    forum: "#9887ef",
    spam: "#eb6263"
};

function Dashboard() {

    const [user, setUser] = useState(null);
    const [emailCount, setEmailCount] = useState(10);
    const [stats, setStats] = useState(null);
    const [scan, setScan] = useState({ status: "idle" });
    const [loaded, setLoaded] = useState(false);
    const [scansDone, setScansDone] = useState(0);

    const scanning = scan.status === "running";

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

    // While a scan runs, ask for its progress every second.
    useEffect(() => {
        if (!scanning) return;
        const timer = setInterval(async () => {
            try {
                const { data } = await api.get("/emails/scan");
                if (data.status === "done") {
                    setStats((await api.get("/stats")).data);
                    setScansDone((n) => n + 1);
                }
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

    const reloadStats = () => api.get("/stats").then(({ data }) => setStats(data)).catch(console.error);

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

                <section data-guide="scan" className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    <div className="flex flex-wrap gap-3">
                        {[10, 50, 100, 200, 500, 1000].map((count) => (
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

                <section data-guide="charts" aria-busy={!loaded} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    {!stats && <h3 className="text-lg text-slate-300">{loaded ? "No scan yet. Choose how many emails and press Scan." : "Loading Gmail Stats..."}</h3>}
                    {stats && (
                        <div className="space-y-3">
                            <h3 className="text-lg font-medium text-slate-200">Emails Analysed: {stats.emailsAnalysed}</h3>
                            <h3 className="text-lg font-medium text-slate-200">Last Scan: {new Date(stats.updatedAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}</h3>
                        </div>
                    )}

                    {stats?.categories && <CategoryCharts colors={CATEGORY_COLORS} counts={stats.categories} />}
                </section>

                {/* The new key starts the table again on page 1 after each scan. */}
                <EmailTable
                    key={scansDone}
                    colors={CATEGORY_COLORS}
                    onCorrected={reloadStats}
                />
            </div>
        </div>
    );
}

export default Dashboard;