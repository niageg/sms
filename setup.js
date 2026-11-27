/* =========================================
   BETTERRESULTS SCHOOL SETUP
========================================= */


/* =========================================
   APPLICATION STATE
========================================= */

const STORAGE_KEY = "betterResultsSchoolSetup";

let currentStep = 1;

let schoolLogoData = "";
let teacherSignatureData = "";
let principalSignatureData = "";
let schoolStampData = "";

let savedConfiguration = null;

let isEditing = false;


/* REGISTERED TEACHER */

const registeredTeacher = {
    name: "Nasiru Ibrahim",
    id: "TCH001"
};


/* =========================================
   ELEMENT SELECTORS
========================================= */

const wizardCard = document.getElementById("wizardCard");

const setupForm = document.getElementById("setupForm");

const completionScreen =
    document.getElementById("completionScreen");

const previousBtn =
    document.getElementById("previousBtn");

const nextBtn =
    document.getElementById("nextBtn");

const saveBtn =
    document.getElementById("saveBtn");

const progressFill =
    document.getElementById("progressFill");


/* =========================================
   DEFAULT GRADING TEMPLATE
========================================= */

const defaultGrades = [

    {
        grade: "A",
        min: 70,
        max: 100,
        remark: "Excellent"
    },

    {
        grade: "B",
        min: 60,
        max: 69,
        remark: "Very Good"
    },

    {
        grade: "C",
        min: 50,
        max: 59,
        remark: "Good"
    },

    {
        grade: "D",
        min: 45,
        max: 49,
        remark: "Fair"
    },

    {
        grade: "E",
        min: 40,
        max: 44,
        remark: "Pass"
    },

    {
        grade: "F",
        min: 0,
        max: 39,
        remark: "Fail"
    }

];


/* =========================================
   STEP NAVIGATION
========================================= */

