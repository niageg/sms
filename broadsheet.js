/* =====================================================
   BETTERRESULTS
   STUDENT BROADSHEET & CLASS MASTER SHEET
===================================================== */

"use strict";


/* =====================================================
   1. STORAGE CONFIGURATION
===================================================== */

const STORAGE_KEYS = {

    academic: "betterResultsAcademicSetup",

    school: "betterResultsSchoolSetup",

    subjects: "betterResultsSubjects",

    processedPrefix: "betterResultsProcessed_",

    studentsPrefix: "betterResultsStudents_"

};


const app = {

    academic: {},

    school: {},

    students: [],

    subjects: [],

    processedResults: [],

    selectedStudent: null,

    workspace: "",

    documentType: "student"

};


/* =====================================================
   2. GENERAL HELPERS
===================================================== */

function get(id) {

    return document.getElementById(id);

}


function readStorage(key, fallback = null) {

    try {

        const stored = localStorage.getItem(key);

        return stored !== null
            ? JSON.parse(stored)
            : fallback;

    } catch (error) {

        console.error("Storage error:", key, error);

        return fallback;

    }

}


function array(data) {

    if (Array.isArray(data)) {

        return data;

    }

    if (data && typeof data === "object") {

        return Object.values(data);

    }

    return [];

}


function value(object, keys, fallback = "") {

    if (!object || typeof object !== "object") {

        return fallback;

    }

    for (const key of keys) {

        if (
            object[key] !== undefined &&
            object[key] !== null &&
            object[key] !== ""
        ) {

            return object[key];

        }

    }

    return fallback;

}


function number(input) {

    if (
        input === null ||
        input === undefined ||
        input === ""
    ) {

        return null;

    }

    const result = Number(input);

    return Number.isFinite(result)
        ? result
        : null;

}


function displayNumber(input) {

    const result = number(input);

    return result === null
        ? "—"
        : result.toFixed(1);

}


