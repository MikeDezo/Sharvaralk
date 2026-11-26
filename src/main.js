import OBR from "@owlbear-rodeo/sdk";
import "./style.css";

const STORAGE_KEY = "sharvaralk.old-school.characters.v1";
const ACTIVE_KEY = "sharvaralk.old-school.active-character.v1";
const pages = [
  {
    id: "identity",
    title: "Personnage",
    subtitle: "Identité & caractéristiques",
    layout: "character"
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

function createInitialState() {
  const character = newCharacter();
  return { activeId: character.id, characters: [character] };
}

function parseSavedState(saved) {
  if (saved === null) {
    return createInitialState();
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

  parsed.characters.forEach(migrateCharacterFields);
  const activeId = parsed.characters.some((character) => character.id === parsed.activeId)
    ? parsed.activeId
    : parsed.characters[0].id;
  return { activeId, characters: parsed.characters };
}

function loadLocalState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return parseSavedState(saved);
}

function isValidRemoteCharacter(character) {
  return character &&
    typeof character.id === "string" &&
    typeof character.name === "string" &&
    character.fields &&
    typeof character.fields === "object" &&
    !Array.isArray(character.fields) &&
    Object.values(character.fields).every((value) => typeof value === "string");
}

async function requestCharacters(method, playerId, characters) {
  const url = new URL("/api/characters", window.location.origin);
  if (method === "GET") url.searchParams.set("playerId", playerId);
  const options = { method };
  if (method !== "GET") {
    options.headers = { "content-type": "application/json" };
    options.body = JSON.stringify({ playerId, characters });
  }
  const response = await fetch(url, options);
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Le serveur a renvoyé une réponse illisible.");
  }
  if (!response.ok) {
    throw new Error(result.error || `Erreur HTTP ${response.status}`);
  }
  if (method === "GET" && (!Array.isArray(result.characters) || !result.characters.every(isValidRemoteCharacter))) {
    throw new Error("Les données reçues depuis D1 ne sont pas valides.");
  }
  return result;
}

async function loadD1State(playerId) {
  let saved = null;
  let migrationWarning = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    migrationWarning = error;
  }
  let localState = null;
  let localStateError = null;
  if (saved !== null) {
    try {
      localState = parseSavedState(saved);
    } catch (error) {
      localStateError = error;
    }
  }

  let remoteCharacters = (await requestCharacters("GET", playerId)).characters;
  if (localState) {
    await requestCharacters("POST", playerId, localState.characters);
    remoteCharacters = (await requestCharacters("GET", playerId)).characters;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      migrationWarning ??= error;
    }
  } else if (localStateError && remoteCharacters.length === 0) {
    throw localStateError;
  } else if (localStateError) {
    migrationWarning = localStateError;
  }

  if (remoteCharacters.length === 0) {
    const character = newCharacter();
    await requestCharacters("POST", playerId, [character]);
    remoteCharacters = (await requestCharacters("GET", playerId)).characters;
  }

  if (remoteCharacters.length === 0) {
    throw new Error("Aucune fiche n’a pu être chargée depuis D1.");
  }
  let savedActiveId = null;
  try {
    savedActiveId = localStorage.getItem(ACTIVE_KEY);
  } catch (error) {
    migrationWarning ??= error;
  }
  const preferredId = localState?.activeId ?? savedActiveId;
  const activeId = remoteCharacters.some((character) => character.id === preferredId)
    ? preferredId
    : remoteCharacters[0].id;
  try {
    localStorage.setItem(ACTIVE_KEY, activeId);
  } catch (error) {
    migrationWarning ??= error;
  }
  return {
    activeId,
    characters: remoteCharacters,
    migrationWarning
  };
}

