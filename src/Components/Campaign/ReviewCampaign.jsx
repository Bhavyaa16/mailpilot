import { useState } from "react";
import { createCampaign } from "../../services/campaignService";

function ReviewCampaign({

    campaignName,

    subject,

    htmlContent,

    recipients

}) {

    const [loading, setLoading] = useState(false);

    const handleCreateCampaign = async () => {

        if (recipients.length === 0) {

            alert("Please upload recipients first.");

            return;

        }

        try {

            setLoading(true);

const payload = {

    campaignName,

    subject,

    htmlContent,

    recipients

};

            const response = await createCampaign(payload);

            alert(response.message);

            console.log(response);

        }

        catch (error) {

            console.log(error);

            alert(error.response?.data?.message || "Failed to create campaign.");

        }

        finally {

            setLoading(false);

        }

    };

    return (

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl shadow-black/20">

            <h2 className="mb-6 text-2xl font-semibold text-white">

                Campaign Review

            </h2>

            <p><strong>Campaign:</strong> {campaignName}</p>

            <p><strong>Subject:</strong> {subject}</p>

            <p><strong>Recipients:</strong> {recipients.length}</p>

            <button

                onClick={handleCreateCampaign}

                disabled={loading}

                className="mt-6 rounded-lg bg-emerald-600 px-6 py-3 text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"

            >

                {

                    loading

                    ?

                    "Creating..."

                    :

                    "Create Campaign"

                }

            </button>

        </div>

    );

}

export default ReviewCampaign;