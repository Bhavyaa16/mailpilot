import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { API_URL } from "../services/api";

const BUTTON = "rounded-lg px-4 py-2 text-sm font-medium transition";

function Campaigns() {
    const navigate = useNavigate();
    const [campaigns, setCampaigns] = useState(null);
    const [error, setError] = useState("");
    const [needsPermission, setNeedsPermission] = useState(false);
    const sending = campaigns?.some((c) => c.status === "Sending") ?? false;

    const load = () => api.get("/campaign/list").then(({ data }) => setCampaigns(data));

    useEffect(() => {
        load().catch(() => setError("Could not load your campaigns."));
    }, []);

    // While a campaign is going out, ask for its progress.
    useEffect(() => {
        if (!sending) return;
        const timer = setInterval(() => load().catch(console.error), 1500);
        return () => clearInterval(timer);
    }, [sending]);

    const send = async ({ _id, campaignName, sent, failed, totalRecipients }) => {
        const left = totalRecipients - sent - failed;
        if (!window.confirm(`Send "${campaignName}" to ${left} ${left === 1 ? "person" : "people"} from your Gmail?`)) return;
        setError("");
        try {
            await api.post(`/campaign/send/${_id}`);
            await load();
        } catch (e) {
            if (e.response?.data?.code === "GOOGLE_SEND_PERMISSION") setNeedsPermission(true);
            else setError(e.response?.data?.message || "Could not send the campaign.");
        }
    };

    const remove = async ({ _id, campaignName }) => {
        if (!window.confirm(`Delete "${campaignName}"?`)) return;
        setError("");
        try {
            await api.delete(`/campaign/delete/${_id}`);
            setCampaigns((list) => list.filter((c) => c._id !== _id));
        } catch {
            setError("Could not delete the campaign.");
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-3xl font-semibold text-white">Campaigns</h1>
                        <p className="mt-2 text-sm text-slate-400">Send one email to many people, from your own Gmail.</p>
                    </div>
                    <button onClick={() => navigate("/campaigns/new")} className={`${BUTTON} bg-blue-600 text-white hover:bg-blue-500`}>
                        + New Campaign
                    </button>
                </div>

                {needsPermission && (
                    <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-500/50 bg-blue-950/40 p-5">
                        <div>
                            <p className="font-semibold text-white">Let MailPilot send from your Gmail</p>
                            <p className="mt-1 text-sm text-slate-300">Google will ask you once. Emails are only sent when you press Send.</p>
                        </div>
                        <a href={`${API_URL}/auth/google?send=1`} className={`${BUTTON} bg-blue-600 text-white hover:bg-blue-500`}>Allow with Google</a>
                    </div>
                )}
                {error && <p role="alert" className="mb-4 text-sm text-rose-400">{error}</p>}
                {campaigns?.length === 0 && <p className="text-slate-400">No campaigns yet.</p>}

                <div className="space-y-4">
                    {campaigns?.map((campaign) => {
                        const { _id, campaignName, status, note, totalRecipients, sent, failed, createdAt } = campaign;
                        return (
                            <div key={_id} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg shadow-black/20">
                                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                                    <div>
                                        <h2 className="text-xl font-semibold text-white">{campaignName}</h2>
                                        <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-400">
                                            <span>Status: {status}</span>
                                            <span>Recipients: {totalRecipients}</span>
                                            <span>Created: {new Date(createdAt).toLocaleDateString("en-GB")}</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-3">
                                        {["Draft", "Paused"].includes(status) && (
                                            <button disabled={sending} onClick={() => send(campaign)} className={`${BUTTON} bg-blue-600 text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50`}>
                                                {status === "Paused" ? "Continue" : "Send"}
                                            </button>
                                        )}
                                        <button onClick={() => navigate(`/campaign/${_id}`)} className={`${BUTTON} border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700`}>
                                            View Analytics
                                        </button>
                                        <button onClick={() => remove(campaign)} className={`${BUTTON} bg-red-600 text-white hover:bg-red-500`}>Delete</button>
                                    </div>
                                </div>
                                {["Sending", "Paused"].includes(status) && (
                                    <div className="mt-4">
                                        <div role="progressbar" aria-label="Emails sent" aria-valuenow={sent + failed} aria-valuemin={0} aria-valuemax={totalRecipients} className="h-2 overflow-hidden rounded-full bg-slate-800">
                                            <div className="h-full bg-blue-500 transition-all" style={{ width: `${((sent + failed) / totalRecipients) * 100}%` }} />
                                        </div>
                                        <p className="mt-1 text-sm text-slate-400">
                                            {sent} of {totalRecipients} sent{failed > 0 && `, ${failed} failed`}
                                        </p>
                                    </div>
                                )}
                                {note && <p className="mt-2 text-sm text-amber-400">{note}</p>}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

export default Campaigns;
