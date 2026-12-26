const bcrypt = require("bcryptjs");
const AppError = require("../errors/AppError");
const User = require("../models/User");

const BCRYPT_ROUNDS = 12;
const MONGO_DUPLICATE_KEY = 11000;

// Compared against when the email is unknown, so both failures take about the
// same time and response time doesn't reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", BCRYPT_ROUNDS);

const createAuthService = ({ tokens }) => {
  const toSession = (user) => ({
    token: tokens.sign(user._id),
    user: { id: String(user._id), email: user.email },
  });

  return {
    async register({ email, password }) {
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

      try {
        return toSession(await User.create({ email, passwordHash }));
      } catch (error) {
        // The unique index decides, so two sign-ups at once can't both succeed.
        if (error.code === MONGO_DUPLICATE_KEY) {
          throw new AppError(409, "EMAIL_TAKEN", "Email is already registered.");
        }
        throw error;
      }
    },

    async login({ email, password }) {
      const user = await User.findOne({ email }).select("+passwordHash");
      const matches = await bcrypt.compare(
        password,
        user?.passwordHash ?? DUMMY_HASH,
      );

      if (!user || !matches) {
        throw new AppError(
          401,
          "INVALID_CREDENTIALS",
          "Email or password is incorrect.",
        );
      }

      return toSession(user);
    },
  };
};

module.exports = createAuthService;
