const API_BASE = "/api/students";

// ---- Elements ----
const el = (id) => document.getElementById(id);

const studentForm = el("studentForm");
const formTitle = el("formTitle");
const statusMsg = el("statusMsg");

const studentNumber = el("studentNumber");
const firstName = el("firstName");
const lastName = el("lastName");
const course = el("course");
const yearLevel = el("yearLevel");

const studentsBody = el("studentsBody");
const searchInput = el("searchInput");
const courseFilter = el("courseFilter");
const clearBtn = el("clearBtn");

const submitBtn = el("submitBtn");
const cancelEditBtn = el("cancelEditBtn");

let editingId = null;

// ---- Helpers ----
const setStatus = (msg = "") => {
  if (statusMsg) statusMsg.textContent = msg;
};

const formData = () => ({
  student_number: studentNumber.value.trim(),
  first_name: firstName.value.trim(),
  last_name: lastName.value.trim(),
  course: course.value.trim(),
  year_level: Number(yearLevel.value),
});

const validate = (d) => {
  if (!d.student_number || !d.first_name || !d.last_name || !d.course || !d.year_level) {
    return "Please fill out all fields.";
  }

  if (!Number.isInteger(d.year_level) || d.year_level <= 0) {
    return "Year level must be a positive number.";
  }

  return null;
};

const resetForm = () => {
  editingId = null;
  formTitle.textContent = "Add Student";
  submitBtn.textContent = "Save";
  cancelEditBtn.classList.add("hidden");
  studentForm.reset();
  setStatus("");
};

const formatDate = (ts) => {
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? (ts || "") : d.toLocaleString();
};

// ---- API ----
const api = async (url, options = {}) => {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
};

const getStudents = async () => {
  const kw = searchInput.value.trim();
  const c = courseFilter.value;

  if (kw) {
    const result = await api(`${API_BASE}/search/${encodeURIComponent(kw)}`);
    return result.data;
  }

  const url = c ? `${API_BASE}?course=${encodeURIComponent(c)}` : API_BASE;
  const result = await api(url);
  return result.data;
};

// ---- Render ----
const render = (list) => {
  if (!Array.isArray(list)) {
    studentsBody.innerHTML = `<tr><td colspan="7">Unexpected response. Check API.</td></tr>`;
    return;
  }

  if (list.length === 0) {
    studentsBody.innerHTML = `<tr><td colspan="7">No students found.</td></tr>`;
    return;
  }

  studentsBody.innerHTML = list
    .map(
      (s) => `
      <tr>
        <td>${s.id}</td>
        <td>${s.student_number}</td>
        <td>${s.first_name} ${s.last_name}</td>
        <td>${s.course}</td>
        <td>${s.year_level}</td>
        <td>${formatDate(s.created_at)}</td>
        <td>
          <div class="actions">
            <button class="edit-btn" data-id="${s.id}">Edit</button>
            <button class="delete-btn danger" data-id="${s.id}">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
};

function updateDashboard(list) {
  const totalStudents = el("totalStudents");
  const courseSummary = el("courseSummary");
  const yearSummary = el("yearSummary");

  // If dashboard elements are not in HTML, do nothing
  if (!totalStudents || !courseSummary || !yearSummary) return;

  totalStudents.textContent = Array.isArray(list) ? list.length : 0;

  const courses = { BSIT: 0, BSCS: 0, BSBA: 0, BSIS: 0, BSE: 0 };
  const years = { 1: 0, 2: 0, 3: 0, 4: 0 };

  if (Array.isArray(list)) {
    list.forEach((s) => {
      if (courses[s.course] !== undefined) courses[s.course]++;
      if (years[s.year_level] !== undefined) years[s.year_level]++;
    });
  }

  courseSummary.innerHTML = `
    <p>BSIT <span>${courses.BSIT}</span></p>
    <p>BSCS <span>${courses.BSCS}</span></p>
    <p>BSBA <span>${courses.BSBA}</span></p>
    <p>BSIS <span>${courses.BSIS}</span></p>
    <p>BSE <span>${courses.BSE}</span></p>
  `;

  yearSummary.innerHTML = `
    <p>1st Year <span>${years[1]}</span></p>
    <p>2nd Year <span>${years[2]}</span></p>
    <p>3rd Year <span>${years[3]}</span></p>
    <p>4th Year <span>${years[4]}</span></p>
  `;
}

const refreshTable = async () => {
  try {
    const list = await getStudents();
    render(list);
    updateDashboard(list);
  } catch (err) {
    console.error(err);
    studentsBody.innerHTML = `<tr><td colspan="7">Failed to load data.</td></tr>`;
    updateDashboard([]);
  }
};

// ---- Events ----
studentForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = formData();
  const err = validate(payload);
  if (err) return setStatus(err);

  setStatus(editingId ? "Updating..." : "Saving...");

  try {
    const url = editingId ? `${API_BASE}/${editingId}` : API_BASE;
    const method = editingId ? "PUT" : "POST";

    const result = await api(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!result.ok) {
      return setStatus(result.data?.error || result.data?.message || `Request failed (${result.status})`);
    }

    resetForm();
    setStatus(editingId ? "Updated successfully." : "Saved successfully.");
    await refreshTable();
  } catch (error) {
    console.error(error);
    setStatus("Something went wrong.");
  }
});

studentsBody.addEventListener("click", async (e) => {
  const editBtn = e.target.closest(".edit-btn");
  const delBtn = e.target.closest(".delete-btn");

  // Edit
  if (editBtn) {
    const row = editBtn.closest("tr").querySelectorAll("td");
    editingId = editBtn.dataset.id;

    formTitle.textContent = `Edit Student (ID: ${editingId})`;
    submitBtn.textContent = "Update";
    cancelEditBtn.classList.remove("hidden");

    studentNumber.value = row[1].textContent.trim();

    const fullName = row[2].textContent.trim().split(" ");
    firstName.value = fullName.shift() || "";
    lastName.value = fullName.join(" ") || "";

    course.value = row[3].textContent.trim();
    yearLevel.value = row[4].textContent.trim();

    setStatus("Editing mode. Update then click Update.");
    return;
  }

  // Delete
  if (delBtn) {
    const id = delBtn.dataset.id;
    if (!confirm("Delete this student record?")) return;

    try {
      setStatus("Deleting...");
      const result = await api(`${API_BASE}/${id}`, { method: "DELETE" });

      if (!result.ok) {
        return setStatus(result.data?.error || result.data?.message || `Delete failed (${result.status})`);
      }

      setStatus("Deleted successfully.");
      await refreshTable();
    } catch (error) {
      console.error(error);
      setStatus("Delete failed.");
    }
  }
});

cancelEditBtn.addEventListener("click", resetForm);

// Search (small delay)
let t = null;
searchInput.addEventListener("input", () => {
  clearTimeout(t);
  t = setTimeout(refreshTable, 250);
});

// Filter change
courseFilter.addEventListener("change", refreshTable);

// Clear
clearBtn.addEventListener("click", async () => {
  searchInput.value = "";
  courseFilter.value = "";
  resetForm();
  await refreshTable();
});

// Initial
refreshTable();