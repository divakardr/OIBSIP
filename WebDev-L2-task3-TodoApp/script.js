
/* ===================================
   TASKFLOW - TODO APPLICATION
   Developed by Divakar DR
=================================== */


/* ===================================
   1. GET HTML ELEMENTS
=================================== */

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTaskBtn");

const pendingTasks = document.getElementById("pendingTasks");
const completedTasks = document.getElementById("completedTasks");

const pendingCount = document.getElementById("pendingCount");
const completedCount = document.getElementById("completedCount");

const totalCount = document.getElementById("totalCount");
const pendingStat = document.getElementById("pendingStat");
const completedStat = document.getElementById("completedStat");

const progressText = document.getElementById("progressText");
const currentDate = document.getElementById("currentDate");

const inputError = document.getElementById("inputError");

const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const editTaskInput = document.getElementById("editTaskInput");

const closeModal = document.getElementById("closeModal");
const cancelEdit = document.getElementById("cancelEdit");

const toast = document.getElementById("toast");


/* ===================================
   2. APPLICATION DATA
=================================== */

const STORAGE_KEY = "taskflow_tasks_v1";

let tasks = loadTasks();

let editingTaskId = null;
let toastTimer = null;


/* ===================================
   3. LOAD TASKS FROM LOCAL STORAGE
=================================== */

function loadTasks() {

    try {

        const savedTasks = localStorage.getItem(STORAGE_KEY);

        if (!savedTasks) {
            return [];
        }

        const parsedTasks = JSON.parse(savedTasks);

        if (!Array.isArray(parsedTasks)) {
            return [];
        }

        return parsedTasks.filter(task => {

            return (
                task &&
                typeof task.id === "string" &&
                typeof task.text === "string" &&
                typeof task.completed === "boolean" &&
                typeof task.createdAt === "string"
            );

        });

    } catch (error) {

        console.error("Unable to load tasks:", error);

        return [];

    }

}


/* ===================================
   4. SAVE TASKS
=================================== */

function saveTasks() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(tasks)
        );

    } catch (error) {

        console.error("Unable to save tasks:", error);

        showToast("Unable to save tasks. Check browser storage.");

    }

}


/* ===================================
   5. FORMAT DATE AND TIME
=================================== */

function formatDate(dateString) {

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Unknown date";
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });

}


/* ===================================
   6. SHOW CURRENT DATE
=================================== */

function displayCurrentDate() {

    const today = new Date();

    currentDate.textContent = today.toLocaleDateString(
        "en-IN",
        {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );

}


/* ===================================
   7. SHOW NOTIFICATION
=================================== */

function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 2500);

}


/* ===================================
   8. ADD NEW TASK
=================================== */

taskForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const taskText = taskInput.value.trim();

    inputError.textContent = "";

    if (taskText === "") {

        inputError.textContent = "Please enter a task.";

        taskInput.focus();

        return;

    }

    const newTask = {

        id: generateTaskId(),

        text: taskText,

        completed: false,

        createdAt: new Date().toISOString(),

        completedAt: null

    };

    tasks.unshift(newTask);

    saveTasks();

    renderTasks();

    taskForm.reset();

    taskInput.focus();

    showToast("Task added successfully!");

});


/* ===================================
   9. GENERATE UNIQUE TASK ID
=================================== */

function generateTaskId() {

    if (window.crypto && window.crypto.randomUUID) {

        return window.crypto.randomUUID();

    }

    return (
        Date.now().toString() +
        Math.random().toString(36).slice(2)
    );

}


/* ===================================
   10. MARK TASK COMPLETE / PENDING
=================================== */

function toggleTask(taskId) {

    const task = tasks.find(task => task.id === taskId);

    if (!task) {
        return;
    }

    task.completed = !task.completed;

    if (task.completed) {

        task.completedAt = new Date().toISOString();

        showToast("Congratulations! Task completed.");

    } else {

        task.completedAt = null;

        showToast("Task moved to pending.");

    }

    saveTasks();

    renderTasks();

}


/* ===================================
   11. DELETE TASK
=================================== */

function deleteTask(taskId) {

    const taskIndex = tasks.findIndex(
        task => task.id === taskId
    );

    if (taskIndex === -1) {
        return;
    }

    tasks.splice(taskIndex, 1);

    saveTasks();

    renderTasks();

    showToast("Task deleted successfully.");

}


/* ===================================
   12. OPEN EDIT MODAL
=================================== */

function openEditModal(taskId) {

    const task = tasks.find(task => task.id === taskId);

    if (!task) {
        return;
    }

    editingTaskId = taskId;

    editTaskInput.value = task.text;

    editModal.classList.add("active");

    editTaskInput.focus();

}


/* ===================================
   13. CLOSE EDIT MODAL
=================================== */

function closeEditModal() {

    editModal.classList.remove("active");

    editingTaskId = null;

    editForm.reset();

}


/* ===================================
   14. SAVE EDITED TASK
=================================== */

editForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const updatedText = editTaskInput.value.trim();

    if (!updatedText) {

        showToast("Task cannot be empty.");

        editTaskInput.focus();

        return;

    }

    const task = tasks.find(
        task => task.id === editingTaskId
    );

    if (!task) {
        closeEditModal();
        return;
    }

    task.text = updatedText;

    saveTasks();

    renderTasks();

    closeEditModal();

    showToast("Task updated successfully!");

});


/* ===================================
   15. MODAL BUTTON EVENTS
=================================== */

