const { BrevoClient } = require("@getbrevo/brevo");

const brevo = new BrevoClient({
    apiKey: process.env.BREVO_API_KEY,
});

const sendEmail = async ({ to, name, subject, html }) => {

    try {

        const response =
            await brevo.transactionalEmails.sendTransacEmail({

                sender: {
                    name: "Gmail Classifier",
                    email: "someone@example.com"
                },

                to: [
                    {
                        email: to,
                        name: name
                    }
                ],

                subject,

                htmlContent: html

            });

        return response;

    }

    catch (error) {

    console.log("========== BREVO ERROR ==========");
    console.log(error.response?.status);
    console.log(error.response?.data);
    console.log(error.message);
    console.log(error);
    console.log("================================");

    throw error;

}

};

module.exports = {
    sendEmail
};