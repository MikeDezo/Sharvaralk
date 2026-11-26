import OBR from "@owlbear-rodeo/sdk";
import "./style.css";

const STORAGE_KEY = "sharvaralk.old-school.characters.v1";
const pages = [
  {
    id: "identity",
    title: "Personnage",
    subtitle: "Identité & caractéristiques",
    sections: [
      {
        title: "Identité",
        fields: [
          ["name", "Nom du personnage", "text", "large"],
          ["player", "Joueur", "text"],
          ["ancestry", "Origine / peuple", "text"],
          ["class", "Classe / profession", "text"],
          ["level", "Niveau", "number"],
          ["experience", "Expérience", "number"],
          ["age", "Âge", "text"],
          ["alignment", "Tendance", "text"],
          ["faith", "Croyance", "text"],
          ["background", "Histoire / origine", "text", "large"]
        ]
      },
      {
        title: "Caractéristiques",
        table: {
          columns: ["Caractéristique", "Valeur", "Modificateur", "Notes"],
          rows: ["Force", "Dextérité", "Constitution", "Intelligence", "Sagesse", "Charisme"],
          widths: ["wide", "small", "small", "wide"]
        }
      },
      {
        title: "Combat & déplacements",
        fields: [
          ["movement", "Déplacement", "text"],
          ["initiative", "Initiative", "text"],
          ["armor-class", "Classe d'armure", "text"],
          ["hit-points", "Points de vie", "text"],
          ["current-hp", "PV actuels", "number"],
          ["temporary-hp", "PV temporaires", "number"],
          ["attacks", "Attaques", "text"],
          ["damage", "Dégâts", "text"]
        ]
      },
      {
        title: "Description & résistances",
        fields: [
          ["appearance", "Apparence", "textarea", "large"],
          ["personality", "Personnalité", "textarea", "large"],
          ["resistance-physical", "Résistance physique", "text"],
          ["resistance-magic", "Résistance magique", "text"],
          ["resistance-poison", "Résistance au poison", "text"],
          ["resistance-fear", "Résistance à la peur", "text"]
        ]
      }
    ]
  },
  {
    id: "equipment",
    title: "Équipement",
    subtitle: "Inventaire & matériel",
    sections: [
      {
        title: "Sac à dos",
        table: {
          columns: ["Objet", "Quantité", "Poids", "Détails"],
          rows: 12,
          widths: ["wide", "small", "small", "wide"]
        }
      },
      {
        title: "Armure & emplacements",
        fields: [
          ["armor-head", "Tête", "text"],
          ["armor-torso", "Torse", "text"],
          ["armor-arms", "Bras", "text"],
          ["armor-legs", "Jambes", "text"],
          ["shield", "Bouclier", "text"],
          ["body-notes", "Notes d'armure", "text", "large"]
        ]
      },
      {
        title: "Équipement porté",
        table: {
          columns: ["Emplacement", "Objet", "Notes"],
          rows: ["Main droite", "Main gauche", "Ceinture", "Dos", "Cou", "Doigt", "Tête", "Autre"],
          widths: ["small", "wide", "wide"]
        }
      },
      {
        title: "Monnaie & bourses",
        fields: [
          ["gold", "Pièces d'or", "number"],
          ["silver", "Pièces d'argent", "number"],
          ["copper", "Pièces de cuivre", "number"],
          ["gems", "Gemmes / valeurs", "text", "large"],
          ["pouch-one", "Bourse 1", "text", "large"],
          ["pouch-two", "Bourse 2", "text", "large"]
        ]
      }
    ]
  },
  {
    id: "skills",
    title: "Compétences",
    subtitle: "Savoir-faire & talents",
    sections: [
      {
        title: "Compétences de base",
        table: { columns: ["Compétence", "Valeur", "Bonus / malus", "Notes"], rows: 8, widths: ["wide", "small", "small", "wide"] }
      },
      {
        title: "Compétences avancées",
        table: { columns: ["Compétence", "Valeur", "Bonus / malus", "Notes"], rows: 8, widths: ["wide", "small", "small", "wide"] }
      },
      {
        title: "Compétences variables",
        table: { columns: ["Compétence", "Valeur", "Bonus / malus", "Notes"], rows: 6, widths: ["wide", "small", "small", "wide"] }
      },
      {
        title: "Talents acquis",
        table: { columns: ["Talent", "Rang", "Talent", "Rang"], rows: 6, widths: ["wide", "small", "wide", "small"], paired: true }
      }
    ]
  },
  {
    id: "talents",
    title: "Talents",
    subtitle: "Descriptions & règles",
    sections: Array.from({ length: 8 }, (_, index) => ({
      title: `Talent ${index + 1}`,
      fields: [
        [`talent-${index + 1}-name`, "Nom du talent", "text"],
        [`talent-${index + 1}-rank`, "Rang", "text"],
        [`talent-${index + 1}-description`, "Description / effets", "textarea", "large"]
      ]
    }))
  },
  {
    id: "spellbook-one",
    title: "Grimoire I",
    subtitle: "Sorts & formules",
    sections: Array.from({ length: 6 }, (_, index) => spellSection(index + 1))
  },
  {
    id: "spellbook-two",
    title: "Grimoire II",
    subtitle: "Sorts & formules — suite",
    sections: Array.from({ length: 6 }, (_, index) => spellSection(index + 7))
  }
];

