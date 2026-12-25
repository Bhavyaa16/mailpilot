import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import AnalyticsChart from "../Components/Campaign/AnalyticsChart";

function CampaignAnalytics() {

    const { id } = useParams();

    const [analytics, setAnalytics] = useState(null);

    useEffect(() => {

        const fetchAnalytics = async () => {

            try {

                const response = await axios.get(

                    `http://localhost:5000/campaign/analytics/${id}`

                );

                setAnalytics(response.data);

            }

            catch (error) {

                console.log(error);

            }

        };

        fetchAnalytics();

    }, [id]);

    if (!analytics) {

        return <h2 className="text-white p-10">Loading...</h2>;

    }

    return (

<div className="min-h-screen bg-slate-950 text-white p-8">

    <div className="max-w-6xl mx-auto">

        <h1 className="text-4xl font-bold mb-8">

            Campaign Analytics

        </h1>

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

                        {new Date(analytics.createdAt).toLocaleString()}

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

        <div className="grid grid-cols-2 md:grid-cols-5 gap-5">

    <div className="bg-slate-900 rounded-xl p-5 text-center">
        <p className="text-slate-400">Recipients</p>
        <h2 className="text-3xl font-bold">{analytics.totalRecipients}</h2>
    </div>

    <div className="bg-slate-900 rounded-xl p-5 text-center">
        <p className="text-slate-400">Delivered</p>
        <h2 className="text-3xl font-bold">{analytics.delivered}</h2>
    </div>

    <div className="bg-slate-900 rounded-xl p-5 text-center">
        <p className="text-slate-400">Opened</p>
        <h2 className="text-3xl font-bold">{analytics.opened}</h2>
    </div>

    <div className="bg-slate-900 rounded-xl p-5 text-center">
        <p className="text-slate-400">Clicked</p>
        <h2 className="text-3xl font-bold">{analytics.clicked}</h2>
    </div>

    <div className="bg-slate-900 rounded-xl p-5 text-center">
        <p className="text-slate-400">Bounced</p>
        <h2 className="text-3xl font-bold">{analytics.bounced}</h2>
    </div>

</div>

        {/* Chart */}

        <div className="mt-10">
    <AnalyticsChart analytics={analytics}/>
{/* </div> */}

    <h2 className="text-2xl font-semibold mb-4">

        Campaign Performance

    </h2>

    <p className="text-slate-400">

        Pie Chart Coming Next...

    </p>

</div>

        {/* Email Preview */}

        <div className="bg-slate-900 rounded-xl mt-10 p-6">

            <h2 className="text-2xl font-semibold mb-4">

                Email Preview

            </h2>

            <h3 className="text-lg font-semibold">

                {analytics.subject}

            </h3>

            <div
                className="mt-6 rounded-lg bg-slate-800 p-6"
                dangerouslySetInnerHTML={{
                    __html: analytics.htmlContent
                }}
            />

        </div>

    </div>

</div>

);

}

export default CampaignAnalytics;