function showStep(step) {

    currentStep = step;

    document.querySelectorAll(".wizard-step").forEach(
        section => {

            section.classList.remove("active");

        }
    );

    document.querySelector(
        `[data-page="${step}"]`
    ).classList.add("active");


    /* UPDATE PROGRESS */

    const percentage = step * 25;

    progressFill.style.width = percentage + "%";

    document.getElementById("stepCounter").textContent =
        `STEP ${step} OF 4`;

    document.getElementById("stepPercentage").textContent =
        `${percentage}% completed`;


    /* UPDATE STEP INDICATORS */

    document.querySelectorAll(".step-indicator").forEach(
        indicator => {

            const number =
                Number(indicator.dataset.step);

            indicator.classList.remove(
                "active",
                "completed"
            );

            if (number === step) {

                indicator.classList.add("active");

            }

            if (number < step) {

                indicator.classList.add("completed");

            }

        }
    );


    previousBtn.disabled = step === 1;

    nextBtn.classList.toggle("hidden", step === 4);

    saveBtn.classList.toggle("hidden", step !== 4);

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


previousBtn.addEventListener("click", function() {

    if (currentStep > 1) {

        showStep(currentStep - 1);

    }

});


nextBtn.addEventListener("click", function() {

    if (!validateStep(currentStep)) {

        return;

    }

    if (currentStep < 4) {

        showStep(currentStep + 1);

    }

});


/* =========================================
   VALIDATION
========================================= */

function validateStep(step) {

    if (step === 1) {

        return validateSchoolInformation();

    }

    if (step === 2) {

        return validateAssessment();

    }

    if (step === 3) {

        return validateGrading();

    }

    if (step === 4) {

        return validateReportConfiguration();

    }

    return true;

}


function validateSchoolInformation() {

    const requiredFields = [

        "schoolName",
        "schoolAddress",
        "schoolPhone"

    ];

    for (const id of requiredFields) {

        const input = document.getElementById(id);

        if (!input.value.trim()) {

            input.focus();

            alert("Please complete all required school information.");

            return false;

        }

    }


    const email =
        document.getElementById("schoolEmail").value.trim();

    if (email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

        alert("Please enter a valid school email address.");

        return false;

    }


    const phone =
        document.getElementById("schoolPhone").value.trim();

    if (!/^\+?[0-9\s()-]{7,20}$/.test(phone)) {

        alert("Please enter a valid school phone number.");

        return false;

    }


    const website =
        document.getElementById("schoolWebsite").value.trim();

    if (website) {

        try {

            const parsed = new URL(website);

            if (!["http:", "https:"].includes(parsed.protocol)) {
                throw new Error("Invalid protocol");
            }

        } catch {

            alert("Please enter a valid website URL, including https://");

            return false;

        }

    }

    return true;

}


/* =========================================
   IMAGE UPLOAD SYSTEM
========================================= */

function uploadImage(inputId, previewId, callback, maxSize = 2) {

    const input = document.getElementById(inputId);

    const preview = document.getElementById(previewId);

    input.addEventListener("change", function() {

        const file = input.files[0];

        if (!file) return;


        if (!file.type.startsWith("image/")) {

            alert("Please select a valid image file.");

            input.value = "";

            return;

        }


        if (file.size > maxSize * 1024 * 1024) {

            alert(`Image must not exceed ${maxSize}MB.`);

            input.value = "";

            return;

        }


        const reader = new FileReader();

        reader.onload = function(event) {

            const imageData = event.target.result;

            callback(imageData);

            preview.innerHTML = "";

            const img = document.createElement("img");

            img.src = imageData;

            img.alt = "Uploaded image preview";

            preview.appendChild(img);

            updateSaveStatus();

        };

        reader.onerror = function() {

            alert("Unable to read this image. Please try again.");

        };

        reader.readAsDataURL(file);

    });

}


/* SCHOOL LOGO */

uploadImage(
    "schoolLogo",
    "schoolLogoPreview",
    data => schoolLogoData = data
);


/* TEACHER SIGNATURE */

uploadImage(
    "teacherSignature",
    "teacherSignaturePreview",
    data => teacherSignatureData = data
);


/* PRINCIPAL SIGNATURE */

uploadImage(
    "principalSignature",
    "principalSignaturePreview",
    data => principalSignatureData = data
);


/* SCHOOL STAMP */

uploadImage(
    "schoolStamp",
    "schoolStampPreview",
    data => schoolStampData = data
);


/* =========================================
   ASSESSMENT STRUCTURE
========================================= */

const assessmentRadios =
    document.querySelectorAll('[name="assessmentType"]');

const ca1Input = document.getElementById("ca1");

const ca2Input = document.getElementById("ca2");

const examInput = document.getElementById("exam");

const secondCAField =
    document.querySelector(".second-ca-field");


assessmentRadios.forEach(radio => {

    radio.addEventListener("change", function() {

        const twoCA = this.value === "twoCA";

        secondCAField.classList.toggle("hidden", !twoCA);

        ca2Input.disabled = !twoCA;

        document.querySelectorAll(".assessment-option").forEach(
            option => option.classList.remove("selected")
        );

        this.closest(".assessment-option")
            .classList.add("selected");

        calculateAssessment();

    });

});


/* CALCULATE TOTAL */

function calculateAssessment() {

    const type = document.querySelector(
        '[name="assessmentType"]:checked'
    ).value;

    const ca1 = Number(ca1Input.value) || 0;

    const ca2 = type === "twoCA"
        ? Number(ca2Input.value) || 0
        : 0;

    const exam = Number(examInput.value) || 0;

    const total = ca1 + ca2 + exam;

    document.getElementById("totalMarks").textContent =
        `${total} / 100`;


    const message =
        document.getElementById("assessmentMessage");

    if (total === 100) {

        message.textContent = "Assessment structure is valid.";

        message.style.color = "#16A34A";

    } else {

        message.textContent =
            "Adjust your maximum marks until the total equals 100.";

        message.style.color = "#DC2626";

    }

}


[ca1Input, ca2Input, examInput].forEach(input => {

    input.addEventListener("input", calculateAssessment);

});


function validateAssessment() {

    const type = document.querySelector(
        '[name="assessmentType"]:checked'
    ).value;

    const ca1 = Number(ca1Input.value);

    const ca2 = type === "twoCA"
        ? Number(ca2Input.value)
        : 0;

    const exam = Number(examInput.value);

    const values = type === "twoCA"
        ? [ca1, ca2, exam]
        : [ca1, exam];

    const validValues = values.every(value =>
        Number.isInteger(value) && value > 0 && value <= 100
    );

    const total = ca1 + ca2 + exam;

    const error =
        document.getElementById("assessmentError");

    if (!validValues || total !== 100) {

        error.textContent =
            "Please enter valid positive whole-number maximum marks. The combined maximum must equal 100.";

        return false;

    }

    error.textContent = "";

    return true;

}


/* =========================================
   GRADING SYSTEM
========================================= */

const gradeTableBody =
    document.getElementById("gradeTableBody");


function renderGrades(grades) {

    gradeTableBody.innerHTML = "";

    grades.forEach((grade, index) => {

        const row = document.createElement("tr");

        const fields = [
            ["grade", grade.grade],
            ["min", grade.min],
            ["max", grade.max],
            ["remark", grade.remark]
        ];

        fields.forEach(([field, value]) => {

            const td = document.createElement("td");

            const input = document.createElement("input");

            input.type = field === "grade" ||
                         field === "remark"
                ? "text"
                : "number";

            input.className = `grade-${field}`;

            input.value = value;

            if (field === "min" || field === "max") {

                input.min = 0;

                input.max = 100;

                input.step = 1;

            }

            input.addEventListener("input", function() {

                updateSaveStatus();

            });

            td.appendChild(input);

            row.appendChild(td);

        });


        const actionCell = document.createElement("td");

        const removeButton =
            document.createElement("button");

        removeButton.type = "button";

        removeButton.className = "remove-grade";

        removeButton.textContent = "×";

        removeButton.title = "Remove grade";

        removeButton.addEventListener("click", function() {

            row.remove();

            updateSaveStatus();

        });

        actionCell.appendChild(removeButton);

        row.appendChild(actionCell);

        gradeTableBody.appendChild(row);

    });

}


renderGrades(defaultGrades);


/* ADD GRADE */

document.getElementById("addGradeBtn")
    .addEventListener("click", function() {

        const grades = collectGrades();

        grades.push({

            grade: "",

            min: 0,

            max: 0,

            remark: ""

        });

        renderGrades(grades);

    });


/* GET GRADE DATA */

function collectGrades() {

    return Array.from(
        gradeTableBody.querySelectorAll("tr")
    ).map(row => ({

        grade: row.querySelector(".grade-grade").value.trim(),

        min: Number(row.querySelector(".grade-min").value),

        max: Number(row.querySelector(".grade-max").value),

        remark: row.querySelector(".grade-remark").value.trim()

    }));

}


/* GRADING OPTION */

document.querySelectorAll('[name="gradingType"]')
    .forEach(radio => {

        radio.addEventListener("change", function() {

            document.querySelectorAll(".grading-option")
                .forEach(option =>
                    option.classList.remove("selected")
                );

            this.closest(".grading-option")
                .classList.add("selected");

            if (this.value === "recommended") {

                renderGrades(defaultGrades);

            }

            updateSaveStatus();

        });

    });


/* VALIDATE GRADES */

function validateGrading() {

    const error =
        document.getElementById("gradingError");

    const grades = collectGrades();

    if (grades.length === 0) {

        error.textContent = "Add at least one grade.";

        return false;

    }


    for (const grade of grades) {

        if (!grade.grade ||
            !grade.remark ||
            !Number.isInteger(grade.min) ||
            !Number.isInteger(grade.max) ||
            grade.min < 0 ||
            grade.max > 100 ||
            grade.min > grade.max) {

            error.textContent =
                "Check your grade names, remarks and score ranges. Scores must be whole numbers between 0 and 100.";

            return false;

        }

    }


    const sorted = [...grades].sort(
        (a, b) => a.min - b.min
    );


    /* CHECK COMPLETE COVERAGE */

    if (sorted[0].min !== 0 ||
        sorted[sorted.length - 1].max !== 100) {

        error.textContent =
            "Your grading system must cover all scores from 0 to 100.";

        return false;

    }


    for (let i = 0; i < sorted.length - 1; i++) {

        if (sorted[i].max + 1 !== sorted[i + 1].min) {

            error.textContent =
                "Your grading system contains overlapping or missing score ranges.";

            return false;

        }

    }


    const gradeNames = grades.map(g => g.grade.toUpperCase());

    if (new Set(gradeNames).size !== gradeNames.length) {

        error.textContent =
            "Each grade must have a unique grade name.";

        return false;

    }


    error.textContent = "";

    return true;

}


/* =========================================
   REPORT CONFIGURATION
========================================= */

document.getElementById("classMasterName").value =
    registeredTeacher.name;


function validateReportConfiguration() {

    const principal =
        document.getElementById("principalName").value.trim();

    const resumption =
        document.getElementById("resumptionDate").value;

    if (!principal) {

        alert("Please enter the Headmaster/Principal's name.");

        return false;

    }

    if (!resumption) {

        alert("Please select the next term resumption date.");

        return false;

    }

    const date = new Date(resumption + "T00:00:00");

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    if (Number.isNaN(date.getTime()) || date <= today) {

        alert("Please select a valid future resumption date.");

        return false;

    }

    return true;

}


/* =========================================
   COLLECT CONFIGURATION
========================================= */

function collectConfiguration() {

    return {

        schoolInformation: {

            logo: schoolLogoData,

            name: document.getElementById("schoolName").value.trim(),

            address: document.getElementById("schoolAddress").value.trim(),

            phone: document.getElementById("schoolPhone").value.trim(),

            email: document.getElementById("schoolEmail").value.trim(),

            website: document.getElementById("schoolWebsite").value.trim()

        },


        assessment: {

            type: document.querySelector(
                '[name="assessmentType"]:checked'
            ).value,

            ca1: Number(ca1Input.value),

            ca2: document.querySelector(
                '[name="assessmentType"]:checked'
            ).value === "twoCA"
                ? Number(ca2Input.value)
                : 0,

            examination: Number(examInput.value),

            total: Number(ca1Input.value) +
                   (document.querySelector(
                       '[name="assessmentType"]:checked'
                   ).value === "twoCA"
                       ? Number(ca2Input.value)
                       : 0) +
                   Number(examInput.value)

        },


        grading: {

            type: document.querySelector(
                '[name="gradingType"]:checked'
            ).value,

            grades: collectGrades()

        },


        reportConfiguration: {

            principalName: document.getElementById("principalName").value.trim(),

            classMasterName: registeredTeacher.name,

            teacherSignature: teacherSignatureData,

            principalSignature: principalSignatureData,

            schoolStamp: schoolStampData,

            resumptionDate: document.getElementById("resumptionDate").value

        },


        teacher: registeredTeacher,

        setupCompleted: true,

        updatedAt: new Date().toISOString()

    };

}


/* =========================================
   SAVE CONFIGURATION
========================================= */

setupForm.addEventListener("submit", function(event) {

    event.preventDefault();

    if (!validateStep(4)) {

        return;

    }

    const configuration = collectConfiguration();

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(configuration)
        );

        savedConfiguration = configuration;

        showCompletion(configuration);

    } catch (error) {

        console.error(error);

        alert(
            "Unable to save your configuration. Your uploaded images may be too large for browser storage. Please use smaller images."
        );

    }

});


