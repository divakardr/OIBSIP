
const STORAGE_KEY = "secureAuthUsers";

// Get HTML elements
const authSection = document.getElementById("authSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const showRegisterBtn = document.getElementById("showRegister");
const showLoginBtn = document.getElementById("showLogin");
const logoutBtn = document.getElementById("logoutBtn");

// Message helper
function showMessage(elementId, message, type) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = "message " + type;
}

// Get registered users
function getUsers() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

// Save registered users
function saveUsers(users) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

// Hash password using SHA-256
async function hashPassword(password) {
    if (!window.crypto || !window.crypto.subtle) {
        throw new Error("SECURE_CONTEXT_REQUIRED");
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(password);

    const hashBuffer = await crypto.subtle.digest("SHA-256", data);

    const hashArray = Array.from(new Uint8Array(hashBuffer));

    return hashArray
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

// Switch to registration form
showRegisterBtn.addEventListener("click", () => {
    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");

    document.getElementById("loginMessage").textContent = "";
});

// Switch to login form
showLoginBtn.addEventListener("click", () => {
    registerForm.classList.add("hidden");
    loginForm.classList.remove("hidden");

    document.getElementById("registerMessage").textContent = "";
});

// Registration
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Check name
    if (name.length < 2) {
        showMessage("registerMessage", "Please enter a valid name.", "error");
        return;
    }

    // Password validation
    const passwordPattern = /^(?=.*\d).{8,}$/;

    if (!passwordPattern.test(password)) {
        showMessage(
            "registerMessage",
            "Password must contain at least 8 characters and one number.",
            "error"
        );
        return;
    }

    // Confirm password
    if (password !== confirmPassword) {
        showMessage("registerMessage", "Passwords do not match.", "error");
        return;
    }

    const users = getUsers();

    // Check duplicate email
    const existingUser = users.find(user => user.email === email);

    if (existingUser) {
        showMessage(
            "registerMessage",
            "An account with this email already exists.",
            "error"
        );
        return;
    }

    try {
        const passwordHash = await hashPassword(password);

        const newUser = {
            id: crypto.randomUUID(),
            name: name,
            email: email,
            passwordHash: passwordHash,
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        saveUsers(users);

        showMessage(
            "registerMessage",
            "Account created successfully! Please login.",
            "success"
        );

        registerForm.reset();

        setTimeout(() => {
            registerForm.classList.add("hidden");
            loginForm.classList.remove("hidden");
            document.getElementById("loginEmail").value = email;
        }, 1000);

    } catch (error) {
        showMessage(
            "registerMessage",
            error.message === "SECURE_CONTEXT_REQUIRED"
                ? "Please run this website using VS Code Live Server or HTTPS."
                : "Unable to create your account. Please try again.",
            "error"
        );
    }
});

// Login
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    try {
        const passwordHash = await hashPassword(password);
        const users = getUsers();

        const user = users.find(
            item => item.email === email && item.passwordHash === passwordHash
        );

        if (!user) {
            showMessage(
                "loginMessage",
                "Invalid email or password. Please try again.",
                "error"
            );
            return;
        }

        // Store only the logged-in user's ID in this browser session
        sessionStorage.setItem("secureAuthSession", user.id);

        loginForm.reset();
        showDashboard(user);

    } catch (error) {
        showMessage(
            "loginMessage",
            error.message === "SECURE_CONTEXT_REQUIRED"
                ? "Please run this website using VS Code Live Server or HTTPS."
                : "Unable to login. Please try again.",
            "error"
        );
    }
});

// Show protected dashboard
function showDashboard(user) {
    authSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");

    document.getElementById("userName").textContent = user.name;
    document.getElementById("dashboardName").textContent = user.name;
    document.getElementById("dashboardEmail").textContent = user.email;
}

// Logout
logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem("secureAuthSession");

    dashboardSection.classList.add("hidden");
    authSection.classList.remove("hidden");

    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");

    loginForm.reset();
    registerForm.reset();

    showMessage("loginMessage", "You have logged out successfully.", "success");
});

// Check login session when page loads
function checkSession() {
    const sessionId = sessionStorage.getItem("secureAuthSession");

    if (!sessionId) {
        return;
    }

    const users = getUsers();

    const loggedInUser = users.find(user => user.id === sessionId);

    if (loggedInUser) {
        showDashboard(loggedInUser);
    } else {
        sessionStorage.removeItem("secureAuthSession");
    }
}

// Start application
checkSession();