function migrateCharacterFields(character) {
  const oldAttributes = [
    { oldRow: 0, valueColumn: 1, modifierColumn: 2, newColumn: 2 },
    { oldRow: 1, valueColumn: 1, modifierColumn: 2, newColumn: 5 },
    { oldRow: 2, valueColumn: 1, modifierColumn: 2, newColumn: 3 },
    { oldRow: 3, valueColumn: 1, modifierColumn: 2, newColumn: 9 },
    { oldRow: 4, valueColumn: 1, modifierColumn: 2, newColumn: 7 },
    { oldRow: 5, valueColumn: 1, modifierColumn: 2, newColumn: 13 }
  ];

  for (const { oldRow, valueColumn, modifierColumn, newColumn } of oldAttributes) {
    const oldValue = character.fields[`identity-table-1-${oldRow}-${valueColumn}`];
    const oldModifier = character.fields[`identity-table-1-${oldRow}-${modifierColumn}`];
    if (oldValue && !character.fields[`stats-0-${newColumn}`]) {
      character.fields[`stats-0-${newColumn}`] = oldValue;
    }
    if (oldModifier && !character.fields[`stats-2-${newColumn}`]) {
      character.fields[`stats-2-${newColumn}`] = oldModifier;
    }
  }

  for (const [oldKey, newKey] of [
    ["attacks", "stats-0-0"],
    ["damage", "stats-0-1"],
    ["initiative", "stats-0-8"],
    ["armor-class", "stats-0-12"],
    ["temporary-hp", "stats-0-6"]
  ]) {
    if (character.fields[oldKey] && !character.fields[newKey]) {
      character.fields[newKey] = character.fields[oldKey];
    }
  }
}

let state = { activeId: "", characters: [] };
let storageReady = false;
let storageMode = "local";
let playerId = "";
let saveTimer;
let pendingSnapshot;
let savingRemote = false;
let statusTimer;
const tabContainer = document.querySelector("#page-tabs");
const content = document.querySelector("#sheet-content");
const characterSelect = document.querySelector("#character-select");
const saveStatus = document.querySelector("#save-status");
let currentPageId = pages[0].id;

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
  if (storageMode === "local") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      showStatus("Modifications enregistrées");
    } catch (error) {
      showStatus(`Échec de sauvegarde : ${error.message}`, true);
    }
    return;
  }

  pendingSnapshot = state.characters.map((character) => ({
    ...character,
    fields: { ...character.fields }
  }));
  showStatus("Enregistrement dans D1…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { void flushRemoteSave(); }, 350);
}

function saveActiveSelection() {
  if (storageMode !== "d1") return;
  try {
    localStorage.setItem(ACTIVE_KEY, state.activeId);
  } catch (error) {
    showStatus(`Le personnage actif ne sera pas mémorisé : ${error.message}`, true);
  }
}

async function flushRemoteSave() {
  if (savingRemote || !pendingSnapshot) return;
  savingRemote = true;
  let failed = false;
  while (pendingSnapshot) {
    const snapshot = pendingSnapshot;
    pendingSnapshot = null;
    try {
      await requestCharacters("PUT", playerId, snapshot);
    } catch (error) {
      const hasNewerSnapshot = pendingSnapshot !== null;
      pendingSnapshot ??= snapshot;
      showStatus(`Échec de sauvegarde D1 : ${error.message}`, true);
      if (hasNewerSnapshot) continue;
      failed = true;
      break;
    }
  }
  savingRemote = false;
  if (!failed) showStatus("Modifications enregistrées dans D1");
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
  characterSelect.disabled = !storageReady;
  document.querySelector("#add-character").disabled = !storageReady;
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
  bindFieldInput(input, key, character);
  wrapper.append(input);
  return wrapper;
}

function bindFieldInput(input, key, character) {
  input.addEventListener("input", () => {
    character.fields[key] = input.value;
    if (key === "name" && character.id === state.activeId) setCharacterName(character, input.value);
    saveState();
  });
}

function renderLineField(character, key, label, options = {}) {
  const wrapper = document.createElement("label");
  wrapper.className = `line-field${options.className ? ` ${options.className}` : ""}`;
  const input = document.createElement("input");
  input.id = `${character.id}-${key}`;
  input.name = key;
  input.dataset.field = key;
  input.type = options.type ?? "text";
  input.value = character.fields[key] ?? "";
  if (options.hiddenLabel) {
    wrapper.setAttribute("aria-label", label);
  } else {
    const caption = document.createElement("span");
    caption.textContent = label;
    const colon = document.createElement("span");
    colon.className = "line-colon";
    colon.textContent = ":";
    wrapper.append(caption, colon);
  }
  bindFieldInput(input, key, character);
  wrapper.append(input);
  return wrapper;
}

