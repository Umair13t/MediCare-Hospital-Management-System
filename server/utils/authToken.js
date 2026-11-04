const crypto = require("crypto");

const generateAuthToken = () => {
  const token = crypto.randomBytes(32).toString("hex");

  return {
    token,
    tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
  };
};

const hashAuthToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

module.exports = { generateAuthToken, hashAuthToken };