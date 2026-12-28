require("dotenv").config();
const mongoose = require("mongoose");
const migrations = [require("../migrations/001-session-version"), require("../migrations/002-recipient-codes-and-doctor-retention")];

async function run() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required to run database migrations");
  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const collection = mongoose.connection.collection("schema_migrations");
    for (const migration of migrations) {
      const alreadyApplied = await collection.findOne({ _id: migration.id });
      if (alreadyApplied) {
        console.log(`SKIP ${migration.id}`);
        continue;
      }
      const result = await migration.up({ db: mongoose.connection.db });
      await collection.insertOne({ _id: migration.id, appliedAt: new Date() });
      console.log(`APPLIED ${migration.id} (${result.modifiedCount} records updated)`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  const message = String(error?.message || "Unknown migration error")
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[REDACTED_MONGODB_URI]")
    .split(process.env.MONGODB_URI || "\u0000").join("[REDACTED_MONGODB_URI]");
  console.error(`Migration failed: ${message}`);
  process.exitCode = 1;
});