function renderCharacterMatrix(character) {
  const columns = ["C.C.", "C.T.", "FOR", "END", "ATT", "AGI", "P.V.", "SAG", "INI", "INT", "S.F.", "F.M.", "C.D.", "Soc."];
  const rows = ["Norm.", "P.C.", "Mod.", "Bonus", "Total"];
  const matrix = document.createElement("div");
  matrix.className = "stat-matrix";
  matrix.setAttribute("role", "table");
  matrix.setAttribute("aria-label", "Caractéristiques");

  const corner = document.createElement("span");
  corner.className = "stat-corner";
  matrix.append(corner);
  for (const column of columns) {
    const heading = document.createElement("span");
    heading.className = "stat-heading";
    heading.setAttribute("role", "columnheader");
    heading.textContent = column;
    matrix.append(heading);
  }

  rows.forEach((rowName, rowIndex) => {
    const rowHeading = document.createElement("span");
    rowHeading.className = "stat-row-heading";
    rowHeading.setAttribute("role", "rowheader");
    rowHeading.textContent = rowName;
    matrix.append(rowHeading);

    columns.forEach((column, columnIndex) => {
      const key = `stats-${rowIndex}-${columnIndex}`;
      const input = document.createElement("input");
      input.className = "stat-input";
      input.type = "text";
      input.inputMode = "text";
      input.dataset.field = key;
      input.setAttribute("aria-label", `${rowName}, ${column}`);
      input.setAttribute("role", "cell");
      input.value = character.fields[key] ?? "";
      bindFieldInput(input, key, character);
      matrix.append(input);
    });
  });
  return matrix;
}

function renderCharacterSheet(character) {
  const sheet = document.createElement("div");
  sheet.className = "character-page";

  const top = document.createElement("div");
  top.className = "character-top";
  const leftFields = [
    ["name", "Nom"],
    ["sex", "Sexe"],
    ["ancestry", "Race"],
    ["height", "Taille"],
    ["weight", "Poids"],
    ["eyes", "Yeux"],
    ["hair", "Cheveux"],
    ["skin", "Peau"]
  ];
  const rightFields = [
    ["age", "Âge"],
    ["alignment", "Alignement"],
    ["animalized", "Animalisé"],
    ["ph", "P.H."],
    ["astral-sign", "Signe Astral"],
    ["faith", "Dieux"],
    ["gift", "Don"],
    ["illness", "Maladie"]
  ];
  for (const fields of [leftFields, rightFields]) {
    const column = document.createElement("div");
    column.className = "identity-column";
    fields.forEach(([key, label]) => column.append(renderLineField(character, key, label)));
    top.append(column);
  }
  sheet.append(top);

  const wideFields = document.createElement("div");
  wideFields.className = "character-wide-fields";
  [
    ["languages", "Langages"],
    ["alphabet", "Alphabet"],
    ["qualities", "Qualités"],
    ["defects", "Défauts"]
  ].forEach(([key, label]) => wideFields.append(renderLineField(character, key, label)));
  sheet.append(wideFields);

  const middle = document.createElement("div");
  middle.className = "character-middle";

  const movement = document.createElement("section");
  movement.className = "movement-block";
  movement.append(makeSectionHeading("Mouvement"));
  [
    ["movement-prudent", "Prudent"],
    ["movement", "Normal"],
    ["movement-fast", "Rapide"],
    ["movement-sprint", "Sprint"]
  ].forEach(([key, label]) => movement.append(renderLineField(character, key, label)));
  middle.append(movement);

  const levels = document.createElement("section");
  levels.className = "level-block";
  levels.append(makeSectionHeading("Niveaux"));
  const levelInput = renderLineField(character, "level", "Niveau", { hiddenLabel: true, type: "number", className: "level-chip" });
  const experienceInput = renderLineField(character, "experience", "Expérience", { hiddenLabel: true, type: "number", className: "level-box" });
  levels.append(levelInput, experienceInput);
  middle.append(levels);

  const crest = document.createElement("div");
  crest.className = "phoenix-crest";
  crest.setAttribute("aria-hidden", "true");
  const emblem = document.createElement("img");
  emblem.src = `${import.meta.env.BASE_URL}phoenix.svg`;
  emblem.alt = "";
  crest.append(emblem);
  middle.append(crest);

  const hitPoints = document.createElement("section");
  hitPoints.className = "hit-points-block";
  hitPoints.append(makeSectionHeading("P.V."));
  hitPoints.append(
    renderLineField(character, "hit-points", "Points de vie maximum", {
      hiddenLabel: true,
      className: "hp-maximum"
    }),
    renderLineField(character, "current-hp", "Points de vie actuels", {
      hiddenLabel: true,
      className: "hp-current"
    })
  );
  middle.append(hitPoints);

  const titles = document.createElement("section");
  titles.className = "titles-block";
  titles.append(makeSectionHeading("Titre, Surnom"));
  titles.append(
    renderLineField(character, "class", "Titre", { hiddenLabel: true }),
    renderLineField(character, "player", "Surnom / joueur", { hiddenLabel: true }),
    renderLineField(character, "background", "Histoire / origine", { hiddenLabel: true })
  );
  middle.append(titles);
  sheet.append(middle);

  const physical = document.createElement("section");
  physical.className = "physical-block";
  physical.append(makeSectionHeading("Caractéristique Physique"));
  physical.append(
    renderLineField(character, "appearance", "Description physique", { hiddenLabel: true }),
    renderLineField(character, "personality", "Description complémentaire", { hiddenLabel: true })
  );
  sheet.append(physical);

  const resistance = document.createElement("section");
  resistance.className = "resistance-block";
  resistance.append(makeSectionHeading("Résistance"));
  const resistanceGrid = document.createElement("div");
  resistanceGrid.className = "resistance-grid";
  [
    ["resistance-fire", "Feu"],
    ["resistance-ice", "Glace"],
    ["resistance-air", "Air"],
    ["resistance-electric", "Élec."],
    ["resistance-poison", "Poison"],
    ["resistance-acid", "Acide"],
    ["resistance-magic", "Magie"],
    ["resistance-physical", "Phys."],
    ["resistance-fear", "Peur"]
  ].forEach(([key, label]) => {
    const cell = document.createElement("label");
    cell.className = "resistance-field";
    cell.htmlFor = `${character.id}-${key}`;
    const caption = document.createElement("span");
    caption.textContent = label;
    const colon = document.createElement("span");
    colon.textContent = ":";
    const input = document.createElement("input");
    input.id = `${character.id}-${key}`;
    input.name = key;
    input.dataset.field = key;
    input.setAttribute("aria-label", `Résistance ${label}`);
    input.value = character.fields[key] ?? "";
    bindFieldInput(input, key, character);
    cell.append(caption, colon, input);
    resistanceGrid.append(cell);
  });
  resistance.append(resistanceGrid);
  sheet.append(resistance);

  const stats = document.createElement("section");
  stats.className = "stats-block";
  stats.append(renderCharacterMatrix(character));
  sheet.append(stats);

  return sheet;
}

