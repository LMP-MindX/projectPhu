// Khởi tạo Firebase
const firebaseConfig = {
  apiKey: "AIzaSyC8D02Pxtr4tsju2QtHrqB160c3XcpOM_4",
  authDomain: "todo-c0399.firebaseapp.com",
  databaseURL: "https://todo-c0399-default-rtdb.firebaseio.com",
  projectId: "todo-c0399",
  storageBucket: "todo-c0399.appspot.com",
  messagingSenderId: "824427342572",
  appId: "1:824427342572:web:6864b4df461738581213c9",
  measurementId: "G-9NCVXKLZB5"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// DOM Elements
const taskInput = document.getElementById("taskInput");
const dateInput = document.getElementById("dateInput");
const addButton = document.getElementById("addButton");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");
const filterAllBtn = document.getElementById("filterAll");
const filterActiveBtn = document.getElementById("filterActive");
const filterCompletedBtn = document.getElementById("filterCompleted");

const editModal = document.getElementById("editModal");
const editInput = document.getElementById("editInput");
const editDateInput = document.getElementById("editDateInput");
const saveButton = document.getElementById("saveButton");
const cancelButton = document.getElementById("cancelButton");

// App state
let editingTaskId = null;
let allTasks = []; // Local cache for all tasks from Firebase
let currentFilter = 'all'; // 'all', 'active', 'completed'

// === DATA LOGIC ===

// Add Task
addButton.addEventListener("click", () => {
    const text = taskInput.value.trim();
    const dueDate = dateInput.value;
    if (text.length < 3) {
        alert("Task must be at least 3 characters long.");
        return;
    }
    if (text) {
        const newTaskRef = db.ref("tasks").push();
        newTaskRef.set({ 
            text: text, 
            completed: false,
            dueDate: dueDate || null // Store dueDate, or null if not provided
        });
        taskInput.value = "";
        dateInput.value = "";
    }
});

// Listen for changes from Firebase
db.ref("tasks").on("value", (snapshot) => {
    allTasks = []; // Reset local cache
    snapshot.forEach(child => {
        allTasks.push({ key: child.key, ...child.val() });
    });
    refreshTaskList(); // Re-render the list with current filters
});


// === DISPLAY LOGIC ===

/**
 * Main function to filter, sort, and render tasks.
 * This is called whenever data changes or a filter is applied.
 */
function refreshTaskList() {
    let tasksToRender = [...allTasks];

    // 1. Apply Search Filter
    const searchTerm = searchInput.value.toLowerCase();
    if (searchTerm) {
        tasksToRender = tasksToRender.filter(task => 
            task.text.toLowerCase().includes(searchTerm)
        );
    }

    // 2. Apply 'Active'/'Completed' Filter
    if (currentFilter === 'active') {
        tasksToRender = tasksToRender.filter(task => !task.completed);
    } else if (currentFilter === 'completed') {
        tasksToRender = tasksToRender.filter(task => task.completed);
    }

    // 3. Pass the final list to the render function
    renderTasks(tasksToRender);
}

/**
 * Renders a given array of task objects to the DOM.
 * It also sorts tasks by completion status.
 */
function renderTasks(tasks) {
    taskList.innerHTML = "";

    const incompleteTasks = tasks.filter(t => !t.completed);
    const completedTasks = tasks.filter(t => t.completed);

    // Render incomplete tasks first
    incompleteTasks.forEach(task => {
        taskList.appendChild(createTaskElement(task));
    });

    // Optionally, add a separator
    if (incompleteTasks.length && completedTasks.length) {
        const separator = document.createElement("hr");
        separator.className = "task-separator";
        taskList.appendChild(separator);
    }

    // Render completed tasks
    completedTasks.forEach(task => {
        taskList.appendChild(createTaskElement(task));
    });
}

/**
 * Creates and returns an `<li>` element for a single task object.
 */
function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = "task-item" + (task.completed ? " completed" : "");

    // Content container (text + due date)
    const contentDiv = document.createElement("div");
    contentDiv.className = "task-content";

    const span = document.createElement("span");
    span.textContent = task.text;
    contentDiv.appendChild(span);

    // Due Date display
    if (task.dueDate) {
        const dateSpan = document.createElement("div");
        dateSpan.className = "task-due-date";
        dateSpan.textContent = `Hạn chót: ${task.dueDate}`;
        
        // Check if overdue
        const today = new Date();
        const dueDate = new Date(task.dueDate);
        today.setHours(0, 0, 0, 0); // Normalize today to the beginning of the day
        if (dueDate < today && !task.completed) {
            dateSpan.classList.add("overdue");
        }
        contentDiv.appendChild(dateSpan);
    }
    
    // Actions container
    const actions = document.createElement("div");
    actions.className = "task-actions";

    // Buttons
    const approveBtn = document.createElement("button");
    approveBtn.textContent = task.completed ? "Làm lại" : "Hoàn thành";
    approveBtn.className = "approve-btn";
    approveBtn.onclick = () => db.ref("tasks/" + task.key).update({ completed: !task.completed });

    const editBtn = document.createElement("button");
    editBtn.textContent = "Sửa";
    editBtn.className = "edit-btn";
    editBtn.onclick = () => openEditModal(task.key, task.text, task.dueDate);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Xóa";
    deleteBtn.className = "delete-btn";
    deleteBtn.onclick = () => db.ref("tasks/" + task.key).remove();

    actions.appendChild(approveBtn);
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(contentDiv);
    li.appendChild(actions);
    return li;
}


// === EVENT LISTENERS for filters & search ===
searchInput.addEventListener('input', refreshTaskList);

filterAllBtn.addEventListener('click', () => {
    currentFilter = 'all';
    updateFilterButtons();
    refreshTaskList();
});

filterActiveBtn.addEventListener('click', () => {
    currentFilter = 'active';
    updateFilterButtons();
    refreshTaskList();
});

filterCompletedBtn.addEventListener('click', () => {
    currentFilter = 'completed';
    updateFilterButtons();
    refreshTaskList();
});

function updateFilterButtons() {
    filterAllBtn.classList.toggle('active', currentFilter === 'all');
    filterActiveBtn.classList.toggle('active', currentFilter === 'active');
    filterCompletedBtn.classList.toggle('active', currentFilter === 'completed');
}


// === EDIT MODAL LOGIC ===
function openEditModal(taskId, text, dueDate) {
    editingTaskId = taskId;
    editInput.value = text;
    editDateInput.value = dueDate || "";
    editModal.style.display = "block";
}

saveButton.onclick = function() {
    const newText = editInput.value.trim();
    const newDueDate = editDateInput.value;
    if (editingTaskId && newText) {
        db.ref("tasks/" + editingTaskId).update({ 
            text: newText,
            dueDate: newDueDate || null
        });
        closeModal();
    }
};

cancelButton.onclick = closeModal;

function closeModal() {
    editModal.style.display = "none";
    editingTaskId = null;
}

window.onclick = function(event) {
    if (event.target == editModal) {
        closeModal();
    }
};