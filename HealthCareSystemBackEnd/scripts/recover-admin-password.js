require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

const confirmation = "RESET_EXISTING_ADMIN_PASSWORD";
const applyChanges = process.argv.includes("--apply");

class RecoveryError extends Error {}

async function recoverAdminPassword() {
  const recoveryPassword = process.env.ADMIN_RECOVERY_PASSWORD;
  if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL) {
    throw new RecoveryError("MONGODB_URI and ADMIN_EMAIL must be configured");
  }
  if (!recoveryPassword || recoveryPassword.length < 12) {
    throw new RecoveryError("Set ADMIN_RECOVERY_PASSWORD to a password of at least 12 characters");
  }
  if (process.env.ADMIN_RECOVERY_CONFIRM !== confirmation) {
    throw new RecoveryError("Set ADMIN_RECOVERY_CONFIRM to the required confirmation phrase");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const matches = await User.findByNormalizedEmail(process.env.ADMIN_EMAIL).select("+passwordHash").limit(2);
  if (matches.length !== 1) {
    throw new RecoveryError("Expected exactly one account matching ADMIN_EMAIL");
  }

  const admin = matches[0];
  if (admin.role !== "ADMIN" || !admin.active || !admin.passwordHash) {
    throw new RecoveryError("The matching account is not an active Admin with a stored password hash");
  }
  if (await admin.comparePassword(recoveryPassword)) {
    throw new RecoveryError("The supplied recovery password is already in use");
  }

  if (!applyChanges) {
    console.log("Recovery checks passed; no password was changed. Re-run with --apply to confirm the one-time recovery.");
    return;
  }

  const passwordHash = await bcrypt.hash(recoveryPassword, 12);
  const result = await User.updateOne(
    {
      _id: admin._id,
      role: "ADMIN",
      active: true,
      passwordHash: admin.passwordHash,
    },
    { $set: { passwordHash, mustChangePassword: true } }
  );
  if (result.modifiedCount !== 1) {
    throw new RecoveryError("Admin credentials changed during recovery; no password update was applied");
  }

  console.log("Admin password recovery completed. Sign in and change the password immediately.");
}

recoverAdminPassword()
  .catch((error) => {
    if (error instanceof RecoveryError) {
      console.error(`Admin password recovery failed: ${error.message}`);
    } else {
      console.error(`Admin password recovery failed (${error.name || "unexpected error"})`);
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    process.env.ADMIN_RECOVERY_PASSWORD = "";
    process.env.ADMIN_RECOVERY_CONFIRM = "";
    if (mongoose.connection.readyState !== 0) {
      try {
        await mongoose.disconnect();
      } catch {
        console.error("Admin recovery database connection could not be closed cleanly");
        process.exitCode = 1;
      }
    }
  });