function spellSection(number) {
  return {
    title: `Sort ${number}`,
    fields: [
      [`spell-${number}-name`, "Nom du sort", "text"],
      [`spell-${number}-school`, "École / niveau", "text"],
      [`spell-${number}-range`, "Portée", "text"],
      [`spell-${number}-duration`, "Durée", "text"],
      [`spell-${number}-components`, "Composantes", "text"],
      [`spell-${number}-description`, "Effet / notes", "textarea", "large"]
    ]
  };
}

function newCharacter() {
  return { id: crypto.randomUUID(), name: "Nouveau personnage", fields: {} };
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    const character = newCharacter();
    return { activeId: character.id, characters: [character] };
  }

  const parsed = JSON.parse(saved);
  if (
    !parsed ||
    !Array.isArray(parsed.characters) ||
    parsed.characters.length === 0 ||
    !parsed.characters.every((character) =>
      character &&
      typeof character.id === "string" &&
      typeof character.name === "string" &&
      character.fields &&
      typeof character.fields === "object"
    )
  ) {
    throw new Error("Les données locales de la fiche ne sont pas valides.");
  }

  const activeId = parsed.characters.some((character) => character.id === parsed.activeId)
    ? parsed.activeId
    : parsed.characters[0].id;
  return { activeId, characters: parsed.characters };
}

let state;
let storageReady = true;
let statusTimer;
const tabContainer = document.querySelector("#page-tabs");
const content = document.querySelector("#sheet-content");
const characterSelect = document.querySelector("#character-select");
const saveStatus = document.querySelector("#save-status");
let currentPageId = pages[0].id;

try {
  state = loadState();
} catch (error) {
  state = { activeId: "", characters: [] };
  storageReady = false;
  showStatus(`Fiche non chargée : ${error.message}`, true);
}

function showStatus(message, error = false) {
  saveStatus.textContent = message;
  saveStatus.closest(".statusbar").classList.toggle("is-error", error);
  clearTimeout(statusTimer);
  if (!error) {
    statusTimer = setTimeout(() => {
      saveStatus.textContent = "Toutes les modifications sont enregistrées";
    }, 1800);
  }
}

function saveState() {
  if (!storageReady) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    showStatus("Modifications enregistrées");
  } catch (error) {
    showStatus(`Échec de sauvegarde : ${error.message}`, true);
  }
}

function activeCharacter() {
  return state.characters.find((character) => character.id === state.activeId);
}

function setCharacterName(character, name) {
  character.name = name.trim() || "Personnage sans nom";
  characterSelect.querySelector(`option[value="${CSS.escape(character.id)}"]`).textContent = character.name;
}

function renderCharacterSelect() {
  characterSelect.replaceChildren();
  for (const character of state.characters) {
    const option = document.createElement("option");
    option.value = character.id;
    option.textContent = character.name;
    option.selected = character.id === state.activeId;
    characterSelect.append(option);
  }
  document.querySelector("#delete-character").disabled = state.characters.length <= 1 || !storageReady;
}

function renderTabs(selectedPage = pages[0].id) {
  tabContainer.replaceChildren();
  for (const page of pages) {
    const button = document.createElement("button");
    button.className = "page-tab";
    button.type = "button";
    button.textContent = page.title;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(page.id === selectedPage));
    button.addEventListener("click", () => renderPage(page.id));
    tabContainer.append(button);
  }
}

function renderField(field, character) {
  const [key, label, type, size] = field;
  const id = `${character.id}-${key}`;
  const wrapper = document.createElement("label");
  wrapper.className = `field${size === "large" ? " field-wide" : ""}`;
  wrapper.htmlFor = id;
  const caption = document.createElement("span");
  caption.textContent = label;
  wrapper.append(caption);

  const input = document.createElement(type === "textarea" ? "textarea" : "input");
  input.id = id;
  input.name = key;
  input.dataset.field = key;
  if (type !== "textarea") input.type = type;
  if (type === "textarea") input.rows = 3;
  if (type === "number") input.inputMode = "decimal";
  input.value = character.fields[key] ?? "";
  input.addEventListener("input", () => {
    character.fields[key] = input.value;
    if (key === "name" && character.id === state.activeId) setCharacterName(character, input.value);
    saveState();
  });
  wrapper.append(input);
  return wrapper;
}

