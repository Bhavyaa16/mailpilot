function CampaignHeader({

    campaignName,

    setCampaignName,

    subject,

    setSubject

}) {

    return (

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">

            <h2 className="mb-6 text-2xl font-semibold text-white">

                Campaign Information

            </h2>

            <div className="mb-5">

                <label className="mb-2 block text-sm text-slate-300">

                    Campaign Name

                </label>

                <input

                    type="text"

                    value={campaignName}

                    onChange={(e) => setCampaignName(e.target.value)}

                    placeholder="A name for you to recognise it by"

                    className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"

                />

            </div>

            <div>

                <label className="mb-2 block text-sm text-slate-300">

                    Subject

                </label>

                <input

                    type="text"

                    value={subject}

                    onChange={(e) => setSubject(e.target.value)}

                    placeholder="What people will see in their inbox"

                    className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"

                />

            </div>

        </div>

    );

}

export default CampaignHeader;