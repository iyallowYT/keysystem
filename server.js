import express from "express";
import crypto from "crypto";
import { MongoClient } from "mongodb";

const app = express();
app.use(express.json());

const MONGO_URI = "YOUR_MONGODB_ATLAS_URI_HERE";
const client = new MongoClient(MONGO_URI);
await client.connect();
const db = client.db("keySystem");
const validKeys = db.collection("validKeys");
const usedKeys = db.collection("usedKeys");

// --- Utility function ---
function sha256(str) {
  return crypto.createHash("sha256").update(str, "utf8").digest("hex");
}

// --- Endpoint ---
app.post("/unlock", async (req, res) => {
  try {
    const key = (req.body.key || "").trim();
    const hash = sha256(key);

    const doc = await validKeys.findOne({ hash });
    if (!doc) {
      return res.status(403).json({ ok: false, message: "Invalid key" });
    }

    // Move key to usedKeys
    await usedKeys.insertOne({ ...doc, usedAt: new Date() });
    await validKeys.deleteOne({ _id: doc._id });

    console.log("✅ Key used and moved:", hash);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/", (req, res) => {
  res.send("Key server is running!");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
