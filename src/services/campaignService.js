import axios from "axios";

const API = "http://localhost:5000/campaign";

export const uploadRecipients = async (file) => {

    const formData = new FormData();

    formData.append("file", file);

    const response = await axios.post(

        `${API}/upload`,

        formData,

        {

            headers: {

                "Content-Type": "multipart/form-data"

            }

        }

    );

    return response.data;

};

export const createCampaign = async (campaignData) => {

    const response = await axios.post(

        `${API}/create`,

        campaignData

    );

    return response.data;

};