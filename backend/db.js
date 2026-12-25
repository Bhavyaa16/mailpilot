require("dotenv").config();

const mongoose = require("mongoose");

mongoose.connection.on("error", (err) => {
    console.error("MongoDB Runtime Connection Error:", err.message);
});

mongoose.connection.on("disconnected", () => {
    console.log("MongoDB disconnected.");
});

mongoose.connection.on("reconnected", () => {
    console.log("MongoDB reconnected.");
});

mongoose.connect(process.env.MONGO_URI)
.then(() => {
    console.log("MongoDB Atlas Connected");
})
.catch((err) => {
    console.error("MongoDB Initial Connection Error:", err.message);
});