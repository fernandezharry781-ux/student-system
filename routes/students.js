const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Helper: validate required fields for add/update
function validateStudent(body) {
  const { student_number, first_name, last_name, course, year_level } = body;
  if (!student_number || !first_name || !last_name || !course || !year_level) {
    return "student_number, first_name, last_name, course, year_level are required.";
  }
  if (String(student_number).trim().length === 0) return "student_number is required.";
  if (String(first_name).trim().length === 0) return "first_name is required.";
  if (String(last_name).trim().length === 0) return "last_name is required.";
  if (String(course).trim().length === 0) return "course is required.";

  const yl = Number(year_level);
  if (!Number.isInteger(yl) || yl <= 0) return "year_level must be a positive integer.";

  return null;
}

/**
 * GET /api/students
 * Get all students (supports optional filter by course via query: ?course=BSIT)
 */
router.get("/", (req, res) => {
  const { course } = req.query;

  let sql = "SELECT * FROM students";
  const params = [];

  if (course) {
    sql += " WHERE course = ?";
    params.push(course);
  }

  sql += " ORDER BY last_name ASC";

  db.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ error: "Database error", details: err.message });
    res.status(200).json(results);
  });
});

/**
 * GET /api/students/:id
 * Get single student by ID
 */
router.get("/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT * FROM students WHERE id = ?", [id], (err, results) => {
    if (err) return res.status(500).json({ error: "Database error", details: err.message });
    if (results.length === 0) return res.status(404).json({ error: "Student not found" });
    res.status(200).json(results[0]);
  });
});

/**
 * POST /api/students
 * Add student record
 */
router.post("/", (req, res) => {
  const validationError = validateStudent(req.body);
  if (validationError) return res.status(400).json({ error: validationError });

  const { student_number, first_name, last_name, course, year_level } = req.body;

  const sql =
    "INSERT INTO students (student_number, first_name, last_name, course, year_level) VALUES (?, ?, ?, ?, ?)";

  db.query(sql, [student_number, first_name, last_name, course, year_level], (err, result) => {
    if (err) {
      // Duplicate student_number
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ error: "student_number already exists." });
      }
      return res.status(500).json({ error: "Database error", details: err.message });
    }

    res.status(201).json({
      message: "Student added successfully",
      id: result.insertId,
    });
  });
});

/**
 * PUT /api/students/:id
 * Update student record
 */
router.put("/:id", (req, res) => {
  const { id } = req.params;

  const validationError = validateStudent(req.body);
  if (validationError) return res.status(400).json({ error: validationError });

  const { student_number, first_name, last_name, course, year_level } = req.body;

  const sql =
    "UPDATE students SET student_number=?, first_name=?, last_name=?, course=?, year_level=? WHERE id=?";

  db.query(sql, [student_number, first_name, last_name, course, year_level, id], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ error: "student_number already exists." });
      }
      return res.status(500).json({ error: "Database error", details: err.message });
    }

    if (result.affectedRows === 0) return res.status(404).json({ error: "Student not found" });

    res.status(200).json({ message: "Student updated successfully" });
  });
});

/**
 * DELETE /api/students/:id
 * Delete student record
 */
router.delete("/:id", (req, res) => {
  const { id } = req.params;

  db.query("DELETE FROM students WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: "Database error", details: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ error: "Student not found" });

    res.status(200).json({ message: "Student deleted successfully" });
  });
});

/**
 * GET /api/students/search/:keyword
 * Search by keyword (name fields) using LIKE
 */
router.get("/search/:keyword", (req, res) => {
  const { keyword } = req.params;
  const like = `%${keyword}%`;

  const sql =
    "SELECT * FROM students WHERE first_name LIKE ? OR last_name LIKE ? ORDER BY last_name ASC";

  db.query(sql, [like, like], (err, results) => {
    if (err) return res.status(500).json({ error: "Database error", details: err.message });
    res.status(200).json(results);
  });
});

module.exports = router;