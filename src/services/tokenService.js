const jwt = require("jsonwebtoken");

const ALGORITHM = "HS256";

const createTokenService = ({ secret, expiresIn }) => ({
  sign: (userId) =>
    jwt.sign({}, secret, {
      subject: String(userId),
      expiresIn,
      algorithm: ALGORITHM,
    }),

  /** Returns the user id, or throws if the token is invalid or expired. */
  verify: (token) => jwt.verify(token, secret, { algorithms: [ALGORITHM] }).sub,
});

module.exports = createTokenService;
