/* =========================================================
   BETTERRESULTS
   REPORT CARD GENERATOR
   JavaScript
========================================================= */

"use strict";


/* =========================================================
   1. STORAGE CONFIGURATION
========================================================= */

const STORAGE = {
    academic: "betterResultsAcademicSetup",
    school: "betterResultsSchoolSetup",
    subjects: "betterResultsSubjects",
    preferredTemplate: "betterResultsPreferredReportTemplate",

    cgpaGrading: "betterResultsCGPAGrading",
    cgpaCourses: "betterResultsCGPACourses",
    cgpaHistory: "betterResultsCGPAHistory"
};


/* =========================================================
   2. APPLICATION STATE
========================================================= */

const state = {
    template: "standard",

    student: null,
    students: [],

    school: {},
    academic: {},

    workspace: "",

    standardResult: null,

    cgpaCourses: [],
    cgpaHistory: [],

    grading: [],

    currentReport: null
};


/* =========================================================
   3. GENERAL HELPERS
========================================================= */

function getStorage(key, fallback = null) {
    try {
        const value = localStorage.getItem(key);

        if (value === null) return fallback;

        return JSON.parse(value);

    } catch (error) {
        console.error("Storage error:", key, error);
        return fallback;
    }
}


function setStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;

    } catch (error) {
        console.error("Could not save data:", error);
        return false;
    }
}


function normaliseArray(value) {
    if (Array.isArray(value)) return value;

    if (value && typeof value === "object") {
        return Object.values(value);
    }

    return [];
}


function firstValue(...values) {
    return values.find(value =>
        value !== undefined &&
        value !== null &&
        value !== ""
    );
}


function numberValue(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
}


function formatNumber(value, decimals = 2) {
    const number = Number(value);

    if (!Number.isFinite(number)) return "—";

    return number.toFixed(decimals);
}


function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


function setText(id, value, fallback = "—") {
    const element = document.getElementById(id);

    if (!element) return;

    element.textContent =
        value !== undefined &&
        value !== null &&
        value !== ""
            ? value
            : fallback;
}


function setImage(id, source) {
    const image = document.getElementById(id);

    if (!image) return;

    if (source) {
        image.src = source;
        image.hidden = false;

    } else {
        image.removeAttribute("src");
        image.hidden = true;
    }
}


function getStudentId(student) {
    return String(firstValue(
        student?.id,
        student?.studentId,
        student?.student_id,
        student?.admissionNumber,
        student?.admissionNo,
        student?.registrationNumber,
        ""
    ));
}


function getStudentName(student) {
    if (!student) return "Unknown Student";

    return firstValue(
        student.fullName,
        student.name,
        student.studentName,
        [
            student.firstName,
            student.middleName,
            student.lastName
        ].filter(Boolean).join(" "),
        "Unknown Student"
    );
}


function getAdmissionNumber(student) {
    return firstValue(
        student?.admissionNumber,
        student?.admissionNo,
        student?.admission_number,
        student?.registrationNumber,
        student?.registrationNo,
        "Not provided"
    );
}


function getStudentPhoto(student) {
    return firstValue(
        student?.photo,
        student?.passport,
        student?.passportPhoto,
        student?.photoUrl,
        student?.image,
        ""
    );
}


function getGradeRemark(grade) {
    const item = state.grading.find(
        entry => entry.grade === String(grade)
    );

    return item?.remark || "—";
}


/* =========================================================
   4. WORKSPACE
========================================================= */

function loadWorkspace() {

    state.academic = getStorage(STORAGE.academic, {}) || {};

    const session = firstValue(
        state.academic.session,
        state.academic.academicSession,
        state.academic.currentSession,
        ""
    );

    const term = firstValue(
        state.academic.term,
        state.academic.currentTerm,
        state.academic.semester,
        ""
    );

    const className = firstValue(
        state.academic.className,
        state.academic.class,
        state.academic.currentClass,
        ""
    );

    state.workspace = [
        session,
        term,
        className
    ].join("_");

    setText("session", session || "Not set");
    setText("term", term || "Not set");
    setText("className", className || "Not set");
}


