"use strict";

/* =====================================================
BETTERRESULTS SETTINGS & DATA PROTECTION
===================================================== */

const KEY = {
school: "betterResultsSchoolSetup",
teacher: "betterResultsTeacherProfile",
sessions: "betterResultsAcademicSessions",
assessment: "betterResultsAssessmentSettings",
grading: "betterResultsGradingSystem",
report: "betterResultsReportConfiguration",
academic: "betterResultsAcademicSetup",
recovery: "betterResultsSettingsRecovery",
backupTime: "betterResultsLastBackup"
};

let saveTimer;

/* =====================================================
GENERAL HELPERS
===================================================== */

function el(id) {
return document.getElementById(id);
}

function readData(key, fallback = null) {
try {
const value = localStorage.getItem(key);
return value === null ? fallback : JSON.parse(value);
} catch (error) {
console.error(error);
return fallback;
}
}

function saveData(key, data) {
try {
localStorage.setItem(key, JSON.stringify(data));
return true;
} catch (error) {
console.error(error);
notify("Storage is full or unavailable. Data could not be saved.", "error");
return false;
}
}

function value(id, fallback = "") {
return el(id)?.value ?? fallback;
}

function setText(id, content) {
if (el(id)) el(id).textContent = content;
}

function escapeHTML(input) {
return String(input ?? "").replace(/[&<>"']/g, character => ({
"&": "&",
"<": "<",
">": ">",
'"': """,
"'": "'"
})[character]);
}

function formatDate(date) {
return new Date(date).toLocaleString("en-NG", {
dateStyle: "medium",
timeStyle: "short"
});
}

function notify(message, type = "success") {
const box = el("settingsNotification");
if (!box) return;

box.textContent = message;
box.className = `settings-notification show ${type}`;

clearTimeout(box.timer);

box.timer = setTimeout(() => {
    box.classList.remove("show");
}, 3500);

}

/* =====================================================

1. SCROLL NAVIGATION

All sections remain visible.
Menu buttons scroll to their sections.
===================================================== */

function initialiseNavigation() {
const buttons = document.querySelectorAll(".settings-nav[data-target]");

buttons.forEach(button => {
    button.addEventListener("click", () => {
        const target = el(button.dataset.target);

        if (!target) return;

        target.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        buttons.forEach(item => item.classList.remove("active"));
        button.classList.add("active");
    });
});

// Update the active menu item as the user scrolls.
if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;

            buttons.forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.target === entry.target.id
                );
            });
        });
    }, {
        rootMargin: "-15% 0px -70% 0px"
    });

    document.querySelectorAll(".settings-panel").forEach(panel => {
        observer.observe(panel);
    });
}

}

/* =====================================================
2. SAVE STATUS
===================================================== */

function setSaveStatus(status, message) {
const indicator = el("savingIndicator");

if (indicator) {
    indicator.className = `save-indicator ${status}`;
}

setText("savingStatus", message);

}

function updateLastSaved() {
const saved = localStorage.getItem("betterResultsLastSaved");

setText(
    "lastSavedTime",
    saved ? formatDate(saved) : "Not saved yet"
);

}

function autoSaveSettings() {
clearTimeout(saveTimer);

setSaveStatus("saving", "Saving changes...");

saveTimer = setTimeout(() => {
    const success = saveAllSettings();

    if (success) {
        localStorage.setItem(
            "betterResultsLastSaved",
            new Date().toISOString()
        );

        updateLastSaved();
        setSaveStatus("", "All changes saved");
        createRecoverySnapshot();
    } else {
        setSaveStatus("error", "Saving failed");
    }
}, 700);

}

/* =====================================================
3. SCHOOL INFORMATION
===================================================== */

function loadSchool() {
const school = readData(KEY.school, {});

el("schoolName").value = school.schoolName || school.name || "";
el("schoolAddress").value = school.address || "";
el("schoolEmail").value = school.email || "";
el("schoolPhone").value = school.phone || "";
el("schoolWebsite").value = school.website || "";

if (school.logo) {
    el("schoolLogoPreview").src = school.logo;
    el("schoolLogoPreview").style.display = "block";
    el("logoPlaceholder").style.display = "none";
}

}

function saveSchool() {
const existing = readData(KEY.school, {});

existing.schoolName = value("schoolName").trim();
existing.name = existing.schoolName;
existing.address = value("schoolAddress").trim();
existing.email = value("schoolEmail").trim();
existing.phone = value("schoolPhone").trim();
existing.website = value("schoolWebsite").trim();

return saveData(KEY.school, existing);

}

function setupLogoUpload() {
el("schoolLogo").addEventListener("change", event => {
const file = event.target.files[0];
if (!file) return;

    if (!file.type.startsWith("image/")) {
        notify("Please select a valid image.", "error");
        return;
    }

    if (file.size > 500 * 1024) {
        notify("School logo must be smaller than 500 KB.", "error");
        event.target.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        const school = readData(KEY.school, {});
        school.logo = reader.result;

        if (saveData(KEY.school, school)) {
            el("schoolLogoPreview").src = reader.result;
            el("schoolLogoPreview").style.display = "block";
            el("logoPlaceholder").style.display = "none";
            notify("School logo saved.");
        }
    };

    reader.readAsDataURL(file);
});

}

/* =====================================================
4. ACADEMIC SESSIONS
===================================================== */

function loadSessions() {
const sessions = readData(KEY.sessions, []);
const body = el("academicSessionsBody");

body.innerHTML = "";

sessions.forEach((session, index) => {
    const row = document.createElement("tr");

    row.innerHTML = `
        <td>${escapeHTML(session.name)}</td>
        <td>${escapeHTML((session.periods || []).join(", "))}</td>
        <td>${session.active ? "Active" : "Inactive"}</td>
        <td>
            <button class="small-button"
                data-session-action="activate"
                data-index="${index}">
                ${session.active ? "Active" : "Set Active"}
            </button>

            <button class="small-button danger"
                data-session-action="delete"
                data-index="${index}">
                Delete
            </button>
        </td>
    `;

    body.appendChild(row);
});

}

function addSession(event) {
event.preventDefault();

const name = value("newSession").trim();

const periods = [
    ...document.querySelectorAll(
        'input[name="academicPeriods"]:checked'
    )
].map(input => input.value);

if (!name || periods.length === 0) {
    notify("Enter a session and select at least one term.", "error");
    return;
}

const sessions = readData(KEY.sessions, []);

if (sessions.some(item => item.name.toLowerCase() === name.toLowerCase())) {
    notify("This academic session already exists.", "error");
    return;
}

sessions.push({
    id: Date.now(),
    name,
    periods,
    active: sessions.length === 0,
    createdAt: new Date().toISOString()
});

if (saveData(KEY.sessions, sessions)) {
    el("academicSessionForm").reset();
    loadSessions();
    notify("Academic session added.");
}

}

function sessionActions(event) {
const button = event.target.closest("[data-session-action]");
if (!button) return;

const sessions = readData(KEY.sessions, []);
const index = Number(button.dataset.index);

if (!sessions[index]) return;

if (button.dataset.sessionAction === "activate") {
    sessions.forEach((item, i) => {
        item.active = i === index;
    });

    if (saveData(KEY.sessions, sessions)) {
        loadSessions();
        notify("Active session updated.");
    }
}

if (button.dataset.sessionAction === "delete") {
    if (!confirm("Remove this session from the settings list?")) return;

    sessions.splice(index, 1);

    if (saveData(KEY.sessions, sessions)) {
        loadSessions();
        notify("Session removed.");
    }
}

}

/* =====================================================
5. ASSESSMENT STRUCTURE
===================================================== */

function assessmentValues() {
return {
type: value("assessmentType"),
maximumTotal: Number(value("maximumTotal")),
ca1Maximum: Number(value("ca1Maximum")),
ca2Maximum: value("assessmentType") === "CA1_EXAM"
? 0
: Number(value("ca2Maximum")),
examMaximum: Number(value("examMaximum"))
};
}

function updateAssessmentTotal() {
const data = assessmentValues();

const total =
    data.ca1Maximum +
    data.ca2Maximum +
    data.examMaximum;

setText("assessmentTotalDisplay", total);

const valid = total === data.maximumTotal;

setText(
    "assessmentValidation",
    valid
        ? "Assessment structure is valid."
        : `Assessment components total ${total}. Expected ${data.maximumTotal}.`
);

el("assessmentValidation").className =
    valid ? "validation-message success" : "validation-message error";

el("ca2Maximum").disabled = data.type === "CA1_EXAM";

if (data.type === "CA1_EXAM") {
    el("ca2Maximum").value = 0;
}

}

function loadAssessment() {
const data = readData(KEY.assessment, {
type: "CA1_CA2_EXAM",
maximumTotal: 100,
ca1Maximum: 20,
ca2Maximum: 10,
examMaximum: 70
});

el("assessmentType").value = data.type;
el("maximumTotal").value = data.maximumTotal;
el("ca1Maximum").value = data.ca1Maximum;
el("ca2Maximum").value = data.ca2Maximum;
el("examMaximum").value = data.examMaximum;

updateAssessmentTotal();

}

function saveAssessment(event) {
event.preventDefault();

const data = assessmentValues();

const total =
    data.ca1Maximum +
    data.ca2Maximum +
    data.examMaximum;

if (
    data.maximumTotal <= 0 ||
    data.ca1Maximum < 0 ||
    data.ca2Maximum < 0 ||
    data.examMaximum < 0 ||
    total !== data.maximumTotal
) {
    notify("Assessment components must equal the maximum total.", "error");
    return;
}

if (saveData(KEY.assessment, data)) {
    notify("Assessment structure saved.");
}

}

/* =====================================================
6. GRADING SYSTEM
===================================================== */

const DEFAULT_GRADES = [
{ grade: "A", min: 70, max: 100, remark: "Excellent" },
{ grade: "B", min: 60, max: 69, remark: "Very Good" },
{ grade: "C", min: 50, max: 59, remark: "Good" },
{ grade: "D", min: 45, max: 49, remark: "Fair" },
{ grade: "E", min: 40, max: 44, remark: "Pass" },
{ grade: "F", min: 0, max: 39, remark: "Fail" }
];

function renderGrades(grades) {
const body = el("gradingTableBody");
body.innerHTML = "";

grades.forEach((grade, index) => {
    const row = document.createElement("tr");

    row.innerHTML = `
        <td><input class="grade-input" data-field="grade" value="${escapeHTML(grade.grade)}"></td>
        <td><input class="grade-input" data-field="min" type="number" value="${grade.min}"></td>
        <td><input class="grade-input" data-field="max" type="number" value="${grade.max}"></td>
        <td><input class="grade-input" data-field="remark" value="${escapeHTML(grade.remark)}"></td>
        <td><button class="small-button danger" data-remove-grade="${index}" type="button">Remove</button></td>
    `;

    body.appendChild(row);
});

}

function collectGrades() {
return [...document.querySelectorAll("#gradingTableBody tr")].map(row => {
const get = field => row.querySelector("[data-field="${field}"]").value;

    return {
        grade: get("grade").trim(),
        min: Number(get("min")),
        max: Number(get("max")),
        remark: get("remark").trim()
    };
});

}

function validateGrades(grades) {
if (!grades.length) return "Add at least one grade.";

const sorted = [...grades].sort((a, b) => a.min - b.min);

for (const grade of sorted) {
    if (
        !grade.grade ||
        !grade.remark ||
        !Number.isInteger(grade.min) ||
        !Number.isInteger(grade.max) ||
        grade.min < 0 ||
        grade.max > 100 ||
        grade.min > grade.max
    ) {
        return "Check the grade names and score ranges.";
    }
}

for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].min <= sorted[i - 1].max) {
        return "Grade ranges must not overlap.";
    }

    if (sorted[i].min !== sorted[i - 1].max + 1) {
        return "There must be no gaps between grade ranges.";
    }
}

if (sorted[0].min !== 0 || sorted[sorted.length - 1].max !== 100) {
    return "Grades must cover the range 0 to 100.";
}

return null;

}

function loadGrades() {
renderGrades(readData(KEY.grading, DEFAULT_GRADES));
}

function saveGrades() {
const grades = collectGrades();
const error = validateGrades(grades);

if (error) {
    notify(error, "error");
    return;
}

if (saveData(KEY.grading, grades)) {
    notify("Grading system saved.");
}

}

function addGrade() {
const grades = collectGrades();

grades.push({
    grade: "",
    min: 0,
    max: 0,
    remark: ""
});

renderGrades(grades);

}

function gradeActions(event) {
const button = event.target.closest("[data-remove-grade]");
if (!button) return;

const grades = collectGrades();
grades.splice(Number(button.dataset.removeGrade), 1);

renderGrades(grades);

}

function applyGradePreset() {
if (value("gradingPreset") === "default") {
renderGrades(DEFAULT_GRADES);
} else {
renderGrades([
{ grade: "A", min: 70, max: 100, remark: "Excellent" },
{ grade: "B", min: 60, max: 69, remark: "Very Good" },
{ grade: "C", min: 50, max: 59, remark: "Good" },
{ grade: "D", min: 0, max: 49, remark: "Fail" }
]);
}
}

/* =====================================================
7. REPORT CARD CONFIGURATION
===================================================== */

const REPORT_OPTIONS = [
"showSchoolLogo",
"showSchoolAddress",
"showAdmissionNumber",
"showStudentPosition",
"showClassAverage",
"showTeacherComment",
"showHeadComment",
"showSignatures",
"showNextResumption"
];

function loadReportSettings() {
const config = readData(KEY.report, {});

REPORT_OPTIONS.forEach(id => {
    el(id).checked = config[id] !== false;
});

el("reportOrientation").value = config.orientation || "portrait";

}

function saveReportSettings() {
const config = {};

REPORT_OPTIONS.forEach(id => {
    config[id] = el(id).checked;
});

config.orientation = value("reportOrientation");

return saveData(KEY.report, config);

}

/* =====================================================
8. TEACHER PROFILE
===================================================== */

function loadTeacher() {
const teacher = readData(KEY.teacher, {});

el("teacherName").value = teacher.name || "";
el("teacherEmail").value = teacher.email || "";
el("teacherPhone").value = teacher.phone || "";
el("teacherRole").value = teacher.role || "";

}

function saveTeacher() {
return saveData(KEY.teacher, {
name: value("teacherName").trim(),
email: value("teacherEmail").trim(),
phone: value("teacherPhone").trim(),
role: value("teacherRole").trim()
});
}

/* =====================================================
9. SAVE SETTINGS
===================================================== */

function saveAllSettings() {
return [
saveSchool(),
saveTeacher(),
saveReportSettings()
].every(Boolean);
}

/* =====================================================
10. WORKSPACE AND MISSING MARKS
===================================================== */

function workspaceDetails() {
const academic = readData(KEY.academic, {});

const session =
    academic.session ||
    academic.academicSession ||
    academic.currentSession || "";

const term =
    academic.term ||
    academic.academicTerm ||
    academic.currentTerm || "";

const className =
    academic.className ||
    academic.class ||
    academic.currentClass || "";

return {
    session,
    term,
    className,
    workspace: `${session}_${term}_${className}`
};

}

function getStudents(workspace) {
const data = readData("betterResultsStudents_${workspace}", []);
return Array.isArray(data) ? data : [];
}

function getSubjects() {
const data = readData("betterResultsSubjects", []);
return Array.isArray(data) ? data : [];
}

function getStudentId(student) {
return String(
student.id ??
student.studentId ??
student.admissionNumber ??
student.admissionNo ??
student.regNo ??
""
);
}

function getSubjectId(subject) {
return String(
subject.id ??
subject.subjectId ??
subject.code ??
subject.name ??
""
);
}

function getMarkRecord(marks, student, subject) {
const studentId = getStudentId(student);
const subjectId = getSubjectId(subject);

if (Array.isArray(marks)) {
    return marks.find(item =>
        String(item.studentId ?? item.student ?? "") === studentId &&
        String(item.subjectId ?? item.subject ?? "") === subjectId
    ) || null;
}

const studentData =
    marks?.[studentId] ||
    marks?.[student.admissionNumber];

if (studentData) {
    return studentData[subjectId] ||
        studentData.subjects?.[subjectId] ||
        null;
}

const subjectData = marks?.[subjectId] || marks?.[subject.name];

return subjectData?.[studentId] || null;

}

function requiredAssessments() {
const config = readData(KEY.assessment, {});

if (config.type === "CA1_EXAM" || config.type === "ONE_CA_EXAM") {
    return ["ca1", "exam"];
}

return ["ca1", "ca2", "exam"];

}

function scoreValue(record, assessment) {
if (!record) return undefined;

const aliases = {
    ca1: ["ca1", "CA1", "firstCA", "firstCa", "continuousAssessment1"],
    ca2: ["ca2", "CA2", "secondCA", "secondCa", "continuousAssessment2"],
    exam: ["exam", "EXAM", "examScore", "examination"]
};

for (const key of aliases[assessment]) {
    if (record[key] !== undefined && record[key] !== null) {
        return record[key];
    }
}

return undefined;

}

function scoreIsEntered(score) {
return score !== undefined &&
score !== null &&
String(score).trim() !== "" &&
Number.isFinite(Number(score));
}

function calculateCompletion() {
const details = workspaceDetails();
const students = getStudents(details.workspace);
const subjects = getSubjects();

const marks = readData(
    `betterResultsMarks_${details.workspace}`,
    {}
);

const assessments = requiredAssessments();

let entered = 0;
let expected = 0;
let completedSubjects = 0;

const missing = [];

subjects.forEach(subject => {
    let subjectComplete = students.length > 0;

    students.forEach(student => {
        const record = getMarkRecord(marks, student, subject);

        assessments.forEach(assessment => {
            expected++;

            const score = scoreValue(record, assessment);

            if (scoreIsEntered(score)) {
                entered++;
            } else {
                subjectComplete = false;

                missing.push({
                    student: student.name || student.fullName || "Unnamed student",
                    admission: student.admissionNumber || student.admissionNo || student.regNo || "-",
                    subject: subject.name || subject.subjectName || "Unnamed subject",
                    assessment: assessment.toUpperCase()
                });
            }
        });
    });

    if (subjectComplete) completedSubjects++;
});

const pendingSubjects = Math.max(0, subjects.length - completedSubjects);
const percentage = expected ? Math.round(entered / expected * 100) : 0;

setText("marksEntered", entered);
setText("missingMarks", missing.length);
setText("completedSubjects", completedSubjects);
setText("pendingSubjects", pendingSubjects);
setText("completionPercentage", `${percentage}%`);

el("completionProgressFill").style.width = `${percentage}%`;

renderMissingMarks(missing);

return {
    missing,
    entered,
    expected,
    completedSubjects,
    pendingSubjects,
    percentage
};

}

function renderMissingMarks(missing) {
const body = el("missingMarksBody");
body.innerHTML = "";

if (!missing.length) {
    body.innerHTML = `
        <tr><td colspan="4">No missing marks detected.</td></tr>
    `;
    return;
}

missing.forEach(item => {
    const row = document.createElement("tr");

    row.innerHTML = `
        <td>${escapeHTML(item.student)}</td>
        <td>${escapeHTML(item.admission)}</td>
        <td>${escapeHTML(item.subject)}</td>
        <td>${escapeHTML(item.assessment)}</td>
    `;

    body.appendChild(row);
});

}

/* =====================================================
11. RECOVERY
===================================================== */

function createRecoverySnapshot() {
const snapshot = {
createdAt: new Date().toISOString(),
school: readData(KEY.school, {}),
teacher: readData(KEY.teacher, {}),
sessions: readData(KEY.sessions, []),
assessment: readData(KEY.assessment, {}),
grading: readData(KEY.grading, []),
report: readData(KEY.report, {})
};

if (saveData(KEY.recovery, snapshot)) {
    setText(
        "recoveryInformation",
        `Settings recovery snapshot available: ${formatDate(snapshot.createdAt)}`
    );
}

}

function recoverWork() {
const snapshot = readData(KEY.recovery, null);

if (!snapshot) {
    notify("No recovery snapshot is available.", "error");
    return;
}

if (!confirm("Restore the saved settings snapshot? Current settings may be replaced.")) {
    return;
}

const entries = [
    [KEY.school, snapshot.school],
    [KEY.teacher, snapshot.teacher],
    [KEY.sessions, snapshot.sessions],
    [KEY.assessment, snapshot.assessment],
    [KEY.grading, snapshot.grading],
    [KEY.report, snapshot.report]
];

for (const [key, data] of entries) {
    if (!saveData(key, data)) return;
}

loadAllSettings();
notify("Saved settings recovered.");

}

/* =====================================================
12. BACKUP AND RESTORE
===================================================== */

function collectBackupData() {
const data = {};

for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (key?.startsWith("betterResults")) {
        data[key] = localStorage.getItem(key);
    }
}

return data;

}

function createBackup() {
const backup = {
application: "BETTERRESULTS",
backupVersion: 1,
createdAt: new Date().toISOString(),
data: collectBackupData()
};

const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
);

const url = URL.createObjectURL(blob);
const link = document.createElement("a");

link.href = url;
link.download = `BetterResults_Backup_${new Date().toISOString().slice(0, 10)}.json`;

document.body.appendChild(link);
link.click();
link.remove();

setTimeout(() => URL.revokeObjectURL(url), 1000);

localStorage.setItem(KEY.backupTime, new Date().toISOString());
localStorage.setItem("betterResultsBackupStatus", "Backup exported successfully");

updateBackupStatus();
notify("Backup exported successfully.");

}

function restoreBackup(file) {
if (!file) return;

const reader = new FileReader();

reader.onload = () => {
    try {
        const backup = JSON.parse(reader.result);

        if (
            backup.application !== "BETTERRESULTS" ||
            backup.backupVersion !== 1 ||
            !backup.data ||
            typeof backup.data !== "object"
        ) {
            notify("Invalid BetterResults backup file.", "error");
            return;
        }

        if (!confirm("Restoring this backup may replace existing data. Continue?")) {
            return;
        }

        const currentBackup = {
            application: "BETTERRESULTS",
            backupVersion: 1,
            createdAt: new Date().toISOString(),
            data: collectBackupData()
        };

        if (!saveData("betterResultsPreRestoreBackup", currentBackup)) {
            return;
        }

        for (const [key, rawValue] of Object.entries(backup.data)) {
            if (
                key.startsWith("betterResults") &&
                typeof rawValue === "string"
            ) {
                localStorage.setItem(key, rawValue);
            }
        }

        loadAllSettings();
        updateBackupStatus();

        notify("Backup restored successfully.");

    } catch (error) {
        console.error(error);
        notify("Unable to read this backup file.", "error");
    }
};

reader.readAsText(file);

}

function updateBackupStatus() {
const time = localStorage.getItem(KEY.backupTime);
const status = localStorage.getItem("betterResultsBackupStatus");

setText("backupStatus", status || "No backup created");

if (time) {
    setText("lastSavedTime", formatDate(time));
}

}

/* =====================================================
13. RESULT LOCKING AND AUDIT HISTORY
===================================================== */

function currentWorkspace() {
return workspaceDetails().workspace;
}

function lockKey() {
return "betterResultsLock_${currentWorkspace()}";
}

function auditKey() {
return "betterResultsAuditLog_${currentWorkspace()}";
}

function isLocked() {
return Boolean(readData(lockKey(), null)?.locked);
}

function getProcessedResults() {
const workspace = currentWorkspace();

const keys = [
    `betterResultsProcessed_${workspace}`,
    `betterResultsFinalResults_${workspace}`,
    `betterResultsResults_${workspace}`,
    `betterResultsProcessedResults_${workspace}`
];

for (const key of keys) {
    const data = readData(key, null);
    if (data !== null) return data;
}

return null;

}

function addAudit(action, reason) {
const history = readData(auditKey(), []);
const teacher = readData(KEY.teacher, {});

history.unshift({
    action,
    reason,
    actor: teacher.name || "Teacher",
    timestamp: new Date().toISOString()
});

saveData(auditKey(), history);
renderAuditHistory();

}

function lockResults() {
if (!currentWorkspace().replace(/_/g, "")) {
notify("Select an academic workspace first.", "error");
return;
}

if (!getProcessedResults()) {
    notify("Process results before locking them.", "error");
    return;
}

if (calculateCompletion().missing.length) {
    notify("Complete missing marks before locking results.", "error");
    return;
}

if (isLocked()) {
    notify("Results are already locked.");
    return;
}

if (!confirm("Are you sure you want to lock these processed results?")) {
    return;
}

if (saveData(lockKey(), {
    locked: true,
    lockedAt: new Date().toISOString()
})) {
    addAudit("Results locked", "Results locked by teacher.");
    updateLockStatus();
    notify("Results locked.");
}

}

function unlockResults() {
if (!isLocked()) {
notify("Results are not locked.");
return;
}

if (!confirm("Unlocking will allow changes to the results. Continue?")) {
    return;
}

const reason = prompt("Enter the reason for unlocking these results:");

if (!reason?.trim()) {
    notify("A correction reason is required.", "error");
    return;
}

localStorage.removeItem(lockKey());

addAudit("Results unlocked", reason.trim());
updateLockStatus();

notify("Results unlocked for correction.");

}

function updateLockStatus() {
const locked = isLocked();

setText(
    "resultLockStatus",
    locked ? "Results are locked." : "Results are unlocked."
);

const badge = el("resultLockBadge");

badge.textContent = locked ? "LOCKED" : "UNLOCKED";
badge.className = `status-badge ${locked ? "locked" : "unlocked"}`;

el("lockResultsBtn").disabled = locked;
el("unlockResultsBtn").disabled = !locked;

}

function renderAuditHistory() {
const body = el("correctionHistoryBody");
const history = readData(auditKey(), []);

body.innerHTML = "";

if (!history.length) {
    body.innerHTML = `
        <tr><td colspan="4">No correction history available.</td></tr>
    `;
    return;
}

history.forEach(record => {
    const row = document.createElement("tr");

    row.innerHTML = `
        <td>${escapeHTML(record.action)}</td>
        <td>${escapeHTML(record.actor)}</td>
        <td>${escapeHTML(record.reason)}</td>
        <td>${escapeHTML(formatDate(record.timestamp))}</td>
    `;

    body.appendChild(row);
});

}

/* =====================================================
14. LOAD ALL SETTINGS
===================================================== */

function loadAllSettings() {
loadSchool();
loadTeacher();
loadSessions();
loadAssessment();
loadGrades();
loadReportSettings();

calculateCompletion();
updateLockStatus();
renderAuditHistory();

updateLastSaved();
updateBackupStatus();

}

/* =====================================================
15. EVENT LISTENERS
===================================================== */

function initialiseEvents() {

el("schoolInformationForm").addEventListener("submit", event => {
    event.preventDefault();

    if (saveSchool()) {
        notify("School information saved.");
        autoSaveSettings();
    }
});

el("teacherProfileForm").addEventListener("submit", event => {
    event.preventDefault();

    if (saveTeacher()) {
        notify("Teacher profile saved.");
        autoSaveSettings();
    }
});

el("academicSessionForm").addEventListener("submit", addSession);
el("academicSessionsBody").addEventListener("click", sessionActions);

el("assessmentForm").addEventListener("submit", saveAssessment);
el("assessmentForm").addEventListener("input", updateAssessmentTotal);
el("assessmentType").addEventListener("change", updateAssessmentTotal);

el("addGradeBtn").addEventListener("click", addGrade);
el("saveGradingBtn").addEventListener("click", saveGrades);
el("gradingTableBody").addEventListener("click", gradeActions);
el("gradingPreset").addEventListener("change", applyGradePreset);

el("reportConfigurationForm").addEventListener("submit", event => {
    event.preventDefault();

    if (saveReportSettings()) {
        notify("Report card configuration saved.");
    }
});

el("createBackupBtn").addEventListener("click", createBackup);
el("exportDataBtn").addEventListener("click", createBackup);

el("restoreBackupBtn").addEventListener("click", () => {
    el("importBackupFile").click();
});

el("importBackupFile").addEventListener("change", event => {
    restoreBackup(event.target.files[0]);
    event.target.value = "";
});

el("recoverWorkBtn").addEventListener("click", recoverWork);

el("lockResultsBtn").addEventListener("click", lockResults);
el("unlockResultsBtn").addEventListener("click", unlockResults);

el("refreshDataProtection").addEventListener("click", () => {
    calculateCompletion();
    updateLockStatus();
    renderAuditHistory();
    notify("Data protection information refreshed.");
});

setupLogoUpload();

document.querySelectorAll(
    "#schoolInformationForm input, " +
    "#schoolInformationForm textarea, " +
    "#teacherProfileForm input, " +
    "#reportConfigurationForm input, " +
    "#reportConfigurationForm select"
).forEach(input => {
    input.addEventListener("input", autoSaveSettings);
    input.addEventListener("change", autoSaveSettings);
});

}

/* =====================================================
16. START APPLICATION
===================================================== */

document.addEventListener("DOMContentLoaded", () => {
initialiseNavigation();
loadAllSettings();
initialiseEvents();

setSaveStatus("", "Settings ready");

console.log("BetterResults Settings loaded successfully.");

});