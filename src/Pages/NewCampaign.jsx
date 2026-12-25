import { useState } from "react";

import CampaignHeader from "../Components/Campaign/CampaignHeader";
import EmailEditor from "../Components/Campaign/EmailEditor";
import RecipientUploader from "../Components/Campaign/RecipientUploader";
import ReviewCampaign from "../Components/Campaign/ReviewCampaign";

function NewCampaign() {

    const [campaignName, setCampaignName] = useState("");

    const [subject, setSubject] = useState("");

    const [htmlContent, setHtmlContent] = useState("");

    const [recipients, setRecipients] = useState([]);

    return (

        <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
            <div data-guide="campaign" className="mx-auto max-w-6xl space-y-5 rounded-2xl">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">
                    <h1 className="text-3xl font-semibold text-white">Create New Campaign</h1>
                    <p className="mt-2 text-sm text-slate-400">Start with campaign basics, email content, recipients, and a final review.</p>
                </div>

                <CampaignHeader
                    campaignName={campaignName}
                    setCampaignName={setCampaignName}
                    subject={subject}
                    setSubject={setSubject}
                />

                <EmailEditor
                    htmlContent={htmlContent}
                    setHtmlContent={setHtmlContent}
                />

                <RecipientUploader
                    recipients={recipients}
                    setRecipients={setRecipients}
                />

                <ReviewCampaign
                    campaignName={campaignName}
                    subject={subject}
                    htmlContent={htmlContent}
                    recipients={recipients}
                />
            </div>
        </div>

    );

}

export default NewCampaign;