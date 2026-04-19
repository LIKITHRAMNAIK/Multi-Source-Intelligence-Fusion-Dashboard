import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "./App.css";
import { getTypeColor, markerIconForType } from "./leafletIcons";

const API_BASE = "https://multi-source-intelligence-fusion-oi5k.onrender.com";

function Modal({ open, title, onClose, children }) {
  if (!open) return null;
  return (
    <div
      className="modalOverlay"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Details"}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modalCard">
        <button className="modalClose" onClick={onClose} aria-label="Close">
          ×
        </button>
        {children}
      </div>
    </div>
  );
}

function App() {
  const defaultCenter = useMemo(() => [28.61, 77.23], []);

  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [selectedPoint, setSelectedPoint] = useState(null);

  const [lat, setLat] = useState("28.61");
  const [lng, setLng] = useState("77.23");
  const [type, setType] = useState("OSINT");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkSuccess, setBulkSuccess] = useState("");
  const [bulkError, setBulkError] = useState("");

  async function loadData() {
    try {
      setFetchError("");
      setLoading(true);
      const res = await axios.get(`${API_BASE}/data`);
      setPoints(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setFetchError(err?.response?.data?.error || err?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setUploadError("");

    if (!lat || !lng || !type || !description || !imageFile) {
      setUploadError("Please fill all fields and choose an image.");
      return;
    }

    const form = new FormData();
    form.append("lat", lat);
    form.append("lng", lng);
    form.append("type", type);
    form.append("description", description);
    form.append("image", imageFile);

    try {
      setUploading(true);
      await axios.post(`${API_BASE}/upload`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setDescription("");
      setImageFile(null);
      await loadData();
    } catch (err) {
      setUploadError(err?.response?.data?.error || err?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function onBulkSubmit(e) {
    e.preventDefault();
    setBulkError("");
    setBulkSuccess("");

    if (!bulkFile) {
      setBulkError("Please choose a CSV or JSON file.");
      return;
    }

    const form = new FormData();
    form.append("file", bulkFile);

    try {
      setBulkUploading(true);
      const res = await axios.post(`${API_BASE}/upload-bulk`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const count = res?.data?.count;
      setBulkSuccess(`Bulk upload successful: ${count} records added.`);
      setBulkFile(null);
      await loadData();
    } catch (err) {
      setBulkError(err?.response?.data?.error || err?.message || "Bulk upload failed");
    } finally {
      setBulkUploading(false);
    }
  }

  return (
    <div className="appShell">
      <div className="panel">
        <div className="title">
          <h1>Multi-Source Intelligence Fusion Dashboard</h1>
          <div className="status">
            {loading ? "Loading…" : `${points.length} markers`}
          </div>
        </div>

        <form onSubmit={onSubmit}>
          <div className="row">
            <label>
              Latitude
              <input
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 28.61"
              />
            </label>
            <label>
              Longitude
              <input
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 77.23"
              />
            </label>
          </div>

          <div className="row" style={{ marginTop: 10 }}>
            <label>
              Type
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="OSINT">OSINT</option>
                <option value="HUMINT">HUMINT</option>
                <option value="IMINT">IMINT</option>
              </select>
            </label>
            <label>
              Image
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <label style={{ marginTop: 10 }}>
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this point about?"
            />
          </label>

          <div className="actions">
            <button disabled={uploading}>
              {uploading ? "Uploading…" : "Upload"}
            </button>
            <button
              className="btnSecondary"
              type="button"
              onClick={loadData}
              disabled={loading || uploading}
            >
              Refresh
            </button>
          </div>

          <div className="hint">
            Tip: IMINT/HUMINT/OSINT markers are color-coded.
          </div>

          {fetchError ? <div className="error">Load error: {fetchError}</div> : null}
          {uploadError ? <div className="error">Upload error: {uploadError}</div> : null}
        </form>

        <div className="divider" />

        <div className="sectionTitle">Bulk Upload (CSV/JSON)</div>
        <form onSubmit={onBulkSubmit}>
          <label>
            File
            <input
              type="file"
              accept=".csv,.json"
              onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
            />
          </label>

          <div className="actions">
            <button disabled={bulkUploading}>
              {bulkUploading ? "Uploading…" : "Upload File"}
            </button>
            <button
              className="btnSecondary"
              type="button"
              onClick={() => {
                setBulkFile(null);
                setBulkError("");
                setBulkSuccess("");
              }}
              disabled={bulkUploading}
            >
              Clear
            </button>
          </div>

          {bulkSuccess ? <div className="success">{bulkSuccess}</div> : null}
          {bulkError ? <div className="error">{bulkError}</div> : null}
        </form>
      </div>

      <div className="mapWrap">
        <MapContainer center={defaultCenter} zoom={11} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {points.map((p) => {
            const position = [p.lat, p.lng];
            const color = getTypeColor(p.type);
            return (
              <Marker
                key={p._id}
                position={position}
                icon={markerIconForType(p.type)}
              >
                <Popup>
                  <div className="popupCompact">
                    <div className="pill" style={{ marginBottom: 10 }}>
                      <span className="pillDot" style={{ background: color }} />
                      {p.type}
                    </div>

                    <button
                      type="button"
                      className="thumbBtn"
                      onClick={() => setSelectedPoint(p)}
                      title="View details"
                    >
                      {p.image ? (
                        <img
                          className="thumbImg"
                          src={`${API_BASE}/uploads/${p.image}`}
                          alt={`${p.type} thumbnail`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="thumbPlaceholder">No image</div>
                      )}
                    </button>

                    <button
                      type="button"
                      className="viewMoreBtn"
                      onClick={() => setSelectedPoint(p)}
                    >
                      View More
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      <Modal
        open={!!selectedPoint}
        title="Marker details"
        onClose={() => setSelectedPoint(null)}
      >
        {selectedPoint ? (
          <div className="modalContent">
            <div className="modalHeader">
              <div className="pill" style={{ margin: 0 }}>
                <span
                  className="pillDot"
                  style={{ background: getTypeColor(selectedPoint.type) }}
                />
                {selectedPoint.type}
              </div>
            </div>

            {selectedPoint.image ? (
              <img
                className="modalImg"
                src={`${API_BASE}/uploads/${selectedPoint.image}`}
                alt={selectedPoint.type}
              />
            ) : (
              <div className="modalNoImg">No image provided.</div>
            )}

            <div className="modalDesc">{selectedPoint.description}</div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default App;
