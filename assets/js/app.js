"use strict";

const STORAGE_KEY = "studentManagementData";

const elements = {};
let students = [];
let editingStudentId = null;
let pendingConfirmAction = null;
let lastFocusedElement = null;

function initializeApp() {
  cacheElements();
  loadStudents();
  setDefaultFormValues();
  bindEvents();
  setCurrentDate();
  renderAll();
}

function cacheElements() {
  elements.sidebar = document.getElementById("sidebar");
  elements.sidebarOverlay = document.getElementById("sidebarOverlay");
  elements.menuButton = document.getElementById("menuButton");
  elements.pageTitle = document.getElementById("pageTitle");
  elements.pageSubtitle = document.getElementById("pageSubtitle");
  elements.currentDate = document.getElementById("currentDate");
  elements.studentForm = document.getElementById("studentForm");
  elements.submitStudentButton = document.getElementById("submitStudentButton");
  elements.cancelEditButton = document.getElementById("cancelEditButton");
  elements.resetFormButton = document.getElementById("resetFormButton");
  elements.formHeading = document.getElementById("formHeading");
  elements.formDescription = document.getElementById("formDescription");
  elements.tableBody = document.getElementById("studentsTableBody");
  elements.tableWrapper = document.getElementById("tableWrapper");
  elements.emptyState = document.getElementById("emptyState");
  elements.emptyStateTitle = document.getElementById("emptyStateTitle");
  elements.emptyStateMessage = document.getElementById("emptyStateMessage");
  elements.directoryCount = document.getElementById("directoryCount");
  elements.searchInput = document.getElementById("searchInput");
  elements.departmentFilter = document.getElementById("departmentFilter");
  elements.statusFilter = document.getElementById("statusFilter");
  elements.detailsModal = document.getElementById("detailsModal");
  elements.confirmModal = document.getElementById("confirmModal");
  elements.confirmModalMessage = document.getElementById("confirmModalMessage");
  elements.confirmActionButton = document.getElementById("confirmActionButton");
  elements.studentDetails = document.getElementById("studentDetails");
  elements.toastRegion = document.getElementById("toastRegion");
  elements.recentRegistrations = document.getElementById("recentRegistrations");
}

function bindEvents() {
  document.querySelectorAll(".nav-item[data-section]").forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });

  elements.menuButton.addEventListener("click", toggleMobileSidebar);
  elements.sidebarOverlay.addEventListener("click", closeMobileSidebar);

  ["headerRegisterButton", "quickRegisterButton", "directoryAddButton", "emptyRegisterButton"].forEach((id) => {
    document.getElementById(id).addEventListener("click", () => openRegistrationForm());
  });
  document.getElementById("quickDirectoryButton").addEventListener("click", () => showSection("students"));

  elements.studentForm.addEventListener("submit", handleFormSubmit);
  elements.resetFormButton.addEventListener("click", resetForm);
  elements.cancelEditButton.addEventListener("click", resetForm);

  elements.searchInput.addEventListener("input", renderStudents);
  elements.departmentFilter.addEventListener("change", renderStudents);
  elements.statusFilter.addEventListener("change", renderStudents);
  document.getElementById("clearFiltersButton").addEventListener("click", clearFilters);

  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => closeModal(button.dataset.closeModal));
  });
  elements.detailsModal.addEventListener("click", (event) => {
    if (event.target === elements.detailsModal) closeModal("detailsModal");
  });
  elements.confirmModal.addEventListener("click", (event) => {
    if (event.target === elements.confirmModal) closeModal("confirmModal");
  });

  document.getElementById("cancelConfirmButton").addEventListener("click", () => closeModal("confirmModal"));
  elements.confirmActionButton.addEventListener("click", () => {
    if (typeof pendingConfirmAction === "function") pendingConfirmAction();
  });
  document.getElementById("clearDataButton").addEventListener("click", confirmClearAllData);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!elements.detailsModal.hidden) closeModal("detailsModal");
      if (!elements.confirmModal.hidden) closeModal("confirmModal");
    }
  });

  ["fullName", "email", "phone", "gender", "department", "registrationDate", "status"].forEach((id) => {
    document.getElementById(id).addEventListener("input", () => clearFieldError(id));
    document.getElementById(id).addEventListener("change", () => clearFieldError(id));
  });
}

function setCurrentDate() {
  const now = new Date();
  elements.currentDate.textContent = now.toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function setDefaultFormValues() {
  document.getElementById("studentId").value = generateStudentId();
  document.getElementById("registrationDate").value = getTodayString();
  document.getElementById("status").value = "Active";
}

function getTodayString() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60 * 1000).toISOString().split("T")[0];
}

