async function up({ db }) {
  return db.collection("users").updateMany(
    { sessionVersion: { $exists: false } },
    { $set: { sessionVersion: 0 } }
  );
}

module.exports = { id: "001-session-version", up };
