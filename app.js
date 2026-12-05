const listKey = "readingList.entries";
const filterKey = "readingList.filter";
const draftKey = "readingList.draft";

const form = document.querySelector("#entry-form");
const titleInput = document.querySelector("#title");
const inputError = document.querySelector("#input-error");
const storageWarning = document.querySelector("#storage-warning");
const entries = document.querySelector("#entries");
const empty = document.querySelector("#empty");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const filters = new Set(filterButtons.map(button => button.dataset.filter));
const warnings = new Set();

function warn(message) {
  warnings.add(message);
  storageWarning.textContent = [...warnings].join(" ");
  storageWarning.hidden = false;
}

function readEntries() {
  let saved;
  try {
    saved = localStorage.getItem(listKey);
  } catch {
    warn("Не удалось прочитать список. Открыт пустой список.");
    return [];
  }
  if (saved === null) {
    return [];
  }
  try {
    const data = JSON.parse(saved);
    const ids = new Set();
    if (!Array.isArray(data)) {
      throw new TypeError();
    }
    for (const entry of data) {
      if (!entry || typeof entry !== "object"
          || typeof entry.id !== "string" || !entry.id.trim() || ids.has(entry.id)
          || typeof entry.title !== "string" || !entry.title.trim()
          || typeof entry.read !== "boolean") {
        throw new TypeError();
      }
      ids.add(entry.id);
    }
    return data;
  } catch {
    warn("Сохранённый список повреждён. Открыт пустой список.");
    return [];
  }
}

function readFilter() {
  try {
    const saved = localStorage.getItem(filterKey);
    return filters.has(saved) ? saved : "all";
  } catch {
    warn("Не удалось восстановить фильтр.");
    return "all";
  }
}

function readDraft() {
  try {
    return sessionStorage.getItem(draftKey) ?? "";
  } catch {
    warn("Не удалось восстановить черновик.");
    return "";
  }
}

function saveEntries() {
  try {
    localStorage.setItem(listKey, JSON.stringify(list));
  } catch {
    warn("Не удалось сохранить список. Изменения доступны до закрытия или обновления страницы.");
  }
}

function saveFilter() {
  try {
    localStorage.setItem(filterKey, filter);
  } catch {
    warn("Не удалось сохранить фильтр.");
  }
}

function saveDraft() {
  try {
    if (titleInput.value === "") {
      sessionStorage.removeItem(draftKey);
    } else {
      sessionStorage.setItem(draftKey, titleInput.value);
    }
  } catch {
    warn("Не удалось обновить черновик в хранилище.");
  }
}

function makeEntry(entry) {
  const item = document.createElement("li");
  const info = document.createElement("div");
  info.className = "entry-info";

  const name = document.createElement("strong");
  name.className = "entry-title";
  name.textContent = entry.title;

  const status = document.createElement("span");
  status.className = "entry-status";
  status.textContent = entry.read ? "Прочитано" : "К прочтению";
  info.append(name, status);

  const actions = document.createElement("div");
  actions.className = "actions";

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.textContent = entry.read ? "Вернуть к прочтению" : "Отметить прочитанным";
  toggle.addEventListener("click", () => {
    entry.read = !entry.read;
    saveEntries();
    render();
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete";
  remove.textContent = "Удалить";
  remove.addEventListener("click", () => {
    list = list.filter(candidate => candidate.id !== entry.id);
    saveEntries();
    render();
  });

  actions.append(toggle, remove);
  item.append(info, actions);
  return item;
}

function render() {
  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
  const visible = list.filter(entry =>
    filter === "all" || entry.read === (filter === "read")
  );
  entries.replaceChildren(...visible.map(makeEntry));
  empty.hidden = visible.length > 0;
  empty.textContent = filter === "all" ? "Список пока пуст." : "В этом фильтре нет записей.";
}

let list = readEntries();
let filter = readFilter();
titleInput.value = readDraft();

form.addEventListener("submit", event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    inputError.hidden = false;
    titleInput.setAttribute("aria-invalid", "true");
    titleInput.setAttribute("aria-describedby", "input-error");
    titleInput.focus();
    return;
  }
  list.push({ id: crypto.randomUUID(), title, read: false });
  saveEntries();
  titleInput.value = "";
  saveDraft();
  render();
  titleInput.focus();
});

titleInput.addEventListener("input", () => {
  inputError.hidden = true;
  titleInput.removeAttribute("aria-invalid");
  titleInput.removeAttribute("aria-describedby");
  saveDraft();
});

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    saveFilter();
    render();
  });
}

render();
