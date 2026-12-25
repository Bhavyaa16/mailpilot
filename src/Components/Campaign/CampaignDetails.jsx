function CampaignDetails({
    campaign,
    setCampaign,
    nextStep
}) {
    const handleChange = (e) => {
        setCampaign({
            ...campaign,
            [e.target.name]: e.target.value
        });
    };

    const handleNext = () => {
        if (
            !campaign.name ||
            !campaign.senderName ||
            !campaign.replyTo ||
            !campaign.subject
        ) {
            alert("Please fill all fields.");
            return;
        }

        nextStep();
    };

    return (
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-xl shadow-black/20">
            <div className="mb-6">
                <h1 className="text-2xl font-semibold text-white">Create New Campaign</h1>
                <p className="mt-2 text-sm text-slate-400">Start with the basics so your message is ready to send.</p>
            </div>

            <div className="space-y-5">
                <div>
                    <label className="mb-1 block text-sm text-slate-300">Campaign Name</label>
                    <input
                        type="text"
                        name="name"
                        value={campaign.name || ""}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-sm text-slate-300">Sender Name</label>
                    <input
                        type="text"
                        name="senderName"
                        value={campaign.senderName || ""}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-sm text-slate-300">Reply To</label>
                    <input
                        type="email"
                        name="replyTo"
                        value={campaign.replyTo || ""}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-sm text-slate-300">Email Subject</label>
                    <input
                        type="text"
                        name="subject"
                        value={campaign.subject || ""}
                        onChange={handleChange}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"
                    />
                </div>
            </div>

            <div className="mt-8 flex justify-end">
                <button
                    onClick={handleNext}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                >
                    Continue →
                </button>
            </div>
        </div>
    );
}

export default CampaignDetails;