function renderTable(section, pageId, sectionIndex, character) {
  const table = section.table;
  const grid = document.createElement("div");
  grid.className = `sheet-table${table.paired ? " sheet-table-paired" : ""}`;
  grid.style.setProperty("--column-count", String(table.columns.length));
  grid.style.setProperty("--column-widths", table.widths.map((width) => width === "small" ? "0.68fr" : "1.4fr").join(" "));

  for (const [index, title] of table.columns.entries()) {
    const heading = document.createElement("span");
    heading.className = "table-heading";
    heading.textContent = title;
    if (table.widths[index] === "small") heading.classList.add("is-small");
    grid.append(heading);
  }

  const rowCount = typeof table.rows === "number" ? table.rows : table.rows.length;
  for (let row = 0; row < rowCount; row += 1) {
    for (let column = 0; column < table.columns.length; column += 1) {
      const fieldKey = `${pageId}-table-${sectionIndex}-${row}-${column}`;
      const input = document.createElement("input");
      input.className = "table-input";
      input.type = "text";
      input.dataset.field = fieldKey;
      input.setAttribute("aria-label", `${section.title}, ligne ${row + 1}, ${table.columns[column]}`);
      if (table.widths[column] === "small") input.classList.add("is-small");
      if (table.paired && column === 2) input.classList.add("pair-divider");
      input.value = character.fields[fieldKey] ?? (typeof table.rows === "number" ? "" : table.rows[row] ?? "");
      input.addEventListener("input", () => {
        character.fields[fieldKey] = input.value;
        saveState();
      });
      grid.append(input);
    }
  }
  return grid;
}

function renderPage(pageId) {
  const page = pages.find((candidate) => candidate.id === pageId) ?? pages[0];
  currentPageId = page.id;
  for (const [index, button] of [...tabContainer.children].entries()) {
    button.setAttribute("aria-selected", String(pages[index].id === page.id));
  }
  content.replaceChildren();
  const character = activeCharacter();
  if (!character) {
    const notice = document.createElement("div");
    notice.className = "empty-state";
    notice.textContent = storageReady
      ? "Créez un personnage pour commencer."
      : "Les données enregistrées sont illisibles. Elles n'ont pas été remplacées.";
    content.append(notice);
    return;
  }

  const heading = document.createElement("div");
  heading.className = "page-heading";
  heading.innerHTML = `<span class="page-kicker">FICHE DE PERSONNAGE</span><h2></h2>`;
  heading.querySelector("h2").textContent = page.subtitle;
  content.append(heading);

  const sectionList = document.createElement("div");
  sectionList.className = "section-list";
  for (const [index, section] of page.sections.entries()) {
    const card = document.createElement("section");
    card.className = "sheet-card";
    const title = document.createElement("h3");
    title.textContent = section.title;
    card.append(title);
    if (section.fields) {
      const fields = document.createElement("div");
      fields.className = "field-grid";
      for (const field of section.fields) fields.append(renderField(field, character));
      card.append(fields);
    }
    if (section.table) card.append(renderTable(section, page.id, index, character));
    sectionList.append(card);
  }
  content.append(sectionList);
  content.scrollTop = 0;
}

characterSelect.addEventListener("change", () => {
  state.activeId = characterSelect.value;
  saveState();
  renderPage(currentPageId);
});

document.querySelector("#add-character").addEventListener("click", () => {
  if (!storageReady) {
    showStatus("Impossible de sauvegarder tant que les données existantes sont illisibles.", true);
    return;
  }
  const character = newCharacter();
  state.characters.push(character);
  state.activeId = character.id;
  saveState();
  renderCharacterSelect();
  renderPage(pages[0].id);
});

document.querySelector("#delete-character").addEventListener("click", () => {
  if (state.characters.length <= 1 || !storageReady) return;
  const character = activeCharacter();
  if (!window.confirm(`Supprimer la fiche de ${character.name} ? Cette action est définitive.`)) return;
  state.characters = state.characters.filter((item) => item.id !== character.id);
  state.activeId = state.characters[0].id;
  saveState();
  renderCharacterSelect();
  renderPage(pages[0].id);
});

renderCharacterSelect();
renderTabs();
renderPage(pages[0].id);

OBR.onReady(() => {
  document.documentElement.dataset.owlbear = String(OBR.isAvailable);
});
