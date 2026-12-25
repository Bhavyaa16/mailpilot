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

            const user = JSON.parse(localStorage.getItem("user"));

const payload = {

    campaignName,

    subject,

    htmlContent,

    recipients,

    userId: user._id

};

            const response = await createCampaign(payload);

            alert(response.message);

            console.log(response);

        }

        catch (error) {

            console.log(error);

            alert("Failed to create campaign.");

        }

        finally {

            setLoading(false);

        }

    };

    return (

        <div className="bg-white rounded-xl shadow p-6">

            <h2 className="text-2xl font-bold mb-6">

                Campaign Review

            </h2>

            <p><strong>Campaign:</strong> {campaignName}</p>

            <p><strong>Subject:</strong> {subject}</p>

            <p><strong>Recipients:</strong> {recipients.length}</p>

            <button

                onClick={handleCreateCampaign}

                disabled={loading}

                className="mt-6 bg-green-600 text-white px-6 py-3 rounded-lg"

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