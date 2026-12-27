const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function authenticate(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authentication required" });
  }

  let payload;
  try {
    payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Invalid or expired session" });
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user || !user.active) {
      return res.status(401).json({ message: "Account is unavailable" });
    }
    if ((payload.sessionVersion || 0) !== (user.sessionVersion || 0)) {
      return res.status(401).json({ message: "Session is no longer valid; sign in again" });
    }
    if (user.mustChangePassword && !(req.baseUrl === "/api/auth" && req.path === "/change-password")) {
      return res.status(403).json({ message: "Change your temporary password before continuing" });
    }
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
