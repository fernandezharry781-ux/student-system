const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// routes
const studentRoutes = require("./routes/students");
app.use("/api/students", studentRoutes);

app.get("/", (req, res) => {
  res.send("Student Management API is running.");
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});