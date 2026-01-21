let taskData = {};
const todo = document.querySelector("#todo");
const progress = document.querySelector("#progress");
const done = document.querySelector("#done");
const toggleModalBtn = document.querySelector("#toggle-modal");
const modal = document.querySelector(".modal");
const modalBg = document.querySelector(".modal .bg");
const addNewTaskBtn = document.querySelector("#add-new-task");
const columns = [todo, progress, done];
let draggedTask = null;
let touchStartX = 0;
let touchStartY = 0;
let isTouch = false;
let autoScrollInterval = null;

// function to add a task
function addTask(title, description, column) {
  const div = document.createElement("div");

  div.classList.add("task");
  div.setAttribute("draggable", "true");
  div.innerHTML = `
    <h2>${title}</h2>
    <p>${description}</p>
    <button>Delete</button>
  `;
  column.appendChild(div);

  // Desktop drag support
  div.addEventListener("drag", (e) => {
    draggedTask = div;
    autoScrollPage(e.clientY);
  });

  // Touch drag support
  div.addEventListener("touchstart", (e) => {
    draggedTask = div;
    isTouch = true;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    div.style.opacity = "0.5";
  });

  div.addEventListener(
    "touchmove",
    (e) => {
      if (!draggedTask || !isTouch) return;

      const touch = e.touches[0];
      const clientY = touch.clientY;

      // Find element at current touch position
      const element = document.elementFromPoint(touch.clientX, clientY);
      const targetColumn = element?.closest(".task-column");

      // If over a column, scroll the column
      if (targetColumn) {
        autoScrollColumn(targetColumn, clientY);
      } else {
        // Otherwise scroll the page
        stopColumnScroll();
        autoScrollPage(clientY);
      }
    },
    { passive: true },
  );

  div.addEventListener("touchend", (e) => {
    isTouch = false;
    div.style.opacity = "1";
    stopAutoScroll();
    stopColumnScroll();
  });

  const deleteBtn = div.querySelector("button");
  deleteBtn.addEventListener("click", (e) => {
    div.remove();
    updateTaskCount();
  });

  return div;
}

function updateTaskCount() {
  columns.forEach((col) => {
    const tasks = col.querySelectorAll(".task");
    const count = col.querySelector(".right");

    taskData[col.id] = Array.from(tasks).map((t) => {
      return {
        title: t.querySelector("h2").innerText,
        description: t.querySelector("p").innerText,
      };
    });
    localStorage.setItem("tasks", JSON.stringify(taskData));
    count.innerText = tasks.length;
  });
}

if (localStorage.getItem("tasks")) {
  const data = JSON.parse(localStorage.getItem("tasks"));

  for (const col in data) {
    const column = document.querySelector(`#${col}`);
    data[col].forEach((task) => {
      addTask(task.title, task.description, column);
    });
  }

  updateTaskCount();
}

const tasks = document.querySelectorAll(".task");

tasks.forEach((task) => {
  task.addEventListener("drag", (e) => {
    // console.log("dragging")
    draggedTask = task;
  });
});

// dragging hover code
function addDragEventsOnColumn(column) {
  column.addEventListener("dragenter", (e) => {
    column.classList.add("hover-over");
  });

  column.addEventListener("dragleave", (e) => {
    column.classList.remove("hover-over");
  });

  column.addEventListener("dragover", (e) => {
    e.preventDefault();
  });

  column.addEventListener("drop", (e) => {
    e.preventDefault();

    column.appendChild(draggedTask);
    column.classList.remove("hover-over");

    updateTaskCount();
  });

  // Touch drag support
  column.addEventListener(
    "touchmove",
    (e) => {
      if (!draggedTask || !isTouch) return;

      const touch = e.touches[0];
      const clientY = touch.clientY;
      const element = document.elementFromPoint(touch.clientX, clientY);

      if (element && element.closest(".task-column")) {
        e.preventDefault();
        const targetColumn = element.closest(".task-column");
        targetColumn.classList.add("hover-over");
        // Scroll the column itself
        autoScrollColumn(targetColumn, clientY);
      }
    },
    { passive: false },
  );

  column.addEventListener("touchend", (e) => {
    if (!draggedTask || !isTouch) return;

    const touch = e.changedTouches[0];
    const element = document.elementFromPoint(touch.clientX, touch.clientY);

    if (element && element.closest(".task-column")) {
      const targetColumn = element.closest(".task-column");
      targetColumn.appendChild(draggedTask);
      targetColumn.classList.remove("hover-over");
      column.classList.remove("hover-over");
      updateTaskCount();
    }

    column.classList.remove("hover-over");
    draggedTask = null;
  });
}

addDragEventsOnColumn(todo);
addDragEventsOnColumn(progress);
addDragEventsOnColumn(done);

// Auto-scroll functions
let columnAutoScrollInterval = null;

function autoScrollColumn(column, clientY) {
  const scrollThreshold = 80;
  const scrollAmount = 8;
  const rect = column.getBoundingClientRect();

  // Stop any existing column scroll
  if (columnAutoScrollInterval) clearInterval(columnAutoScrollInterval);
  stopAutoScroll(); // Stop page scroll

  // Scroll down in column if near bottom
  if (clientY > rect.bottom - scrollThreshold) {
    columnAutoScrollInterval = setInterval(() => {
      column.scrollBy(0, scrollAmount);
    }, 20);
  }
  // Scroll up in column if near top
  else if (clientY < rect.top + scrollThreshold) {
    columnAutoScrollInterval = setInterval(() => {
      column.scrollBy(0, -scrollAmount);
    }, 20);
  } else {
    stopColumnScroll();
  }
}

function stopColumnScroll() {
  if (columnAutoScrollInterval) {
    clearInterval(columnAutoScrollInterval);
    columnAutoScrollInterval = null;
  }
}

function autoScrollPage(clientY) {
  const scrollThreshold = 100;
  const scrollAmount = 10;

  if (autoScrollInterval) clearInterval(autoScrollInterval);

  // Scroll down if near bottom
  if (clientY > window.innerHeight - scrollThreshold) {
    autoScrollInterval = setInterval(() => {
      window.scrollBy(0, scrollAmount);
    }, 20);
  }
  // Scroll up if near top
  else if (clientY < scrollThreshold) {
    autoScrollInterval = setInterval(() => {
      window.scrollBy(0, -scrollAmount);
    }, 20);
  }
}

function stopAutoScroll() {
  if (autoScrollInterval) {
    clearInterval(autoScrollInterval);
    autoScrollInterval = null;
  }
}

toggleModalBtn.addEventListener("click", (e) => {
  modal.classList.toggle("active");
});

modalBg.addEventListener("click", (e) => {
  modal.classList.remove("active");
});

// Stop auto-scroll on dragend
document.addEventListener("dragend", () => {
  stopAutoScroll();
  stopColumnScroll();
  draggedTask = null;
});

addNewTaskBtn.addEventListener("click", (e) => {
  const taskTitle = modal.querySelector("#task-title-input").value;
  const taskDescription = modal.querySelector("#task-dsc-input").value;

  addTask(taskTitle, taskDescription, todo);

  updateTaskCount();

  modal.classList.remove("active");

  document.querySelector("#task-title-input").value = "";
  document.querySelector("#task-dsc-input").value = "";
});
