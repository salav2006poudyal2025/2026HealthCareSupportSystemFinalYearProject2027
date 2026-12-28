const crypto = require("node:crypto");

module.exports = {
  id: "002-recipient-codes-and-doctor-retention",
  async up({ db }) {
    const profiles = db.collection("patientprofiles");
    const cursor = profiles.find({ recipientAccessCode: { $exists: false } }, { projection: { _id: 1 } });
    let modifiedCount = 0;
    for await (const profile of cursor) {
      for (;;) {
        const code = String(crypto.randomInt(0, 100000000)).padStart(8, "0");
        try {
          const result = await profiles.updateOne(
            { _id: profile._id, recipientAccessCode: { $exists: false } },
            { $set: { recipientAccessCode: code } }
          );
          modifiedCount += result.modifiedCount;
          break;
        } catch (error) {
          if (error.code !== 11000) throw error;
        }
      }
    }
    await profiles.createIndex({ recipientAccessCode: 1 }, { unique: true, sparse: true });
    await db.collection("users").createIndex({ role: 1, active: 1, scheduledDeletionAt: 1 });
    return { modifiedCount };
  },
};