/* =========================================================
   5. SCHOOL INFORMATION
========================================================= */

function loadSchoolInformation() {

    state.school = getStorage(STORAGE.school, {}) || {};

    const school = state.school;

    const name = firstValue(
        school.schoolName,
        school.name,
        school.institutionName,
        "SCHOOL NAME"
    );

    const address = firstValue(
        school.address,
        school.schoolAddress,
        school.institutionAddress,
        ""
    );

    const contact = [
        school.phone,
        school.email,
        school.phoneNumber
    ].filter(Boolean).join(" | ");

    const logo = firstValue(
        school.logo,
        school.schoolLogo,
        school.logoUrl,
        school.institutionLogo,
        ""
    );

    setText("standardSchoolName", name);
    setText("standardSchoolAddress", address, "");
    setText("standardSchoolContact", contact, "");

    setText("cgpaInstitutionName", name);
    setText("cgpaInstitutionAddress", address, "");
    setText("cgpaInstitutionContact", contact, "");

    setImage("standardSchoolLogo", logo);
    setImage("cgpaInstitutionLogo", logo);

    setImage(
        "standardSchoolStamp",
        firstValue(school.stamp, school.schoolStamp, "")
    );

    setImage(
        "cgpaInstitutionStamp",
        firstValue(school.stamp, school.schoolStamp, "")
    );

    setImage(
        "classMasterSignature",
        firstValue(school.classTeacherSignature, school.teacherSignature, "")
    );

    setImage(
        "headmasterSignature",
        firstValue(school.headmasterSignature, school.principalSignature, "")
    );

    setImage(
        "cgpaAdviserSignature",
        firstValue(school.adviserSignature, "")
    );

    setImage(
        "registrarSignature",
        firstValue(school.registrarSignature, "")
    );
}


/* =========================================================
   6. LOAD STUDENTS
========================================================= */

function loadStudents() {

    const studentsKey = `betterResultsStudents_${state.workspace}`;

    let students = getStorage(studentsKey, []);

    /*
       Some installations may store students under
       a general student database.

       Only use that fallback when the workspace
       storage does not contain a student list.
    */

    if (!Array.isArray(students) || students.length === 0) {

        const generalStudents = getStorage(
            "betterResultsStudents",
            []
        );

        if (Array.isArray(generalStudents)) {
            students = generalStudents;
        }
    }

    state.students = normaliseArray(students);
}


/* =========================================================
   7. DEFAULT GRADING SYSTEMS
========================================================= */

const DEFAULT_GRADING = {

    5: [
        {
            grade: "A",
            min: 70,
            max: 100,
            point: 5,
            remark: "Excellent"
        },
        {
            grade: "B",
            min: 60,
            max: 69,
            point: 4,
            remark: "Very Good"
        },
        {
            grade: "C",
            min: 50,
            max: 59,
            point: 3,
            remark: "Good"
        },
        {
            grade: "D",
            min: 45,
            max: 49,
            point: 2,
            remark: "Fair"
        },
        {
            grade: "E",
            min: 40,
            max: 44,
            point: 1,
            remark: "Pass"
        },
        {
            grade: "F",
            min: 0,
            max: 39,
            point: 0,
            remark: "Fail"
        }
    ],

    4: [
        {
            grade: "A",
            min: 70,
            max: 100,
            point: 4,
            remark: "Excellent"
        },
        {
            grade: "B",
            min: 60,
            max: 69,
            point: 3,
            remark: "Very Good"
        },
        {
            grade: "C",
            min: 50,
            max: 59,
            point: 2,
            remark: "Good"
        },
        {
            grade: "D",
            min: 45,
            max: 49,
            point: 1,
            remark: "Pass"
        },
        {
            grade: "F",
            min: 0,
            max: 44,
            point: 0,
            remark: "Fail"
        }
    ]
};


