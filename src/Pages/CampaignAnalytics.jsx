import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../services/api";
import EmailFrame from "../Components/EmailFrame";
import AnalyticsChart from "../Components/Campaign/AnalyticsChart";
import RecipientList from "../Components/Campaign/RecipientList";

function CampaignAnalytics() {

    const { id } = useParams();

    const [analytics, setAnalytics] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get(`/campaign/analytics/${id}`)
            .then(({ data }) => setAnalytics(data))
            .catch(() => setError("Could not load this campaign."));
    }, [id]);

    // Gets the newest numbers without reloading the page.
    const refresh = async () => {
        setRefreshing(true);
        setError("");
        try {
            setAnalytics((await api.get(`/campaign/analytics/${id}`)).data);
        } catch {
            setError("Could not refresh the numbers. Please try again.");
        } finally {
            setRefreshing(false);
        }
    };

    if (!analytics) {

        return <h2 className="text-white p-10">{error || "Loading..."}</h2>;

    }

    return (

<div className="min-h-screen bg-slate-950 text-white p-8">

    <div className="max-w-6xl mx-auto">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-4xl font-bold">Campaign Analytics</h1>
            <button onClick={refresh} disabled={refreshing} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
                {refreshing ? "Refreshing..." : "Refresh"}
            </button>
        </div>
        {error && <p role="alert" className="mb-4 text-sm text-rose-400">{error}</p>}

        {/* Campaign Info */}

        <div className="bg-slate-900 rounded-xl p-6 mb-8">

            <h2 className="text-2xl font-semibold mb-4">

                Campaign Information

            </h2>

            <div className="grid md:grid-cols-2 gap-6">

                <div>

                    <p className="text-slate-400">Campaign</p>

                    <h3 className="text-xl">

                        {analytics.campaignName}

                    </h3>

                </div>

                <div>

                    <p className="text-slate-400">Subject</p>

                    <h3 className="text-xl">

                        {analytics.subject}

                    </h3>

                </div>

                <div>

                    <p className="text-slate-400">Created</p>

                    <h3>

                        {new Date(analytics.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}

                    </h3>

                </div>

                <div>

                    <p className="text-slate-400">Status</p>

                    <h3 className="text-green-400">

                        {analytics.status}

                    </h3>

                </div>

            </div>

        </div>

        {/* Cards */}

        <div className="grid grid-cols-2 gap-5 md:grid-cols-5">
            {[["Recipients", analytics.totalRecipients], ["Sent", analytics.sent],
                ["Opened", analytics.tracked ? analytics.opened : "–"],
                ["Clicked", analytics.tracked ? analytics.clicked : "–"],
                ["Failed", analytics.failed]].map(([name, value]) => (
                <div key={name} className="rounded-xl bg-slate-900 p-5 text-center">
                    <p className="text-slate-400">{name}</p>
                    <h2 className="text-3xl font-bold">{value}</h2>
                </div>
            ))}
        </div>
        <p className="mt-3 text-sm text-slate-400">
            {analytics.tracked
                ? "Opens are an estimate: some email apps hide them, and others load them automatically. Opens in the first 20 seconds after sending are not counted."
                : "Opens and clicks were not counted, because MailPilot had no public address when this was sent."}
        </p>
        {analytics.tracked && (
            <p className="mt-2 text-sm text-amber-400">
                Don’t open this email, or click its links, in your Gmail Sent folder: it would count as the other person. Use the preview below instead.
            </p>
        )}

        {/* Chart */}

        <div className="mt-10">
    <AnalyticsChart analytics={analytics}/>
</div>

        <RecipientList recipients={analytics.recipients} />

        {/* Email Preview */}

        <div className="bg-slate-900 rounded-xl mt-10 p-6">

            <h2 className="text-2xl font-semibold mb-4">

                Email Preview

            </h2>

            <h3 className="text-lg font-semibold">

                {analytics.subject}

            </h3>

            <div className="mt-6">
                <EmailFrame html={analytics.htmlContent} images className="h-96" />
            </div>

        </div>

    </div>

</div>

);

}

export default CampaignAnalytics;