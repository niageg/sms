// GET HTML ELEMENTS

const password = document.getElementById("password");

const togglePassword = document.getElementById("togglePassword");

const username = document.getElementById("username");

const loginForm = document.getElementById("loginForm");

const message = document.getElementById("message");


// 1. SHOW / HIDE PASSWORD

togglePassword.addEventListener("click", function() {

    if (password.type === "password") {

        password.type = "text";

        togglePassword.textContent = "Hide";

        togglePassword.setAttribute("aria-label", "Hide password");

    } else {

        password.type = "password";

        togglePassword.textContent = "Show";

        togglePassword.setAttribute("aria-label", "Show password");

    }

});


// 2. LOGIN FORM VALIDATION

loginForm.addEventListener("submit", function(event) {

    // Stop page from refreshing
    event.preventDefault();


    // GET USER INPUTS

    const user = username.value.trim();

    const pass = password.value.trim();


    // CLEAR OLD MESSAGE

    message.className = "";

    message.textContent = "";


    // CHECK EMPTY FIELDS

    if (user === "" && pass === "") {

        showError("Please enter your email/phone number and password.");

    }

    else if (user === "") {

        showError("Please enter your email address or phone number.");

    }

    else if (pass === "") {

        showError("Please enter your password.");

    }

    // CHECK PASSWORD LENGTH

    else if (pass.length < 6) {

        showError("Password must contain at least 6 characters.");

    }

    // SUCCESS POP-UP MESSAGE

    else {

        alert("Welcome to BetterSchool, " + user + "!");

    }

});


// 3. ERROR MESSAGE FUNCTION

function showError(text) {

    message.className = "error";

    message.textContent = text;

}