function loadGradingSystem() {

    const saved = getStorage(STORAGE.cgpaGrading, null);

    if (Array.isArray(saved) && saved.length) {
        state.grading = saved;

    } else {
        state.grading = DEFAULT_GRADING[5].map(item => ({
            ...item
        }));
    }

    renderGradingTable();
}


/* =========================================================
   8. GRADE CALCULATION
========================================================= */

function getGrade(score) {

    const number = Number(score);

    if (!Number.isFinite(number) || number < 0 || number > 100) {
        return null;
    }

    return state.grading.find(item =>
        number >= Number(item.min) &&
        number <= Number(item.max)
    ) || null;
}


/* =========================================================
   9. NAVIGATION
========================================================= */

function showScreen(screenId) {

    const screens = [
        "templateScreen",
        "studentScreen",
        "previewScreen",
        "emptyState"
    ];

    screens.forEach(id => {

        const element = document.getElementById(id);

        if (element) {
            element.hidden = id !== screenId;
        }

    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


/* =========================================================
   10. TEMPLATE SELECTION
========================================================= */

function selectTemplate(template) {

    state.template = template;

    setStorage(STORAGE.preferredTemplate, template);

    showScreen("studentScreen");

    const search = document.getElementById("studentSearch");

    if (search) {
        search.value = "";
        search.focus();
    }

    clearStudentSelection();
}


function restorePreferredTemplate() {

    const preferred = getStorage(
        STORAGE.preferredTemplate,
        "standard"
    );

    state.template =
        preferred === "cgpa" ? "cgpa" : "standard";
}


/* =========================================================
   11. STUDENT SEARCH
========================================================= */

function searchStudents(query) {

    const search = String(query || "").trim().toLowerCase();

    if (!search) return [];

    return state.students.filter(student => {

        const name = getStudentName(student).toLowerCase();

        const admission = String(
            getAdmissionNumber(student)
        ).toLowerCase();

        return (
            name.includes(search) ||
            admission.includes(search)
        );

    }).slice(0, 10);
}


function renderStudentSuggestions(query) {

    const container = document.getElementById("studentSuggestions");

    if (!container) return;

    const results = searchStudents(query);

    if (!query.trim() || results.length === 0) {

        container.innerHTML = "";

        container.hidden = true;

        return;
    }

    container.innerHTML = results.map((student, index) => `

        <button
            type="button"
            data-student-index="${index}"
        >

            <strong>${safeText(getStudentName(student))}</strong>

            <small>
                ${safeText(getAdmissionNumber(student))}
            </small>

        </button>

    `).join("");

    /*
       Keep a temporary reference to search results.
    */

    container._searchResults = results;

    container.hidden = false;
}


/* =========================================================
   12. SELECT STUDENT
========================================================= */

function selectStudent(student) {

    state.student = student;

    const selected = document.getElementById("selectedStudent");

    if (selected) selected.hidden = false;

    setText("selectedStudentName", getStudentName(student));

    setText(
        "selectedStudentAdmission",
        getAdmissionNumber(student)
    );

    setText(
        "selectedStudentClass",
        firstValue(
            student.className,
            student.class,
            state.academic.className,
            "Class not provided"
        )
    );

    setText(
        "studentAvatar",
        getStudentName(student).charAt(0).toUpperCase()
    );

    const message = document.getElementById("studentSelectionMessage");

    if (message) {
        message.textContent = "Student selected successfully.";
    }

    const button = document.getElementById("generatePreview");

    if (button) button.disabled = false;

    const suggestions = document.getElementById("studentSuggestions");

    if (suggestions) {
        suggestions.hidden = true;
        suggestions.innerHTML = "";
    }

}


function clearStudentSelection() {

    state.student = null;

    const selected = document.getElementById("selectedStudent");

    if (selected) selected.hidden = true;

    const button = document.getElementById("generatePreview");

    if (button) button.disabled = true;

    const message = document.getElementById("studentSelectionMessage");

    if (message) {
        message.textContent = "Select a student to continue.";
    }

}


/* =========================================================
   13. PROCESSED RESULT RETRIEVAL
========================================================= */

function getProcessedResults() {

    return getStorage(
        `betterResultsProcessed_${state.workspace}`,
        null
    );
}


function getStudentResultFromProcessedData(student) {

    const processed = getProcessedResults();

    if (!processed) return null;

    const studentId = getStudentId(student);

    const admission = String(getAdmissionNumber(student));

    /*
       Support common result containers.
    */

    let records = [];

    if (Array.isArray(processed)) {

        records = processed;

    } else if (Array.isArray(processed.results)) {

        records = processed.results;

    } else if (Array.isArray(processed.students)) {

        records = processed.students;

    } else if (Array.isArray(processed.studentResults)) {

        records = processed.studentResults;

    }

    return records.find(result => {

        const resultId = String(firstValue(
            result.studentId,
            result.student_id,
            result.id,
            ""
        ));

        const resultAdmission = String(firstValue(
            result.admissionNumber,
            result.admissionNo,
            result.registrationNumber,
            ""
        ));

        return (
            (studentId && resultId === studentId) ||
            (admission && resultAdmission === admission)
        );

    }) || null;
}


/* =========================================================
   14. STANDARD RESULT NORMALISATION
========================================================= */

function getStandardSubjects(result) {

    return normaliseArray(
        firstValue(
            result.subjects,
            result.subjectResults,
            result.results,
            []
        )
    );
}


function getSubjectName(subject) {

    if (typeof subject === "string") return subject;

    return firstValue(
        subject.subjectName,
        subject.name,
        subject.title,
        subject.subject,
        subject.subjectCode,
        "Subject"
    );
}


function getSubjectMarks(subject) {

    const ca = numberValue(firstValue(
        subject.ca,
        subject.CA,
        subject.continuousAssessment,
        subject.continuousAssessmentTotal,
        subject.assessment,
        subject.assessmentTotal,
        0
    ));

    const exam = numberValue(firstValue(
        subject.exam,
        subject.examScore,
        subject.examination,
        subject.examinationScore,
        subject.examMarks,
        0
    ));

    const total = numberValue(firstValue(
        subject.total,
        subject.totalScore,
        subject.obtained,
        subject.marksObtained,
        ca + exam
    ));

    const grade = firstValue(
        subject.grade,
        subject.letterGrade,
        "—"
    );

    const remark = firstValue(
        subject.remark,
        subject.remarks,
        getGradeRemark(grade),
        "—"
    );

    return {
        ca,
        exam,
        total,
        grade,
        remark
    };
}


/* =========================================================
   15. STANDARD REPORT GENERATION
========================================================= */

function generateStandardReport() {

    const result = getStudentResultFromProcessedData(state.student);

    if (!result) {

        showValidation(
            "No processed result was found for this student. Please process the student's results first."
        );

        return false;
    }

    state.standardResult = result;

    const subjects = getStandardSubjects(result);

    if (!subjects.length) {

        showValidation(
            "The processed result does not contain subject records."
        );

        return false;
    }

    renderStandardStudentDetails();

    renderStandardSubjects(subjects);

    renderStandardSummary(result, subjects);

    renderStandardComments(result);

    renderStandardAdditionalInformation();

    const report = document.getElementById("standardReport");

    const cgpa = document.getElementById("cgpaReport");

    if (report) report.hidden = false;

    if (cgpa) cgpa.hidden = true;

    return true;
}


/* =========================================================
   16. STANDARD STUDENT DETAILS
========================================================= */

function renderStandardStudentDetails() {

    const student = state.student;

    const session = firstValue(
        state.academic.session,
        state.academic.academicSession,
        "—"
    );

    const term = firstValue(
        state.academic.term,
        state.academic.currentTerm,
        "—"
    );

    const className = firstValue(
        student.className,
        student.class,
        state.academic.className,
        "—"
    );

    setText("standardReportSession", session);

    setText("standardSession", session);

    setText("standardTerm", term);

    setText("standardClass", className);

    setText("standardStudentClass", className);

    setText("standardStudentName", getStudentName(student));

    setText(
        "standardAdmission",
        getAdmissionNumber(student)
    );

    setText(
        "standardFatherName",
        firstValue(
            student.fatherName,
            student.fathersName,
            student.parentName,
            "—"
        )
    );

    setText(
        "standardDateOfBirth",
        firstValue(
            student.dateOfBirth,
            student.dob,
            "—"
        )
    );

    setImage(
        "standardStudentPhoto",
        getStudentPhoto(student)
    );
}


/* =========================================================
   17. STANDARD SUBJECT TABLE
========================================================= */

function renderStandardSubjects(subjects) {

    const container = document.getElementById("standardSubjectRows");

    if (!container) return;

    container.innerHTML = subjects.map((subject, index) => {

        const marks = getSubjectMarks(subject);

        return `

            <tr>

                <td>${index + 1}</td>

                <td>${safeText(getSubjectName(subject))}</td>

                <td>${formatNumber(marks.ca, 0)}</td>

                <td>${formatNumber(marks.exam, 0)}</td>

                <td><strong>${formatNumber(marks.total, 0)}</strong></td>

                <td>${safeText(marks.grade)}</td>

                <td>${safeText(marks.remark)}</td>

            </tr>

        `;

    }).join("");

}


/* =========================================================
   18. STANDARD PERFORMANCE SUMMARY
========================================================= */

function renderStandardSummary(result, subjects) {

    const totals = subjects.map(subject =>
        getSubjectMarks(subject).total
    );

    const calculatedAggregate = totals.reduce(
        (sum, score) => sum + score,
        0
    );

    const aggregate = numberValue(firstValue(
        result.aggregate,
        result.totalAggregate,
        result.totalScore,
        calculatedAggregate
    ));

    const average = numberValue(firstValue(
        result.average,
        result.averageScore,
        subjects.length
            ? calculatedAggregate / subjects.length
            : 0
    ));

    setText(
        "standardAggregate",
        formatNumber(aggregate, 0)
    );

    setText(
        "standardAverage",
        formatNumber(average)
    );

    setText(
        "standardPosition",
        firstValue(
            result.position,
            result.overallPosition,
            result.rank,
            "—"
        )
    );

    setText(
        "standardSubjectCount",
        subjects.length
    );

    setText(
        "standardClassAverage",
        formatNumber(
            numberValue(result.classAverage, NaN)
        )
    );

}


/* =========================================================
   19. STANDARD COMMENTS
========================================================= */

function renderStandardComments(result) {

    setText(
        "classMasterComment",
        firstValue(
            result.classTeacherComment,
            result.classMasterComment,
            result.teacherComment,
            result.teacherRemark,
            "No class teacher's comment provided."
        )
    );

    setText(
        "headmasterComment",
        firstValue(
            result.headmasterComment,
            result.principalComment,
            result.headTeacherComment,
            "No principal's comment provided."
        )
    );

    setText(
        "nextResumptionDate",
        firstValue(
            result.nextResumptionDate,
            state.academic.nextResumptionDate,
            "Not announced"
        )
    );

}


/* =========================================================
   20. STANDARD ADDITIONAL INFORMATION
========================================================= */

function renderStandardAdditionalInformation() {

    const student = state.student;

    const attendance = student.attendance || {};

    setText(
        "standardSchoolDays",
        firstValue(attendance.schoolDays, "—")
    );

    setText(
        "standardDaysPresent",
        firstValue(attendance.daysPresent, "—")
    );

    setText(
        "standardDaysAbsent",
        firstValue(attendance.daysAbsent, "—")
    );

    setText