function makeSectionHeading(text) {
  const heading = document.createElement("h3");
  heading.className = "handwritten-heading";
  heading.textContent = text;
  return heading;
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
  content.classList.toggle("is-character-page", page.layout === "character");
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
      : storageMode === "d1"
        ? "Impossible de charger les fiches depuis D1. Vérifiez la configuration Cloudflare."
        : "Les données enregistrées sont illisibles. Elles n'ont pas été remplacées.";
    content.append(notice);
    return;
  }

  if (page.layout === "character") {
    content.append(renderCharacterSheet(character));
    content.scrollTop = 0;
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
  saveActiveSelection();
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
  saveActiveSelection();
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
  saveActiveSelection();
  renderCharacterSelect();
  renderPage(pages[0].id);
});

async function initializeStorage() {
  document.documentElement.dataset.owlbear = String(OBR.isAvailable);
  if (OBR.isAvailable) {
    storageMode = "d1";
    showStatus("Chargement des fiches depuis D1…");
    try {
      playerId = await OBR.player.getId();
      const loaded = await loadD1State(playerId);
      state = { activeId: loaded.activeId, characters: loaded.characters };
      storageReady = true;
      document.querySelector(".status-note").textContent = "Stockage cloud D1";
      if (loaded.migrationWarning) {
        showStatus(`Fiches D1 chargées, mais certaines données locales n'ont pas pu être migrées : ${loaded.migrationWarning.message}`, true);
      } else {
        showStatus("Fiches chargées depuis D1");
      }
    } catch (error) {
      state = { activeId: "", characters: [] };
      showStatus(`Fiches non chargées depuis D1 : ${error.message}`, true);
    }
  } else {
    storageMode = "local";
    document.querySelector(".status-note").textContent = "Stockage local";
    try {
      state = loadLocalState();
      storageReady = true;
      showStatus("Mode local (hors Owlbear Rodeo)");
    } catch (error) {
      state = { activeId: "", characters: [] };
      showStatus(`Fiche non chargée : ${error.message}`, true);
    }
  }
  renderCharacterSelect();
  renderTabs();
  renderPage(pages[0].id);
}

showStatus("Chargement des fiches…");
OBR.onReady(() => { void initializeStorage(); });