function safeText(text) {

    return String(text ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


function showMessage(id, message, type = "warning") {

    const element = get(id);

    if (!element) return;

    element.textContent = message;

    element.className =
        "validation-message " + type;

}


/* =====================================================
   3. LOAD ACADEMIC WORKSPACE
===================================================== */

function loadWorkspace() {

    app.academic = readStorage(
        STORAGE_KEYS.academic,
        {}
    ) || {};


    app.school = readStorage(
        STORAGE_KEYS.school,
        {}
    ) || {};


    const session = value(
        app.academic,
        ["session", "academicSession", "year"],
        ""
    );


    const term = value(
        app.academic,
        ["term", "academicTerm", "semester"],
        ""
    );


    const className = value(
        app.academic,
        ["className", "class", "selectedClass"],
        ""
    );


    app.workspace = [

        session,

        term,

        className

    ].join("_");


    app.students = array(

        readStorage(

            STORAGE_KEYS.studentsPrefix +
            app.workspace,

            []

        )

    );


    app.subjects = array(

        readStorage(

            STORAGE_KEYS.subjects,

            []

        )

    );


    app.processedResults = loadProcessedResults();


    updateWorkspace();

}


/* =====================================================
   4. LOAD PROCESSED RESULTS
===================================================== */

function loadProcessedResults() {

    const possibleKeys = [

        STORAGE_KEYS.processedPrefix +
        app.workspace,

        "betterResultsFinalResults_" +
        app.workspace,

        "betterResultsResults_" +
        app.workspace,

        "betterResultsProcessedResults_" +
        app.workspace

    ];


    for (const key of possibleKeys) {

        const stored = readStorage(key, null);

        if (!stored) continue;


        if (Array.isArray(stored)) {

            if (stored.length) return stored;

            continue;

        }


        if (typeof stored === "object") {

            const records = array(

                value(

                    stored,

                    [

                        "students",

                        "results",

                        "records",

                        "processedResults",

                        "studentResults"

                    ],

                    []

                )

            );


            if (records.length) {

                return records;

            }

        }

    }


    return [];

}


/* =====================================================
   5. UPDATE WORKSPACE INFORMATION
===================================================== */

function updateWorkspace() {

    const information = {

        academicSession: value(
            app.academic,
            ["session", "academicSession", "year"],
            "—"
        ),

        academicTerm: value(
            app.academic,
            ["term", "academicTerm", "semester"],
            "—"
        ),

        academicClass: value(
            app.academic,
            ["className", "class", "selectedClass"],
            "—"
        ),

        masterStudentCount: app.students.length,

        masterStudentCountDisplay: app.students.length,

        masterSubjectCount: app.subjects.length

    };


    Object.entries(information).forEach(
        ([id, content]) => {

            const element = get(id);

            if (element) {

                element.textContent = content;

            }

        }

    );

}


/* =====================================================
   6. STUDENT INFORMATION
===================================================== */

function studentId(student) {

    return String(

        value(

            student,

            ["id", "studentId", "studentID"],

            ""

        )

    );

}


function studentName(student) {

    const fullName = value(

        student,

        ["fullName", "name", "studentName"],

        ""

    );


    if (fullName) return fullName;


    return [

        value(student, ["firstName", "firstname"], ""),

        value(student, ["middleName", "middlename"], ""),

        value(
            student,
            ["lastName", "lastname", "surname"],
            ""
        )

    ].filter(Boolean).join(" ");

}


function admissionNumber(student) {

    return value(

        student,

        [

            "admissionNumber",

            "admissionNo",

            "registrationNumber",

            "regNo",

            "studentNumber"

        ],

        "—"

    );

}


/* =====================================================
   7. SUBJECT INFORMATION
===================================================== */

function subjectId(subject) {

    return String(

        value(

            subject,

            ["id", "subjectId", "subjectID", "code"],

            ""

        )

    );

}


function subjectName(subject) {

    return value(

        subject,

        ["name", "subjectName", "title", "code"],

        "Unnamed Subject"

    );

}


/* =====================================================
   8. STUDENT DROPDOWN
===================================================== */

function populateStudentDropdown() {

    const select = get("studentSelect");

    if (!select) return;


    select.innerHTML = `

        <option value="">

            Choose a student

        </option>

    `;


    app.students.forEach(student => {

        const id = studentId(student);

        const option = document.createElement("option");

        option.value = id;

        option.textContent =

            studentName(student) +

            " (" +

            admissionNumber(student) +

            ")";


        select.appendChild(option);

    });


    if (!app.students.length) {

        select.innerHTML = `

            <option value="">

                No registered students found

            </option>

        `;

    }

}


/* =====================================================
   9. FIND PROCESSED STUDENT
===================================================== */

function findProcessedStudent(student) {

    const id = studentId(student);

    const admission = String(
        admissionNumber(student)
    );


    return app.processedResults.find(result => {

        const resultId = String(

            value(

                result,

                ["studentId", "studentID", "id"],

                ""

            )

        );


        const resultAdmission = String(

            value(

                result,

                [

                    "admissionNumber",

                    "admissionNo",

                    "registrationNumber",

                    "regNo"

                ],

                ""

            )

        );


        return (

            (id && resultId === id) ||

            (

                admission !== "—" &&

                admission === resultAdmission

            )

        );

    }) || null;

}


/* =====================================================
   10. SUBJECT RECORDS
===================================================== */

function subjectRecords(result) {

    if (!result) return [];


    return array(

        value(

            result,

            [

                "subjects",

                "subjectResults",

                "results",

                "courses",

                "subjectRecords"

            ],

            []

        )

    );

}


function findSubjectRecord(result, subject) {

    const id = subjectId(subject);

    const name = subjectName(subject).toLowerCase();


    return subjectRecords(result).find(record => {

        const recordId = String(

            value(

                record,

                ["subjectId", "subjectID", "id", "code"],

                ""

            )

        );


        const recordName = String(

            value(

                record,

                ["subjectName", "name", "subject", "title"],

                ""

            )

        ).toLowerCase();


        return (

            (id && id === recordId) ||

            name === recordName

        );

    }) || null;

}


/* =====================================================
   11. EXTRACT SCORES
===================================================== */

function extractScores(record) {

    if (!record) {

        return {

            ca1: null,

            ca2: null,

            exam: null,

            total: null,

            grade: "",

            remark: ""

        };

    }


    const scores = value(

        record,

        ["scores", "assessments", "components"],

        {}

    ) || {};


    return {

        ca1: number(

            value(

                scores,

                ["ca1", "CA1", "firstCA", "assessment1"],

                value(record, ["ca1", "CA1"], null)

            )

        ),


        ca2: number(

            value(

                scores,

                ["ca2", "CA2", "secondCA", "assessment2"],

                value(record, ["ca2", "CA2"], null)

            )

        ),


        exam: number(

            value(

                scores,

                ["exam", "Exam", "examination"],

                value(record, ["exam", "Exam"], null)

            )

        ),


        total: number(

            value(

                record,

                ["total", "score", "subjectTotal", "finalScore"],

                null

            )

        ),


        grade: value(

            record,

            ["grade", "letterGrade"],

            ""

        ),


        remark: value(

            record,

            ["remark", "remarks", "comment"],

            ""

        )

    };

}


/* =====================================================
   12. BUILD STUDENT RESULT
===================================================== */

function buildStudentResult(student) {

    const processed = findProcessedStudent(student);

    const records = [];


    app.subjects.forEach(subject => {

        const record = findSubjectRecord(
            processed,
            subject
        );


        const scores = extractScores(record);


        records.push({

            subjectName: subjectName(subject),

            ca1: scores.ca1,

            ca2: scores.ca2,

            exam: scores.exam,

            total: scores.total,

            grade: scores.grade,

            remark: scores.remark,

            available: Boolean(record)

        });

    });


    return {

        student,

        processed,

        subjects: records,


        aggregate: number(

            value(

                processed,

                [

                    "aggregate",

                    "totalAggregate",

                    "grandTotal",

                    "overallTotal"

                ],

                null

            )

        ),


        average: number(

            value(

                processed,

                [

                    "average",

                    "overallAverage",

                    "averageScore",

                    "percentage"

                ],

                null

            )

        ),


        position: value(

            processed,

            [

                "position",

                "classPosition",

                "overallPosition",

                "rank"

            ],

            ""

        ),


        teacherComment: value(

            processed,

            ["teacherComment", "classTeacherComment"],

            ""

        ),


        headComment: value(

            processed,

            ["headComment", "headTeacherComment", "principalComment"],

            ""

        ),


        missingSubjects: records.filter(

            subject => !subject.available

        ).length

    };

}


/* =====================================================
   13. SELECT STUDENT
===================================================== */

function selectStudent() {

    const select = get("studentSelect");

    if (!select || !select.value) {

        app.selectedStudent = null;

        updateSelectedStudentInformation();

        return;

    }


    app.selectedStudent = app.students.find(

        student => studentId(student) === select.value

    ) || null;


    updateSelectedStudentInformation();

}


function updateSelectedStudentInformation() {

    const student = app.selectedStudent;


    if (!student) {

        get("selectedStudentName").textContent = "—";

        get("selectedAdmissionNumber").textContent = "—";

        get("selectedResultStatus").textContent = "Not selected";

        return;

    }


    const processed = findProcessedStudent(student);


    get("selectedStudentName").textContent =
        studentName(student);


    get("selectedAdmissionNumber").textContent =
        admissionNumber(student);


    get("selectedResultStatus").textContent =

        processed

            ? "Processed"

            : "Not processed";

}


/* =====================================================
   14. SCHOOL INFORMATION
===================================================== */

function updateSchoolInformation() {

    const school = app.school;


    const name = value(

        school,

        ["schoolName", "name", "institutionName"],

        "School Name"

    );


    const address = value(

        school,

        ["address", "schoolAddress"],

        ""

    );


    const contact = value(

        school,

        ["phone", "contact", "phoneNumber", "email"],

        ""

    );


    const logo = value(

        school,

        ["logo", "schoolLogo", "logoUrl"],

        ""

    );


    get("printSchoolName").textContent = name;

    get("printSchoolAddress").textContent = address;

    get("printSchoolContact").textContent = contact;


    const image = get("printSchoolLogo");


    if (logo) {

        image.src = logo;

        image.hidden = false;

        image.onerror = function() {

            this.hidden = true;

        };

    } else {

        image.hidden = true;

        image.removeAttribute("src");

    }

}


/* =====================================================
   15. ACADEMIC INFORMATION
===================================================== */

function updatePrintAcademicInformation() {

    const session = value(

        app.academic,

        ["session", "academicSession", "year"],

        "—"

    );


    const term = value(

        app.academic,

        ["term", "academicTerm", "semester"],

        "—"

    );


    const className = value(

        app.academic,

        ["className", "class", "selectedClass"],

        "—"

    );


    get("printAcademicInformation").textContent =

        `Session: ${session} | Term: ${term} | Class: ${className}`;

}


/* =====================================================
   16. RENDER SUMMARY
===================================================== */

function renderSummary(items) {

    get("printSummary").innerHTML = items.map(item => `

        <div class="print-summary-item">

            <span>${safeText(item.label)}</span>

            <strong>${safeText(item.value)}</strong>

        </div>

    `).join("");

}


/* =====================================================
   17. RENDER STUDENT BROADSHEET
===================================================== */

function renderIndividualStudent() {

    const student = app.selectedStudent;


    if (!student) {

        showMessage(

            "studentValidation",

            "Please select a student first.",

            "warning"

        );

        return false;

    }


    const result = buildStudentResult(student);


    if (!result.processed) {

        showMessage(

            "studentValidation",

            "This student's result has not been processed. Please process the result first.",

            "error"

        );

        return false;

    }


    if (!app.subjects.length) {

        showMessage(

            "studentValidation",

            "No subjects were found in the academic workspace.",

            "error"

        );

        return false;

    }


    if (result.missingSubjects > 0) {

        showMessage(

            "studentValidation",

            `${result.missingSubjects} subject result(s) are missing.`,

            "warning"

        );

    } else {

        showMessage(

            "studentValidation",

            "Student academic record loaded successfully.",

            "success"

        );

    }


    get("previewTitle").textContent =
        "Student Broadsheet";


    get("printDocumentName").textContent =
        "INDIVIDUAL STUDENT BROADSHEET";


    get("printStudentInformation").style.display =
        "grid";


    get("printStudentName").textContent =
        studentName(student);


    get("printAdmissionNumber").textContent =
        admissionNumber(student);


    get("printStudentClass").textContent = value(

        app.academic,

        ["className", "class", "selectedClass"],

        "—"

    );


    const header = `

        <tr>

            <th>S/N</th>

            <th>Subject</th>

            <th>CA1</th>

            <th>CA2</th>

            <th>Exam</th>

            <th>Total</th>

            <th>Grade</th>

            <th>Remark</th>

        </tr>

    `;


    let body = "";


    result.subjects.forEach((subject, index) => {

        body += `

            <tr>

                <td>${index + 1}</td>

                <td>${safeText(subject.subjectName)}</td>

                <td>${displayNumber(subject.ca1)}</td>

                <td>${displayNumber(subject.ca2)}</td>

                <td>${displayNumber(subject.exam)}</td>

                <td>${displayNumber(subject.total)}</td>

                <td>${safeText(subject.grade || "—")}</td>

                <td>${safeText(subject.remark || "—")}</td>

            </tr>

        `;

    });


    get("printTableHead").innerHTML = header;

    get("printTableBody").innerHTML = body;

    get("printTableFoot").innerHTML = "";


    renderSummary([

        {

            label: "Aggregate",

            value: displayNumber(result.aggregate)

        },

        {

            label: "Average",

            value: result.average === null
                ? "—"
                : displayNumber(result.average) + "%"

        },

        {

            label: "Position",

            value: result.position || "—"

        },

        {

            label: "Total Subjects",

            value: app.subjects.length

        }

    ]);


    get("printTeacherComment").textContent =
        result.teacherComment || "—";


    get("printHeadComment").textContent =
        result.headComment || "—";


    return true;

}


/* =====================================================
   18. BUILD MASTER RECORDS
===================================================== */

function buildMasterRecords() {

    return app.students.map(student => {

        return buildStudentResult(student);

    });

}


/* =====================================================
   19. RENDER MASTER SHEET
===================================================== */

function renderMasterSheet() {

    if (!app.students.length) {

        showMessage(

            "masterValidation",

            "No registered students were found.",

            "error"

        );

        return false;

    }


    if (!app.subjects.length) {

        showMessage(

            "masterValidation",

            "No subjects were found in the academic workspace.",

            "error"

        );

        return false;

    }


    const records = buildMasterRecords();


    const incomplete = records.filter(

        record =>

            !record.processed ||

            record.missingSubjects > 0

    );


    if (incomplete.length) {

        showMessage(

            "masterValidation",

            `${incomplete.length} student record(s) are incomplete. Missing results will be shown as dashes.`,

            "warning"

        );

    } else {

        showMessage(

            "masterValidation",

            "Class master sheet loaded successfully.",

            "success"

        );

    }


    get("previewTitle").textContent =
        "Class Master Sheet";


    get("printDocumentName").textContent =
        "CLASS MASTER SHEET";


    get("printStudentInformation").style.display =
        "none";


    let header = `

        <tr>

            <th rowspan="2">S/N</th>

            <th rowspan="2">Student Name</th>

            <th rowspan="2">Admission No.</th>

    `;


    app.subjects.forEach(subject => {

        header += `

            <th colspan="3">

                ${safeText(subjectName(subject))}

            </th>

        `;

    });


    header += `

            <th rowspan="2">Aggregate</th>

            <th rowspan="2">Average</th>

            <th rowspan="2">Position</th>

        </tr>

        <tr>

    `;


    app.subjects.forEach(() => {

        header += `

            <th>CA</th>

            <th>Exam</th>

            <th>Total</th>

        `;

    });


    header += `</tr>`;


    let body = "";


    records.forEach((result, index) => {

        body += `

            <tr>

                <td>${index + 1}</td>

                <td>${safeText(studentName(result.student))}</td>

                <td>${safeText(admissionNumber(result.student))}</td>

        `;


        result.subjects.forEach(subject => {

            const combinedCA =

                subject.ca1 !== null ||

                subject.ca2 !== null

                    ? (subject.ca1 || 0) +
                      (subject.ca2 || 0)

                    : null;


            body += `

                <td>${displayNumber(combinedCA)}</td>

                <td>${displayNumber(subject.exam)}</td>

                <td>${displayNumber(subject.total)}</td>

            `;

        });


        body += `

                <td>${displayNumber(result.aggregate)}</td>

                <td>${result.average === null
                    ? "—"
                    : displayNumber(result.average)}</td>

                <td>${safeText(result.position || "—")}</td>

            </tr>

        `;

    });


    get("printTableHead").innerHTML = header;

    get("printTableBody").innerHTML = body;

    get("printTableFoot").innerHTML = "";


    renderSummary([

        {

            label: "Total Students",

            value: app.students.length

        },

        {

            label: "Total Subjects",

            value: app.subjects.length

        },

        {

            label: "Processed Records",

            value: records.filter(
                result => result.processed
            ).length

        },

        {

            label: "Incomplete Records",

            value: incomplete.length

        }

    ]);


    get("printTeacherComment").textContent = "—";

    get("printHeadComment").textContent = "—";


    return true;

}


/* =====================================================
   20. OPEN PREVIEW
===================================================== */

function openPreview(type) {

    app.documentType = type;


    updateSchoolInformation();

    updatePrintAcademicInformation();


    let successful = false;


    if (type === "student") {

        successful = renderIndividualStudent();

    } else {

        successful = renderMasterSheet();

    }


    if (!successful) return;


    const preview = get("documentPreview");


    preview.hidden = false;


    preview.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

}


/* =====================================================
   21. CLOSE PREVIEW
===================================================== */

function closePreview() {

    const preview = get("documentPreview");

    if (preview) {

        preview.hidden = true;

    }

}


/* =====================================================
   22. PRINT DOCUMENT
===================================================== */

function printPDF() {

    let successful = false;


    if (app.documentType === "student") {

        successful = renderIndividualStudent();

    } else {

        successful = renderMasterSheet();

    }


    if (!successful) return;


    window.print();

}


/* =====================================================
   23. REFRESH APPLICATION
===================================================== */

function refreshApplication() {

    loadWorkspace();

    populateStudentDropdown();

    app.selectedStudent = null;

    updateSelectedStudentInformation();


    showMessage(

        "studentValidation",

        "Academic records refreshed successfully.",

        "success"

    );

}


/* =====================================================
   24. EVENT LISTENERS
===================================================== */

function initialiseEvents() {


    get("studentSelect").addEventListener(

        "change",

        selectStudent

    );


    get("previewStudent").addEventListener(

        "click",

        () => openPreview("student")

    );


    get("downloadStudent").addEventListener(

        "click",

        () => {

            if (!app.selectedStudent) {

                showMessage(

                    "studentValidation",

                    "Please select a student first.",

                    "warning"

                );

                return;

            }


            openPreview("student");


            if (!get("documentPreview").hidden) {

                printPDF();

            }

        }

    );


    get("previewMaster").addEventListener(

        "click",

        () => openPreview("master")

    );


    get("downloadMaster").addEventListener(

        "click",

        () => {

            openPreview("master");


            if (!get("documentPreview").hidden) {

                printPDF();

            }

        }

    );


    get("closePreview").addEventListener(

        "click",

        closePreview

    );


    get("closePreviewBottom").addEventListener(

        "click",

        closePreview

    );


    get("printDocument").addEventListener(

        "click",

        printPDF

    );

}


/* =====================================================
   25. INITIALISE APPLICATION
===================================================== */

function initialiseApplication() {

    loadWorkspace();

    populateStudentDropdown();

    initialiseEvents();

    updateSelectedStudentInformation();


    console.log(

        "BetterResults Broadsheet and Master Sheet loaded successfully."

    );

}


document.addEventListener(

    "DOMContentLoaded",

    initialiseApplication

);