closeModal.addEventListener("click", closeEditModal);

cancelEdit.addEventListener("click", closeEditModal);


editModal.addEventListener("click", function(event) {

    if (event.target === editModal) {

        closeEditModal();

    }

});


document.addEventListener("keydown", function(event) {

    if (
        event.key === "Escape" &&
        editModal.classList.contains("active")
    ) {

        closeEditModal();

    }

});


/* ===================================
   16. CREATE TASK CARD
=================================== */

function createTaskCard(task) {

    const card = document.createElement("article");

    card.className = task.completed
        ? "task-card completed-task"
        : "task-card";


    /* TOP SECTION */

    const taskTop = document.createElement("div");

    taskTop.className = "task-top";


    /* CHECKBOX */

    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";

    checkbox.className = "task-checkbox";

    checkbox.checked = task.completed;

    checkbox.setAttribute(
        "aria-label",
        task.completed
            ? "Move task to pending"
            : "Mark task complete"
    );

    checkbox.addEventListener("change", function() {

        toggleTask(task.id);

    });


    /* TASK CONTENT */

    const taskContent = document.createElement("div");

    taskContent.className = "task-content";


    const taskText = document.createElement("p");

    taskText.className = "task-text";

    taskText.textContent = task.text;


    /* TIMESTAMP */

    const taskTime = document.createElement("p");

    taskTime.className = "task-time";

    taskTime.textContent = "Added: " + formatDate(task.createdAt);


    if (task.completed && task.completedAt) {

        taskTime.textContent +=
            " | Completed: " + formatDate(task.completedAt);

    }


    taskContent.appendChild(taskText);

    taskContent.appendChild(taskTime);


    taskTop.appendChild(checkbox);

    taskTop.appendChild(taskContent);


    /* ACTION BUTTONS */

    const actions = document.createElement("div");

    actions.className = "task-actions";


    /* COMPLETE BUTTON */

    const completeButton = document.createElement("button");

    completeButton.type = "button";

    completeButton.className = "task-action-btn complete-btn";

    completeButton.textContent = task.completed
        ? "↩ Move to Pending"
        : "✓ Mark Complete";

    completeButton.addEventListener("click", function() {

        toggleTask(task.id);

    });


    /* EDIT BUTTON */

    const editButton = document.createElement("button");

    editButton.type = "button";

    editButton.className = "task-action-btn edit-btn";

    editButton.textContent = "✎ Edit";

    editButton.addEventListener("click", function() {

        openEditModal(task.id);

    });


    /* DELETE BUTTON */

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";

    deleteButton.className = "task-action-btn delete-btn";

    deleteButton.textContent = "✕ Delete";

    deleteButton.addEventListener("click", function() {

        deleteTask(task.id);

    });


    actions.appendChild(completeButton);

    actions.appendChild(editButton);

    actions.appendChild(deleteButton);


    card.appendChild(taskTop);

    card.appendChild(actions);


    return card;

}


/* ===================================
   17. EMPTY STATE
=================================== */

function createEmptyState(title, message, icon) {

    const emptyState = document.createElement("div");

    emptyState.className = "empty-state";


    const iconElement = document.createElement("div");

    iconElement.className = "empty-icon";

    iconElement.textContent = icon;


    const titleElement = document.createElement("h3");

    titleElement.textContent = title;


    const messageElement = document.createElement("p");

    messageElement.textContent = message;


    emptyState.appendChild(iconElement);

    emptyState.appendChild(titleElement);

    emptyState.appendChild(messageElement);


    return emptyState;

}


/* ===================================
   18. RENDER TASK LISTS
=================================== */

function renderTasks() {

    pendingTasks.replaceChildren();

    completedTasks.replaceChildren();


    const pendingList = tasks.filter(
        task => !task.completed
    );

    const completedList = tasks.filter(
        task => task.completed
    );


    /* DISPLAY PENDING TASKS */

    if (pendingList.length === 0) {

        pendingTasks.appendChild(

            createEmptyState(
                "All caught up!",
                "No pending tasks. Add something you'd like to accomplish.",
                "✦"
            )

        );

    } else {

        pendingList.forEach(task => {

            pendingTasks.appendChild(
                createTaskCard(task)
            );

        });

    }


    /* DISPLAY COMPLETED TASKS */

    if (completedList.length === 0) {

        completedTasks.appendChild(

            createEmptyState(
                "Nothing completed yet",
                "Your achievements will appear here.",
                "✓"
            )

        );

    } else {

        completedList.forEach(task => {

            completedTasks.appendChild(
                createTaskCard(task)
            );

        });

    }


    /* UPDATE COUNTS */

    const pendingTotal = pendingList.length;

    const completedTotal = completedList.length;

    const total = tasks.length;


    pendingCount.textContent =
        pendingTotal + " pending";

    completedCount.textContent =
        completedTotal + " completed";


    totalCount.textContent = total;

    pendingStat.textContent = pendingTotal;

    completedStat.textContent = completedTotal;


    /* UPDATE PROGRESS */

    const percentage = total === 0
        ? 0
        : Math.round((completedTotal / total) * 100);

    progressText.textContent =
        percentage + "% Completed";

}


/* ===================================
   19. INITIALIZE APPLICATION
=================================== */

function initializeApp() {

    displayCurrentDate();

    renderTasks();

}


/* ===================================
   20. START APPLICATION
=================================== */

initializeApp();
