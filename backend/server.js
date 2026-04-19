require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const csv = require("csv-parser");

const Data = require("./models/Data");

const PORT = 5000;

const app = express();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = ext && ext.length <= 10 ? ext : "";
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
  },
});

const upload = multer({ storage });
const bulkUpload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (ext === ".csv" || ext === ".json") return cb(null, true);
    return cb(new Error("Only .csv and .json files are allowed"));
  },
});

const ALLOWED_TYPES = new Set(["OSINT", "HUMINT", "IMINT"]);

function toValidDoc(raw, indexLabel) {
  const lat = Number(raw?.lat);
  const lng = Number(raw?.lng);
  const type = String(raw?.type || "").toUpperCase().trim();
  const description = String(raw?.description || "").trim();
  const image = raw?.image ? String(raw.image).trim() : "";

  const ok =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    ALLOWED_TYPES.has(type) &&
    description.length > 0;

  if (!ok) {
    console.warn("Skipping invalid row:", indexLabel, raw);
    return null;
  }

  return { lat, lng, type, description, image };
}

function safeUnlink(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {});
}

app.post("/upload", upload.single("image"), async (req, res) => {
  try {
    const { lat, lng, type, description } = req.body;
    const image = req.file?.filename;

    if (!lat || !lng || !type || !description || !image) {
      return res.status(400).json({ error: "Missing required fields." });
    }

    const doc = await Data.create({
      lat: Number(lat),
      lng: Number(lng),
      type,
      description,
      image,
    });

    return res.status(201).json(doc);
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Server error" });
  }
});

app.post("/upload-bulk", bulkUpload.single("file"), async (req, res) => {
  const filePath = req.file?.path;
  try {
    if (!req.file) return res.status(400).json({ error: "File is required." });

    const ext = path.extname(req.file.originalname || "").toLowerCase();
    let docs = [];

    if (ext === ".json") {
      const text = fs.readFileSync(filePath, "utf8");
      let arr;
      try {
        arr = JSON.parse(text);
      } catch {
        return res.status(400).json({ error: "Invalid JSON file." });
      }
      if (!Array.isArray(arr)) {
        return res.status(400).json({ error: "JSON must be an array of objects." });
      }
      docs = arr
        .map((r, i) => toValidDoc(r, `json[${i}]`))
        .filter(Boolean);
    } else if (ext === ".csv") {
      docs = await new Promise((resolve, reject) => {
        const out = [];
        fs.createReadStream(filePath)
          .pipe(
            csv({
              headers: ["lat", "lng", "type", "description", "image"],
              skipLines: 0,
              strict: false,
            })
          )
          .on("data", (row) => {
            // handle optional header row
            if (
              String(row.lat || "").trim().toLowerCase() === "lat" &&
              String(row.lng || "").trim().toLowerCase() === "lng"
            ) {
              return;
            }
            const doc = toValidDoc(row, `csv_row_${out.length + 1}`);
            if (doc) out.push(doc);
          })
          .on("error", reject)
          .on("end", () => resolve(out));
      });
    } else {
      return res.status(400).json({ error: "Invalid file format." });
    }

    if (docs.length === 0) {
      return res.status(400).json({ error: "No valid records found in file." });
    }

    const inserted = await Data.insertMany(docs, { ordered: false });
    return res.json({ message: "Bulk upload successful", count: inserted.length });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Server error" });
  } finally {
    safeUnlink(filePath);
  }
});

app.get("/data", async (_req, res) => {
  try {
    const all = await Data.find().sort({ createdAt: -1 });
    return res.json(all);
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Server error" });
  }
});

async function start() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("Missing MONGO_URI env var.");
    process.exit(1);
  }

  await mongoose.connect(uri);
  app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});

