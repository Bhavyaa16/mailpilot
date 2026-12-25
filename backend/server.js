const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const EmailStats = require("./models/EmailStats");
const { google } = require("googleapis");
const axios = require("axios");
const Recipient = require("./models/Recipient");

require("dotenv").config();
const passport = require("passport");
const session = require("express-session");
require("./config/passport");

const app = express();
require("./db");
const User = require("./models/User");
const Campaign = require("./models/Campaign");

const campaignRoutes = require("./routes/campaignRoutes");

const {
    updateCampaignStats
} = require("./services/campaignAnalytics");

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  })
);

app.use(passport.initialize());
app.use(passport.session());
app.use("/campaign", campaignRoutes);

app.post("/register", async (req, res) => {
  const { name, email, pass } = req.body;
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return res.status(400).json({
      message: "Email already exists",
    });
  }

  const hashedPassword = await bcrypt.hash(pass, 10);
  await User.create({
    name,
    email,
    password: hashedPassword,
  });

  res.json({
    message: "User registered successfully",
  });
});

app.post("/login", async (req, res) => {
  const { email, pass } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  const isMatch = await bcrypt.compare(pass, user.password);

  if (!isMatch) {
    return res.status(401).json({
      message: "Incorrect password",
    });
  }

  res.json({
    message: "Login Successful",
    user: {
      name: user.name,
      email: user.email,
    },
  });
});

app.delete("/delete-user", async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  await User.deleteOne({ email });

  res.json({
    message: "Account Deleted Successfully",
  });
});


app.get(
  "/auth/google",
  passport.authenticate("google", {
    scope: [
      "profile",
      "email",
      "https://www.googleapis.com/auth/gmail.readonly",
    ],
    prompt: "consent",
  })
);

app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/login",
  }),
  (req, res) => {
    const userData = encodeURIComponent(
      JSON.stringify({
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
      })
    );

    res.redirect(`http://localhost:5173/google-success?user=${userData}`);
  }
);
app.get("/current-user", (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      message: "Not logged in",
    });
  }

  res.json({
    name: req.user.name,
    email: req.user.email,
  });
});

app.get("/gmail-test", async (req, res) => {
  try {
    const user = await User.findOne({
      email: req.user.email,
    });

    console.log("========== USER ==========");
    console.log(user);

    console.log("========== TOKEN ==========");
    console.log(user?.accessToken);

    const oauth2Client = new google.auth.OAuth2();

    oauth2Client.setCredentials({
      access_token: user.accessToken,
    });

    const gmail = google.gmail({
      version: "v1",
      auth: oauth2Client,
    });

    const response = await gmail.users.messages.list({
      userId: "me",
      maxResults: 100,
    });

    const stats = {
      personal: 0,
      social: 0,
      promotions: 0,
      updates: 0,
      forums: 0,
      spam: 0,
    };

    for (const msg of response.data.messages) {
      const email = await gmail.users.messages.get({
        userId: "me",
        id: msg.id,
      });

      const labels = email.data.labelIds || [];

      if (labels.includes("CATEGORY_PERSONAL")) stats.personal++;
      if (labels.includes("CATEGORY_SOCIAL")) stats.social++;
      if (labels.includes("CATEGORY_PROMOTIONS")) stats.promotions++;
      if (labels.includes("CATEGORY_UPDATES")) stats.updates++;
      if (labels.includes("CATEGORY_FORUMS")) stats.forums++;
      if (labels.includes("SPAM")) stats.spam++;
    }

    await EmailStats.findOneAndUpdate(
      {
        email: user.email,
      },
      {
        email: user.email,
        ...stats,
      },
      {
        upsert: true,
        new: true,
      }
    );

    res.json(stats);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: error.message,
    });
  }
});

app.get("/stats/:email", async (req, res) => {
  const stats = await EmailStats.findOne({
    email: req.params.email,
  });

  res.json(stats);
});

app.get("/test-ml", async (req, res) => {
  const response = await axios.post("http://127.0.0.1:8000/predict", {
    email: "Get 80% discount today",
  });

  res.json(response.data);
});

app.get("/classify-emails/:count", async (req, res) => {
    console.log("SESSION USER:");
    console.log(req.user);

    if (!req.user) {
        return res.status(401).json({
            error: "Not logged in"
        });
    }
  try {
    // console.log("Current user:", user.email);
    // console.log("Token exists:", !!user.accessToken);
    console.log("Scanning:", req.params.count, "emails");
    const count = parseInt(req.params.count);
    if (!req.user) {
        return res.status(401).json({
            error: "Not logged in",
        });
    }

    const user = await User.findOne({
      email: req.user.email,
    });
    console.log("Current user:", user.email);
    console.log("Token exists:", !!user.accessToken);

    const oauth2Client = new google.auth.OAuth2();

    oauth2Client.setCredentials({
      access_token: user.accessToken,
    });

    console.log(user);
    console.log(user.accessToken);

    const gmail = google.gmail({
      version: "v1",
      auth: oauth2Client,
    });

    const messages = await gmail.users.messages.list({
      userId: "me",
      maxResults: count,
    });

    const results = [];

    for (const msg of messages.data.messages) {
      const email = await gmail.users.messages.get({
        userId: "me",
        id: msg.id,
      });

      const subject =
        email.data.payload.headers.find((h) => h.name === "Subject")?.value || "";
      const snippet = email.data.snippet || "";
      const text = subject + " " + snippet;

      const prediction = await axios.post("http://127.0.0.1:8000/predict", {
        email: text,
      });

      results.push({
        subject,
        snippet,
        category: prediction.data.category,
      });
    }

    const categoryCounts = {};
    results.forEach((email) => {
      categoryCounts[email.category] = (categoryCounts[email.category] || 0) + 1;
    });

    await EmailStats.findOneAndUpdate(
      {
        email: user.email,
      },
      {
        email: user.email,
        categories: categoryCounts,
        emailsAnalysed: count,
        updatedAt: new Date(),
      },
      {
        upsert: true,
        returnDocument: "after",
      }
    );

    res.json({
      emails: results,
      counts: categoryCounts,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: error.message,
    });
  }
});