function loadStudents() {
  try {
    const storedValue = localStorage.getItem(STORAGE_KEY);
    if (!storedValue) {
      students = [];
      return;
    }
    const parsedValue = JSON.parse(storedValue);
    if (!Array.isArray(parsedValue)) throw new Error("Stored data is not an array.");

    const uniqueRecords = [];
    const usedIds = new Set();
    const usedEmails = new Set();
    const validStatuses = new Set(["Active", "Inactive"]);
    const validGenders = new Set(["Male", "Female", "Prefer not to say"]);
    const validDepartments = new Set([
      "Computer Science",
      "Information Technology",
      "Software Engineering",
      "Accounting",
      "Management",
      "Business Administration",
      "Other"
    ]);
    parsedValue.forEach((record) => {
      if (
        record &&
        typeof record === "object" &&
        typeof record.id === "string" &&
        typeof record.fullName === "string" &&
        typeof record.email === "string" &&
        typeof record.phone === "string" &&
        validGenders.has(record.gender) &&
        validDepartments.has(record.department) &&
        typeof record.registrationDate === "string" &&
        validStatuses.has(record.status)
      ) {
        const normalizedEmail = record.email.trim().toLowerCase();
        if (!usedIds.has(record.id) && !usedEmails.has(normalizedEmail)) {
          usedIds.add(record.id);
          usedEmails.add(normalizedEmail);
          uniqueRecords.push(record);
        }
      }
    });
    students = uniqueRecords;

    if (uniqueRecords.length !== parsedValue.length) {
      saveStudents();
      showNotification("warning", "Data cleaned", "Invalid or duplicate stored records were removed.");
    }
  } catch (error) {
    console.error("Unable to load student data:", error);
    students = [];
    showNotification("error", "Storage reset", "Malformed saved data was replaced with an empty list.");
  }
}

function saveStudents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  } catch (error) {
    console.error("Unable to save student data:", error);
    showNotification("error", "Save failed", "Browser storage could not save the changes.");
  }
}

function generateStudentId() {
  const year = new Date().getFullYear();
  const existingIds = new Set(students.map((student) => student.id));
  let nextNumber = 1;

  students.forEach((student) => {
    const match = /^STU-\d+-(\d+)$/.exec(student.id);
    if (match) nextNumber = Math.max(nextNumber, Number(match[1]) + 1);
  });

  let candidate = `STU-${year}-${String(nextNumber).padStart(4, "0")}`;
  while (existingIds.has(candidate)) {
    nextNumber += 1;
    candidate = `STU-${year}-${String(nextNumber).padStart(4, "0")}`;
  }
  return candidate;
}

function handleFormSubmit(event) {
  event.preventDefault();
  if (!validateStudentForm()) {
    showNotification("error", "Please check the form", "Resolve the highlighted fields and try again.");
    return;
  }

  const student = collectFormStudent();
  if (editingStudentId) {
    updateStudent(editingStudentId, student);
  } else {
    addStudent(student);
  }
}

function collectFormStudent() {
  return {
    id: document.getElementById("studentId").value,
    fullName: document.getElementById("fullName").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    gender: document.getElementById("gender").value,
    department: document.getElementById("department").value,
    registrationDate: document.getElementById("registrationDate").value,
    status: document.getElementById("status").value
  };
}

function validateStudentForm() {
  clearAllFieldErrors();
  const student = collectFormStudent();
  let isValid = true;

  if (!student.fullName) {
    setFieldError("fullName", "Full name is required.");
    isValid = false;
  } else if (student.fullName.length < 2) {
    setFieldError("fullName", "Enter at least 2 characters.");
    isValid = false;
  }

  if (!student.email) {
    setFieldError("email", "Email address is required.");
    isValid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
    setFieldError("email", "Enter a valid email address.");
    isValid = false;
  } else {
    const normalizedEmail = student.email.toLowerCase();
    const duplicate = students.find((record) =>
      record.email.trim().toLowerCase() === normalizedEmail &&
      record.id !== editingStudentId
    );
    if (duplicate) {
      setFieldError("email", "This email address is already registered.");
      isValid = false;
    }
  }

  if (!student.phone) {
    setFieldError("phone", "Phone number is required.");
    isValid = false;
  } else if (!/^[+]?[\d\s()-]{7,20}$/.test(student.phone)) {
    setFieldError("phone", "Enter a valid phone number.");
    isValid = false;
  }

  if (!student.gender) {
    setFieldError("gender", "Select a gender.");
    isValid = false;
  }
  if (!student.department) {
    setFieldError("department", "Select a department.");
    isValid = false;
  }
  if (!student.registrationDate) {
    setFieldError("registrationDate", "Registration date is required.");
    isValid = false;
  } else {
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    const parsedDate = new Date(`${student.registrationDate}T00:00:00`);
    if (!datePattern.test(student.registrationDate) || Number.isNaN(parsedDate.getTime())) {
      setFieldError("registrationDate", "Enter a valid registration date.");
      isValid = false;
    }
  }
  if (!student.status) {
    setFieldError("status", "Select a student status.");
    isValid = false;
  }

  return isValid;
}

function setFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  const error = document.getElementById(`${fieldId}Error`);
  field.classList.add("invalid");
  field.setAttribute("aria-invalid", "true");
  if (error) error.textContent = message;
}

function clearFieldError(fieldId) {
  const field = document.getElementById(fieldId);
  const error = document.getElementById(`${fieldId}Error`);
  field.classList.remove("invalid");
  field.removeAttribute("aria-invalid");
  if (error) error.textContent = "";
}

function clearAllFieldErrors() {
  ["fullName", "email", "phone", "gender", "department", "registrationDate", "status"].forEach(clearFieldError);
}

function addStudent(student) {
  students.push(student);
  saveStudents();
  resetForm();
  renderAll();
  showNotification("success", "Student registered", `${student.fullName} was added successfully.`);
  showSection("students");
}

function updateStudent(studentId, updatedStudent) {
  const index = students.findIndex((student) => student.id === studentId);
  if (index === -1) {
    showNotification("error", "Student not found", "The selected record could not be updated.");
    return;
  }
  updatedStudent.id = studentId;
  students[index] = updatedStudent;
  saveStudents();
  resetForm();
  renderAll();
  showNotification("success", "Student updated", `${updatedStudent.fullName} was updated successfully.`);
  showSection("students");
}

function deleteStudent(studentId) {
  const student = students.find((record) => record.id === studentId);
  students = students.filter((record) => record.id !== studentId);
  saveStudents();
  renderAll();
  closeModal("confirmModal");
  showNotification("success", "Student deleted", `${student ? student.fullName : "The student"} was removed.`);
}

function resetForm() {
  editingStudentId = null;
  elements.studentForm.reset();
  clearAllFieldErrors();
  elements.formHeading.textContent = "Register Student";
  elements.formDescription.textContent = "Enter the student’s information below";
  elements.submitStudentButton.textContent = "Register Student";
  elements.cancelEditButton.hidden = true;
  setDefaultFormValues();
}

function openRegistrationForm(studentId) {
  if (studentId) {
    editStudent(studentId);
  } else {
    resetForm();
    showSection("register");
  }
}

function editStudent(studentId) {
  const student = students.find((record) => record.id === studentId);
  if (!student) {
    showNotification("error", "Student not found", "The selected record could not be opened.");
    return;
  }
  editingStudentId = studentId;
  document.getElementById("studentId").value = student.id;
  document.getElementById("fullName").value = student.fullName;
  document.getElementById("email").value = student.email;
  document.getElementById("phone").value = student.phone;
  document.getElementById("gender").value = student.gender;
  document.getElementById("department").value = student.department;
  document.getElementById("registrationDate").value = student.registrationDate;
  document.getElementById("status").value = student.status;
  clearAllFieldErrors();
  elements.formHeading.textContent = "Edit Student";
  elements.formDescription.textContent = `Update the information for ${student.fullName}`;
  elements.submitStudentButton.textContent = "Save Changes";
  elements.cancelEditButton.hidden = false;
  showSection("register");
  document.getElementById("fullName").focus();
}

function renderAll() {
  renderDashboardStatistics();
  renderStudents();
  renderRecentRegistrations();
}

function renderDashboardStatistics() {
  const departments = new Set(
    students.map((student) => student.department).filter((department) => department)
  );
  const now = new Date();
  const newRegistrations = students.filter((student) => {
    if (!student.registrationDate) return false;
    const date = new Date(`${student.registrationDate}T00:00:00`);
    return !Number.isNaN(date.getTime()) &&
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth();
  }).length;
  const activeStudents = students.filter((student) => student.status === "Active").length;

  document.getElementById("totalStudentsStat").textContent = String(students.length);
  document.getElementById("departmentsStat").textContent = String(departments.size);
  document.getElementById("newRegistrationsStat").textContent = String(newRegistrations);
  document.getElementById("activeStudentsStat").textContent = String(activeStudents);
}

