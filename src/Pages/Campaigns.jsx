import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../services/api";
function Campaigns() {
    const navigate = useNavigate();
    const [campaigns, setCampaigns] = useState([]);
    const handleSend = async (campaignId) => {

    try {

        const response = await api.post(

            `/campaign/send/${campaignId}`

        );

        setCampaigns((list) => list.map((c) =>
            c._id === campaignId ? { ...c, status: "Sent" } : c
        ));

        alert(response.data.message);

    }

    catch(error){

        console.log(error);

        alert(error.response?.data?.message || "Failed to send campaign");

    }

};
    useEffect(() => {

    const loadCampaigns = async () => {

        try {

            const response = await api.get(

                "/campaign/list"

            );

            setCampaigns(response.data);

        }

        catch(error){

            console.log(error);

        }

    };

    loadCampaigns();

}, []);
    const handleDelete = async (campaignId) => {

    const confirmDelete = window.confirm(
        "Delete this campaign?"
    );

    if (!confirmDelete) return;

    try {

        await api.delete(
            `/campaign/delete/${campaignId}`
        );

        setCampaigns(
            campaigns.filter(
                campaign => campaign._id !== campaignId
            )
        );

        alert("Campaign deleted!");

    } catch (error) {

        console.log(error);
        alert("Failed to delete campaign");

    }
};

    

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-3xl font-semibold text-white">Campaigns</h1>
                        <p className="mt-2 text-sm text-slate-400">Track and manage your email campaigns from one place.</p>
                    </div>
                    <button
                        onClick={() => navigate("/campaigns/new")}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                    >
                        + New Campaign
                    </button>
                </div>

                <div className="space-y-4">
                    {campaigns.map((campaign) => (
                        <div
                            key={campaign._id}
                            className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg shadow-black/20"
                        >
                            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                                <div>
                                    <h2 className="text-xl font-semibold text-white">{campaign.campaignName}</h2>
                                    <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-400">
                                        <span>Status: {campaign.status}</span>
                                        <span>Recipients: {campaign.totalRecipients}</span>
                                        <span>Created: {new Date(campaign.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                <div className="flex gap-3">

    <button
        className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={campaign.status !== "Draft"}
        onClick={() => handleSend(campaign._id)}
    >
        Send
    </button>

    <button
        onClick={() => navigate(`/campaign/${campaign._id}`)}
        className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-slate-200 hover:bg-slate-700"
    >
        View Analytics
    </button>

    <button
        onClick={() => handleDelete(campaign._id)}
        className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-500"
    >
        Delete
    </button>

</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default Campaigns;