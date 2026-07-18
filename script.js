const storageKey = "respireVertProfile";
const taskStorageKey = "respireVertTasks";
const canUseApi = window.location.protocol === "http:" || window.location.protocol === "https:";

function initRevealAnimations() {
  const revealItems = document.querySelectorAll(".reveal");

  if (!revealItems.length) {
    return;
  }

  if (!("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealItems.forEach((item) => observer.observe(item));
}

function readLocalProfile() {
  const fallback = { name: "", city: "", goal: 4 };
  const saved = localStorage.getItem(storageKey);

  if (!saved) {
    return fallback;
  }

  try {
    return { ...fallback, ...JSON.parse(saved) };
  } catch {
    return fallback;
  }
}

function saveLocalProfile(profile) {
  localStorage.setItem(storageKey, JSON.stringify(profile));
}

function readLocalTasks() {
  const saved = localStorage.getItem(taskStorageKey);

  if (!saved) {
    return [];
  }

  try {
    return JSON.parse(saved);
  } catch {
    return [];
  }
}

function saveLocalTasks(tasks) {
  localStorage.setItem(taskStorageKey, JSON.stringify(tasks));
}

async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`Erreur API: ${response.status}`);
  }

  return response.json();
}

async function loadDashboardData() {
  if (!canUseApi) {
    return {
      source: "local",
      profile: readLocalProfile(),
      completedTasks: readLocalTasks(),
    };
  }

  try {
    const data = await apiRequest("/api/dashboard");
    return {
      source: "sql",
      profile: data.profile,
      completedTasks: data.completedTasks,
    };
  } catch {
    return {
      source: "local",
      profile: readLocalProfile(),
      completedTasks: readLocalTasks(),
    };
  }
}

async function saveDashboardProfile(profile, source) {
  if (source === "sql") {
    await apiRequest("/api/profile", {
      method: "POST",
      body: JSON.stringify(profile),
    });
    return;
  }

  saveLocalProfile(profile);
}

async function saveDashboardTasks(tasks, source) {
  if (source === "sql") {
    await apiRequest("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ completedTasks: tasks }),
    });
    return;
  }

  saveLocalTasks(tasks);
}

function getInitials(name) {
  if (!name.trim()) {
    return "RV";
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

async function initDashboard() {
  const profileForm = document.querySelector("#profile-form");
  const taskList = document.querySelector("#task-list");

  if (!profileForm || !taskList) {
    return;
  }

  const nameInput = document.querySelector("#name-input");
  const cityInput = document.querySelector("#city-input");
  const goalInput = document.querySelector("#goal-input");
  const profileName = document.querySelector("#profile-name");
  const profileCity = document.querySelector("#profile-city");
  const profileAvatar = document.querySelector("#profile-avatar");
  const profileGoal = document.querySelector("#profile-goal");
  const profileLevel = document.querySelector("#profile-level");
  const doneCount = document.querySelector("#done-count");
  const impactScore = document.querySelector("#impact-score");
  const remainingCount = document.querySelector("#remaining-count");
  const progressValue = document.querySelector("#progress-value");
  const progressBar = document.querySelector("#progress-bar");
  const progressRing = document.querySelector(".progress-ring");
  const taskInputs = taskList.querySelectorAll("input[type='checkbox']");

  const initialData = await loadDashboardData();
  let dataSource = initialData.source;
  let profile = initialData.profile;
  let completedTasks = initialData.completedTasks;

  function renderProfile() {
    const goal = Number(profile.goal) || 4;
    nameInput.value = profile.name;
    cityInput.value = profile.city;
    goalInput.value = goal;
    profileName.textContent = profile.name || "Nouveau membre";
    profileCity.textContent = profile.city || "Ville non indiquee";
    profileAvatar.textContent = getInitials(profile.name);
    profileGoal.textContent = `Objectif: ${goal} action${goal > 1 ? "s" : ""}`;
  }

  function renderTasks() {
    let score = 0;

    taskInputs.forEach((input) => {
      const isDone = completedTasks.includes(input.value);
      input.checked = isDone;
      input.closest(".task-card").classList.toggle("done", isDone);

      if (isDone) {
        score += Number(input.dataset.points);
      }
    });

    const done = completedTasks.length;
    const goal = Number(profile.goal) || 4;
    const percent = Math.min(Math.round((done / goal) * 100), 100);
    const remaining = Math.max(goal - done, 0);
    const level = done >= goal ? "Niveau ambassadeur" : done >= 3 ? "Niveau actif" : "Niveau debutant";

    doneCount.textContent = done;
    impactScore.textContent = score;
    remainingCount.textContent = remaining;
    progressValue.textContent = `${percent}%`;
    progressBar.style.width = `${percent}%`;
    progressRing.style.background = `radial-gradient(circle, var(--white) 58%, transparent 60%), conic-gradient(var(--water) ${percent * 3.6}deg, #e4ebe6 0deg)`;
    profileLevel.textContent = level;
  }

  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    profile = {
      name: nameInput.value.trim(),
      city: cityInput.value.trim(),
      goal: Math.max(Number(goalInput.value) || 4, 1),
    };

    try {
      await saveDashboardProfile(profile, dataSource);
    } catch {
      dataSource = "local";
      saveLocalProfile(profile);
    }

    renderProfile();
    renderTasks();
  });

  taskInputs.forEach((input) => {
    input.addEventListener("change", async () => {
      completedTasks = Array.from(taskInputs)
        .filter((item) => item.checked)
        .map((item) => item.value);

      try {
        await saveDashboardTasks(completedTasks, dataSource);
      } catch {
        dataSource = "local";
        saveLocalTasks(completedTasks);
      }

      renderTasks();
    });
  });

  renderProfile();
  renderTasks();
}

function initContactForm() {
  const form = document.querySelector("#contact-form");
  const status = document.querySelector("#contact-status");

  if (!form || !status) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    status.textContent = "Message pret a etre envoye. Merci pour votre engagement!";
    form.reset();
  });
}

initRevealAnimations();
initDashboard();
initContactForm();
