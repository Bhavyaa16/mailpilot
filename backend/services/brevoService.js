const { BrevoClient } = require("@getbrevo/brevo");

const brevo = new BrevoClient({
    apiKey: process.env.BREVO_API_KEY,
});

const sendEmail = async ({ to, name, subject, html }) => {

    if (!process.env.BREVO_SENDER_EMAIL) throw new Error("Add BREVO_SENDER_EMAIL to backend/.env");

    try {

        const response =
            await brevo.transactionalEmails.sendTransacEmail({

                sender: {
                    name: "Gmail Classifier",
                    email: process.env.BREVO_SENDER_EMAIL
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

    console.error("Brevo send failed:", error.message);

    throw error;

}

};

module.exports = {
    sendEmail
};