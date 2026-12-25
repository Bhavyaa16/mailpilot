import {
    PieChart,
    Pie,
    Tooltip,
    Legend,
    Cell
} from "recharts";
import { useEffect, useState } from "react";
import axios from "axios";


function Dashboard() {

    const [user, setUser] = useState(
        JSON.parse(
            localStorage.getItem("user")
        )
    );    
    const [emailCount, setEmailCount] =useState(10);
    const [stats, setStats] = useState(null);
    const [classifiedEmails, setClassifiedEmails] = useState([]);

    const data =
    stats?.categories
        ? Object.entries(
              stats.categories
          ).map(
              ([name, value]) => ({
                  name,
                  value
              })
          )
        : [];
    
    useEffect(() => {

    const fetchStats = async () => {

        const user =
            JSON.parse(
                localStorage.getItem("user")
            );

        const response =
            await axios.get(
                `http://localhost:5000/stats/${user.email}`
            );

        setStats(response.data);
    };

    fetchStats();

}, []);
    const handleDelete = async () => {

    const confirmDelete = window.confirm(
        "Are you sure you want to delete your account?"
    );

    if (!confirmDelete) {
        return;
    }

    try {

        await axios.delete(
            "http://localhost:5000/delete-user",
            {
                data: {
                    email: user.email
                },
                withCredentials: true
            }
        );

        localStorage.removeItem("user");

        alert("Account Deleted");

        window.location.href = "/signup";

    } catch (error) {

        alert(
            error.response?.data?.message ||
            "Something went wrong"
        );

    }

};

    useEffect(() => {

        axios.get(
            "http://localhost:5000/current-user",
            {
                withCredentials: true
            }
        )
        .then((response) => {

            console.log(response.data);

            setUser(response.data);

        })
        .catch((error) => {

            console.log(error);

        });

    }, []);

    const handleLogout = () => {

    console.log("DASHBOARD LOGOUT CLICKED");

    localStorage.removeItem("user");

    window.location.href = "/signin";

};
    const refreshStats = async () => {

        try {
            console.log("Selected count:", emailCount);
            const storedUser = JSON.parse(
                localStorage.getItem("user")
            );

            const classifyResponse = await axios.get(
                `http://localhost:5000/classify-emails/${emailCount}`,
                {
                    withCredentials: true
                }
            );

            setClassifiedEmails(classifyResponse.data.emails);

            setStats({
                categories: classifyResponse.data.counts,
                emailsAnalysed: emailCount,
                updatedAt: new Date()
            });

            alert("Stats Updated!");
            console.log(classifyResponse.data);

        } catch (error) {
            console.log(error);
            alert("Failed to update stats");
        }
    };
    
    console.log(data);
    // console.log(stats.categories);
    const CATEGORY_COLORS = {
    updates: "#F59E0B",
    promotions: "#3B82F6",
    verify_code: "#06B6D4",
    forum: "#8B5CF6",
    social_media: "#10B981",
    spam: "#EF4444"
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
                            <button onClick={handleLogout} className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium transition hover:bg-slate-700">
                                Logout
                            </button>
                            <button onClick={handleDelete} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium transition hover:bg-rose-500">
                                Delete Account
                            </button>
                        </div>
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    <div className="flex flex-wrap gap-3">
                        <button onClick={() => setEmailCount(10)} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${emailCount === 10 ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                            10 Emails
                        </button>
                        <button onClick={() => setEmailCount(50)} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${emailCount === 50 ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                            50 Emails
                        </button>
                        <button onClick={() => setEmailCount(100)} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${emailCount === 100 ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                            100 Emails
                        </button>
                        <button onClick={() => setEmailCount(500)} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${emailCount === 500 ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                            500 Emails
                        </button>
                        <button onClick={() => setEmailCount(1000)} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${emailCount === 1000 ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                            1000 Emails
                        </button>
                        <button onClick={refreshStats} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium transition hover:bg-emerald-500">
                            Refresh
                        </button>
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    {!stats && <h3 className="text-lg text-slate-300">Loading Gmail Stats...</h3>}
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
                    <h2 className="mb-4 text-xl font-semibold">Classified Emails</h2>
                    <div className="space-y-3">
                        {classifiedEmails.map((email, index) => (
                            <div key={index} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                                <h4 className="font-semibold text-white">{email.subject}</h4>
                                <p className="mt-2 text-sm text-slate-400">{email.snippet}</p>
                                <p className="mt-3 text-sm font-medium text-emerald-400">Category: {email.category}</p>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
}

export default Dashboard;