function searchStudents() {
  const term = elements.searchInput.value.trim().toLowerCase();
  return students.filter((student) => {
    return !term ||
      student.fullName.toLowerCase().includes(term) ||
      student.email.toLowerCase().includes(term) ||
      student.id.toLowerCase().includes(term);
  });
}

function filterStudents() {
  const department = elements.departmentFilter.value;
  const status = elements.statusFilter.value;
  return searchStudents().filter((student) => {
    const departmentMatches = !department || student.department === department;
    const statusMatches = !status || student.status === status;
    return departmentMatches && statusMatches;
  });
}

function renderStudents() {
  const filteredStudents = filterStudents();
  elements.tableBody.replaceChildren();

  if (filteredStudents.length === 0) {
    elements.tableWrapper.hidden = true;
    elements.emptyState.hidden = false;
    if (students.length === 0) {
      elements.emptyStateTitle.textContent = "No students yet";
      elements.emptyStateMessage.textContent = "Register your first student to start building the directory.";
      document.getElementById("emptyRegisterButton").hidden = false;
    } else {
      elements.emptyStateTitle.textContent = "No matching students";
      elements.emptyStateMessage.textContent = "Try changing or clearing your search and filters.";
      document.getElementById("emptyRegisterButton").hidden = true;
    }
  } else {
    elements.tableWrapper.hidden = false;
    elements.emptyState.hidden = true;
  }

  filteredStudents.forEach((student) => {
    const row = document.createElement("tr");

    const idCell = document.createElement("td");
    idCell.textContent = student.id;
    row.appendChild(idCell);

    const nameCell = document.createElement("td");
    nameCell.className = "student-name";
    nameCell.textContent = student.fullName;
    row.appendChild(nameCell);

    ["email", "phone", "department", "gender", "registrationDate"].forEach((field) => {
      const cell = document.createElement("td");
      cell.textContent = student[field] || "—";
      row.appendChild(cell);
    });

    const statusCell = document.createElement("td");
    const statusBadge = document.createElement("span");
    statusBadge.className = `status-badge ${student.status.toLowerCase()}`;
    statusBadge.textContent = student.status;
    statusCell.appendChild(statusBadge);
    row.appendChild(statusCell);

    const actionsCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "row-actions";
    actions.appendChild(createActionButton("view", "View student details", "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5S21.27 16.39 23 12c-1.73-4.39-6-7.5-11-7.5ZM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z", () => viewStudentDetails(student.id)));
    actions.appendChild(createActionButton("edit", "Edit student", "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z", () => editStudent(student.id)));
    actions.appendChild(createActionButton("delete", "Delete student", "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z", () => confirmDeleteStudent(student.id)));
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);

    elements.tableBody.appendChild(row);
  });

  const countLabel = filteredStudents.length === 1 ? "1 registered student" : `${filteredStudents.length} registered students`;
  elements.directoryCount.textContent =
    filteredStudents.length === students.length ? countLabel : `${filteredStudents.length} of ${students.length} students`;
}

function createActionButton(type, label, pathData, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `action-button ${type}`;
  button.setAttribute("aria-label", label);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", pathData);
  svg.appendChild(path);
  button.appendChild(svg);
  button.addEventListener("click", action);
  return button;
}

function clearFilters() {
  elements.searchInput.value = "";
  elements.departmentFilter.value = "";
  elements.statusFilter.value = "";
  renderStudents();
  elements.searchInput.focus();
}

function renderRecentRegistrations() {
  elements.recentRegistrations.replaceChildren();
  const recent = [...students]
    .sort((a, b) => (b.registrationDate || "").localeCompare(a.registrationDate || ""))
    .slice(0, 4);

  if (recent.length === 0) {
    const empty = document.createElement("div");
    empty.className = "recent-empty";
    empty.textContent = "No recent registrations";
    elements.recentRegistrations.appendChild(empty);
    return;
  }

  recent.forEach((student) => {
    const item = document.createElement("div");
    item.className = "recent-item";

    const avatar = document.createElement("div");
    avatar.className = "recent-avatar";
    avatar.textContent = getInitials(student.fullName);

    const identity = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = student.fullName;
    const department = document.createElement("small");
    department.textContent = student.department;
    identity.append(name, department);

    const date = document.createElement("time");
    date.textContent = formatDate(student.registrationDate);

    item.append(avatar, identity, date);
    elements.recentRegistrations.appendChild(item);
  });
}