/* =========================================
   COMPLETION SCREEN
========================================= */

function showCompletion(configuration) {

    wizardCard.classList.add("hidden");

    completionScreen.classList.remove("hidden");


    document.getElementById("completedSchoolName")
        .textContent = configuration.schoolInformation.name;


    document.getElementById("completedAssessment")
        .textContent =
        configuration.assessment.type === "oneCA"
            ? "One CA + Examination"
            : "Two CA + Examination";


    document.getElementById("completedGrading")
        .textContent =
        configuration.grading.type === "recommended"
            ? "Recommended Template"
            : "Custom Grading System";


    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


/* =========================================
   EDIT CONFIGURATION
========================================= */

document.getElementById("editConfigurationBtn")
    .addEventListener("click", function() {

        isEditing = true;

        completionScreen.classList.add("hidden");

        wizardCard.classList.remove("hidden");

        showStep(1);

    });


/* =========================================
   DASHBOARD REDIRECTION
========================================= */

document.getElementById("dashboardBtn")
    .addEventListener("click", function() {

        window.location.href = "dashboard.html";

    });


/* =========================================
   RESTORE SAVED CONFIGURATION
========================================= */

function restoreConfiguration(data) {

    if (!data) return;


    const school = data.schoolInformation || {};

    const assessment = data.assessment || {};

    const grading = data.grading || {};

    const report = data.reportConfiguration || {};


    /* SCHOOL INFORMATION */

    document.getElementById("schoolName").value =
        school.name || "";

    document.getElementById("schoolAddress").value =
        school.address || "";

    document.getElementById("schoolPhone").value =
        school.phone || "";

    document.getElementById("schoolEmail").value =
        school.email || "";

    document.getElementById("schoolWebsite").value =
        school.website || "";


    schoolLogoData = school.logo || "";


    if (schoolLogoData) {

        const preview = document.getElementById("schoolLogoPreview");

        preview.innerHTML =
            `<img src="${schoolLogoData}" alt="School logo">`;

    }


    /* ASSESSMENT */

    const assessmentRadio =
        document.querySelector(
            `[name="assessmentType"][value="${assessment.type}"]`
        );

    if (assessmentRadio) {

        assessmentRadio.checked = true;

        assessmentRadio.dispatchEvent(new Event("change"));

    }


    ca1Input.value = assessment.ca1 ?? 30;

    ca2Input.value = assessment.ca2 ?? 20;

    examInput.value = assessment.examination ?? 70;

    calculateAssessment();


    /* GRADING */

    const gradingRadio =
        document.querySelector(
            `[name="gradingType"][value="${grading.type}"]`
        );

    if (gradingRadio) {

        gradingRadio.checked = true;

        gradingRadio.dispatchEvent(new Event("change"));

    }

    renderGrades(grading.grades || defaultGrades);


    /* REPORT CONFIGURATION */

    document.getElementById("principalName").value =
        report.principalName || "";

    document.getElementById("classMasterName").value =
        registeredTeacher.name;

    document.getElementById("resumptionDate").value =
        report.resumptionDate || "";


    teacherSignatureData = report.teacherSignature || "";

    principalSignatureData = report.principalSignature || "";

    schoolStampData = report.schoolStamp || "";


    restorePreview(
        "teacherSignaturePreview",
        teacherSignatureData,
        "No signature uploaded"
    );

    restorePreview(
        "principalSignaturePreview",
        principalSignatureData,
        "No signature uploaded"
    );

    restorePreview(
        "schoolStampPreview",
        schoolStampData,
        "STAMP"
    );

}


function restorePreview(id, data, fallback) {

    const preview = document.getElementById(id);

    if (data) {

        preview.innerHTML =
            `<img src="${data}" alt="Uploaded image">`;

    } else {

        preview.textContent = fallback;

    }

}


/* =========================================
   AUTO-RESTORE ON PAGE LOAD
========================================= */

function initialiseSetup() {

    document.getElementById("classMasterName").value =
        registeredTeacher.name;

    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {

        try {

            savedConfiguration = JSON.parse(saved);

            restoreConfiguration(savedConfiguration);

            showCompletion(savedConfiguration);

        } catch (error) {

            console.error("Unable to restore configuration:", error);

            localStorage.removeItem(STORAGE_KEY);

        }

    } else {

        showStep(1);

    }

}


/* =========================================
   SAVE STATUS
========================================= */

function updateSaveStatus() {

    document.getElementById("saveStatus").textContent =
        "Changes will be saved when you complete setup.";

}


initialiseSetup();