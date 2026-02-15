import jwt from "jsonwebtoken";

const getSecret = () => process.env.JWT_SECRET || "dev-secret";

export const createToken = (user) =>
  jwt.sign(
    {
      userId: user.userId,
      role: user.role,
      email: user.email,
      name: user.name
      // Note: Image excluded to prevent token bloat (431 error)
    },
    getSecret(),
    { expiresIn: "7d" }
  );

export const verify = (token) => jwt.verify(token, getSecret());
