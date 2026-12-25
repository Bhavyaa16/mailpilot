const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const env = require("./env");
const { encrypt } = require("../lib/crypto");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");

async function upsertGoogleUser({ accessToken, refreshToken, profile, scope }) {
    const email = profile.emails[0].value.toLowerCase();
    let user = await User.findOne({ email });

    if (!user) {
        user = new User({ email, name: profile.displayName });
    } else if (!user.googleId && user.password) {
        // Password sign-up never proved who owns this address, but Google just
        // did. Drop the old password and logins so nobody else keeps access.
        user.password = undefined;
        await RefreshToken.deleteMany({ userId: user._id });
    }

    user.googleId = profile.id;
    user.accessToken = encrypt(accessToken);
    // Google does not send a refresh token every time; keep the one we have.
    if (refreshToken) user.refreshToken = encrypt(refreshToken);
    if (typeof scope === "string") {
        user.canSend = scope.split(" ").includes("https://www.googleapis.com/auth/gmail.send");
    }
    return user.save();
}

passport.use(new GoogleStrategy(
    {
        clientID: env.googleClientId,
        clientSecret: env.googleClientSecret,
        callbackURL: `${env.backendUrl}/auth/google/callback`
    },
    async (accessToken, refreshToken, params, profile, done) => {
        try {
            done(null, await upsertGoogleUser({ accessToken, refreshToken, profile, scope: params.scope }));
        } catch (error) {
            done(error);
        }
    }
));

module.exports = { upsertGoogleUser };
