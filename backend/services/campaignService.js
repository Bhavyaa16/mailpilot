import axios from "axios";

const API = "http://localhost:5000/campaign";

export const sendCampaign = async (campaignId) => {

    const response = await axios.post(
        `${API}/send/${campaignId}`
    );

    return response.data;

};