function getInitials(fullName) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpper)
    .join("");
}

function formatDate(dateString) {
  if (!dateString) return "No date";
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function viewStudentDetails(studentId) {
  const student = students.find((record) => record.id === studentId);
  if (!student) return;
  elements.studentDetails.replaceChildren();

  const grid = document.createElement("div");
  grid.className = "details-grid";
  const details = [
    ["Student ID", student.id],
    ["Full Name", student.fullName],
    ["Email Address", student.email],
    ["Phone Number", student.phone],
    ["Gender", student.gender],
    ["Department", student.department],
    ["Registration Date", formatDate(student.registrationDate)],
    ["Student Status", student.status]
  ];
  details.forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "detail-item";
    const labelElement = document.createElement("span");
    labelElement.textContent = label;
    const valueElement = document.createElement("strong");
    valueElement.textContent = value || "—";
    item.append(labelElement, valueElement);
    grid.appendChild(item);
  });
  elements.studentDetails.appendChild(grid);
  openModal("detailsModal");
}

function confirmDeleteStudent(studentId) {
  const student = students.find((record) => record.id === studentId);
  if (!student) return;
  elements.confirmModalMessage.textContent =
    `Delete ${student.fullName} (${student.id})? This action is permanent for this local demonstration.`;
  elements.confirmActionButton.textContent = "Delete Student";
  pendingConfirmAction = () => deleteStudent(studentId);
  openModal("confirmModal");
}

function confirmClearAllData() {
  if (students.length === 0) {
    showNotification("warning", "Nothing to clear", "There are no student records to remove.");
    return;
  }
  elements.confirmModalMessage.textContent =
    "Clear every student record from this browser? This action is permanent.";
  elements.confirmActionButton.textContent = "Clear All Records";
  pendingConfirmAction = () => {
    students = [];
    saveStudents();
    resetForm();
    renderAll();
    closeModal("confirmModal");
    showNotification("success", "Records cleared", "All student records were removed.");
  };
  openModal("confirmModal");
}

function openModal(modalId) {
  lastFocusedElement = document.activeElement;
  const modal = document.getElementById(modalId);
  modal.hidden = false;
  const focusTarget = modal.querySelector("button, [href], input, select, [tabindex]:not([tabindex='-1'])");
  if (focusTarget) focusTarget.focus();
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.hidden = true;
  if (modalId === "confirmModal") pendingConfirmAction = null;
  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
}

function showSection(sectionName) {
  const titles = {
    dashboard: ["Dashboard", "Welcome back! Here is today’s overview."],
    students: ["Students", "Search, filter and manage registered students."],
    register: ["Register Student", "Add or update student information."],
    about: ["About Project", "Project purpose and technology overview."],
    settings: ["Settings", "View application and storage information."]
  };

  document.querySelectorAll(".page-section").forEach((section) => {
    section.classList.toggle("active", section.dataset.page === sectionName);
  });
  document.querySelectorAll(".nav-item[data-section]").forEach((button) => {
    button.classList.toggle("active", button.dataset.section === sectionName);
  });

  if (titles[sectionName]) {
    elements.pageTitle.textContent = titles[sectionName][0];
    elements.pageSubtitle.textContent = titles[sectionName][1];
  }
  closeMobileSidebar();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function toggleMobileSidebar() {
  const isOpen = elements.sidebar.classList.toggle("open");
  elements.sidebarOverlay.classList.toggle("open", isOpen);
  elements.menuButton.setAttribute("aria-expanded", String(isOpen));
}

function closeMobileSidebar() {
  elements.sidebar.classList.remove("open");
  elements.sidebarOverlay.classList.remove("open");
  elements.menuButton.setAttribute("aria-expanded", "false");
}

function showNotification(type, title, message) {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const mark = document.createElement("div");
  mark.className = "toast-mark";
  mark.textContent = type === "success" ? "✓" : type === "error" ? "!" : "i";

  const text = document.createElement("div");
  const titleElement = document.createElement("strong");
  titleElement.textContent = title;
  const messageElement = document.createElement("span");
  messageElement.textContent = message;
  text.append(titleElement, messageElement);

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Dismiss notification");
  closeButton.textContent = "×";
  closeButton.addEventListener("click", () => toast.remove());

  toast.append(mark, text, closeButton);
  elements.toastRegion.appendChild(toast);
  window.setTimeout(() => toast.remove(), 5000);
}

document.addEventListener("DOMContentLoaded", initializeApp);
