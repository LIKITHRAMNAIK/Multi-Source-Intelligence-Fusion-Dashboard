# Multi-Source Intelligence Fusion Dashboard

## 📌 Features
- Upload intelligence data (OSINT, HUMINT, IMINT)
- Store data in MongoDB
- Display data on interactive map
- View images and details in popup

## 🛠️ Tech Stack
- Frontend: React, Leaflet
- Backend: Node.js, Express
- Database: MongoDB
- File Upload: Multer

---

## 🚀 Run Backend

```bash
cd backend
npm install
npm start
```

Backend runs at:
`http://localhost:5000`

---

## 🚀 Run Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs at:
`http://localhost:3000`

---

## 📡 API Testing (Postman)

### Upload Data
`POST http://localhost:5000/upload`

Body → form-data:
- lat: 28.61
- lng: 77.23
- type: OSINT
- description: test data
- image: (upload file)

---

### Get Data
`GET http://localhost:5000/data`

---

## 📷 Output
- Markers displayed on map
- Popup shows image + description