app.post("/merge-stats", async (req, res) => {
  console.log("BODY RECEIVED:");
  console.log(req.body);

  res.json({
    received: req.body,
  });
});

app.post("/test", (req, res) => {
  console.log(req.headers);

  res.json(req.headers);
});



app.get("/merge-test", async (req, res) => {
  try {
    console.log("Route Hit");

    const result = await EmailStats.findOneAndUpdate(
      {
        email: "test@gmail.com",
      },
      {
        email: "test@gmail.com",
        categories: {
          promotions: 10,
          spam: 3,
        },
        updatedAt: new Date(),
      },
      {
        upsert: true,
        new: true,
      }
    );

    console.log("Saved:");
    console.log(result);

    res.json(result);
  } catch (error) {
    console.log("ERROR:");
    console.log(error);

    res.status(500).json({
      error: error.message,
    });
  }
});
app.get("/debug-user", (req, res) => {
  console.log(req.user);

  res.json({
    user: req.user || null
  });
});
app.post("/campaign/create", async (req, res) => {

    try {

        const campaign = await Campaign.create({

            campaignName: req.body.campaignName,

            senderName: req.body.senderName,

            replyTo: req.body.replyTo,

            subject: req.body.subject,

            message: req.body.message,

            recipients: req.body.recipients,

            createdBy: req.body.createdBy

        });

        res.status(201).json({

            message: "Campaign Created Successfully",

            campaign

        });

    }

    catch (error) {

        console.log(error);

        res.status(500).json({

            message: error.message

        });

    }

});
app.get("/campaigns/:email", async (req, res) => {

    try {

        const campaigns = await Campaign.find({

            createdBy: req.params.email

        }).sort({

            createdAt: -1

        });

        res.json(campaigns);

    }

    catch(error){

        console.log(error);

        res.status(500).json({

            message:error.message

        });

    }

});
app.get("/campaign/:id", async (req, res) => {

    try {

        const campaign = await Campaign.findById(req.params.id);

        if (!campaign) {

            return res.status(404).json({
                message: "Campaign not found"
            });

        }

        res.json(campaign);

    }

    catch (error) {

        console.log(error);

        res.status(500).json({
            message: error.message
        });

    }

});
app.put("/campaign/:id", async (req, res) => {

    try {

        const updatedCampaign = await Campaign.findByIdAndUpdate(

            req.params.id,

            {
                campaignName: req.body.campaignName,
                senderName: req.body.senderName,
                replyTo: req.body.replyTo,
                subject: req.body.subject,
                message: req.body.message,
                recipients: req.body.recipients,
                status: req.body.status
            },

            {
                returnDocument: "after"
            }

        );

        if (!updatedCampaign) {

            return res.status(404).json({
                message: "Campaign not found"
            });

        }

        res.json({
            message: "Campaign Updated Successfully",
            campaign: updatedCampaign
        });

    }

    catch (error) {

        console.log(error);

        res.status(500).json({
            message: error.message
        });

    }

});
const upload = require("./middleware/upload");
const parseCSV = require("./utils/parseCSV");
const validateEmails = require("./utils/validateEmails");

app.post(
    "/campaign/upload-recipients",
    upload.single("file"),

    async (req, res) => {

        try {

            if (!req.file) {

                return res.status(400).json({
                    message: "No file uploaded."
                });

            }

            const recipients =
                await parseCSV(req.file.path);

            const report =
                validateEmails(recipients);

            res.json(report);

        }

        catch(error){

            console.log(error);

            res.status(500).json({
                message:error.message
            });

        }

    }

);
app.post("/brevo-webhook", async (req, res) => {

    try {

        const data = req.body;

        console.log("========== WEBHOOK ==========");
        console.log(data);

        const recipient = await Recipient.findOne({

            messageId: data["message-id"]

        });

        if (!recipient) {

            return res.status(200).send("Recipient not found");

        }

        switch (data.event) {

            case "request":

                recipient.status = "Sent";

                break;

            case "delivered":

                recipient.status = "Delivered";

                break;

            case "unique_opened":

                recipient.status = "Opened";

                break;

            case "clicked":

                recipient.status = "Clicked";

                break;

            case "blocked":

                recipient.status = "Bounced";

                break;

        }

        await recipient.save();
        await updateCampaignStats(

    recipient.campaignId

);

        res.status(200).send("OK");

    }

    catch (error) {

        console.log(error);

        res.status(500).send(error.message);

    }

});


app.listen(5000, () => {
  console.log("Server running on port 5000");
});