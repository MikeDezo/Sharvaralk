import OBR from "@owlbear-rodeo/sdk";
import "./style.css";

const STORAGE_KEY = "sharvaralk.old-school.characters.v1";
const ACTIVE_KEY = "sharvaralk.old-school.active-character.v1";
const ROLL_HISTORY_KEY = "sharvaralk.old-school.roll-history.v1";
const DICE_PLUS_SOURCE = "sharvaralk-old-school-sheet";
const ROLL_HISTORY_PAGE_ID = "roll-history";
const MIN_POPOVER_WIDTH = 760;
const MIN_POPOVER_HEIGHT = 780;
const STAT_COLUMNS = ["C.C.", "C.T.", "FOR", "END", "ATT", "AGI", "P.V.", "SAG", "INI", "INT", "S.F.", "F.M.", "C.D.", "Soc."];
const EQUIPMENT_SLOT_OPTIONS = [
  "Tête", "Cou", "Épaule Droite", "Épaule Gauche", "Bras Droit", "Bras Gauche",
  "Main Droite", "Main Gauche", "Torse", "Dos", "Ceinture", "Cuisse Droite",
  "Cuisse Gauche", "Jambe Droite", "Jambe Gauche", "Pied Droit", "Pied Gauche", "Autre"
];
const tableSortStates = new Map();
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
        title: "Armes",
        tableIndex: 4,
        table: {
          columns: ["Armes", "Dégât", "Roll", "Description"],
          rows: 2,
          widths: [20, 15, 5, 60],
          storageColumns: [0, 1, null, 3],
          dynamicRows: true,
          rowCountKey: "equipment-weapons-row-count",
          rollColumn: 2,
          formulaColumn: 1,
          placeholders: { 1: "1d8+2" }
        }
      },
      {
        title: "Sac à dos",
        tableIndex: 0,
        columnSpan: 4,
        table: {
          columns: ["Qte", "Objet", "Description"],
          rows: 2,
          widths: [10, 40, 50],
          storageColumns: [1, 0, 3],
          dynamicRows: true,
          sortable: true,
          rowCountKey: "equipment-inventory-row-count"
        }
      },
      {
        title: "Équipement porté",
        tableIndex: 2,
        columnSpan: 3,
        table: {
          columns: ["Emplacement", "Objet", "Notes"],
          rows: 2,
          columnOptions: { 0: EQUIPMENT_SLOT_OPTIONS },
          widths: ["small", "wide", "wide"],
          dynamicRows: true,
          rowCountKey: "equipment-worn-row-count"
        }
      },
      {
        title: "Monnaie & bourses",
        fieldColumns: 1,
        fields: [
          ["platinum", "Platine", "number"],
          ["gold", "Or", "number"],
          ["silver", "Argent", "number"],
          ["copper", "Cuivre", "number"]
        ]
      }
    ]
  },
  {
    id: "skills",
    title: "Compétences",
    subtitle: "Compétences",
    layout: "skills"
  },
  {
    id: "talents",
    title: "Talents",
    subtitle: "Descriptions & règles",
    dynamicCollection: {
      prefix: "talent",
      defaultCount: 8,
      minimumInferredCount: 8,
      createSection: talentSection,
      addLabel: "＋ Ajouter un talent"
    }
  },
  {
    id: "spellbook-one",
    title: "Grimoire",
    subtitle: "Sorts & formules",
    dynamicCollection: {
      prefix: "spell",
      defaultCount: 2,
      createSection: spellSection,
      addLabel: "＋ Ajouter un sort"
    }
  }
];

const SKILL_SECTIONS = [
  {
    title: "Compétences de base",
    columns: [
      [
        ["Canotage", "For"], ["Charisme", "Soc"], ["Commandement", "C.D"],
        ["Commérage", "Soc"], ["Conduite d'attelages", "For"], ["Déguisement", "Soc"],
        ["Déplacement silencieux", "Agi"], ["Dissimulation", "Agi"], ["Équitation", "Agi"],
        ["Escalade", "For"]
      ],
      [
        ["Évaluation", "Int"], ["Fouille", "Int"], ["Intimidation", "For"], ["Jeu", "Int"],
        ["Marchandage", "Int"], ["Natation", "For"], ["Perception", "Int"],
        ["Résistance à l’alcool", "End"], ["Soins des animaux", "Int"], ["Survie", "Int"]
      ]
    ]
  },
  {
    title: "Compétences avancées",
    columns: [
      [
        ["Baratin", "Soc"], ["Braconnage", "Agi"], ["Crochetage", "Agi"], ["Dressage", "Soc"],
        ["Emprise sur les animaux", "Soc"], ["Escamotage", "Agi"], ["Esquive", "Agi"],
        ["Filature", "Agi"], ["Focalisation", "F.M"], ["Hypnotisme", "F.M"]
      ],
      [
        ["Lecture sur les lèvres", "Int"], ["Lire/Écrire", "Int"], ["Navigation", "Agi"],
        ["Orientation", "Int"], ["Pistage", "Int"], ["Préparation de poisons", "Int"],
        ["Sens de la magie", "F.M"], ["Soins", "Int"], ["Torture", "Soc"], ["Ventriloquie", "Soc"]
      ]
    ]
  }
];

const VARIABLE_SKILL_COLUMNS = [
  [
    { name: "Alphabet Secret", attribute: "Int" },
    { name: "Conn. académiques", attribute: "Int" },
    { name: "Conn. générales", attribute: "Int" },
    { name: "Expression Artistique", attribute: "Soc" }
  ],
  [
    { name: "Langage mystique", attribute: "Int" },
    { name: "Langage secret", attribute: "Int" },
    { name: "Langue", attribute: "Int" },
    { name: "Métier", attribute: "" }
  ]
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

function talentSection(number) {
  return {
    title: `Talent ${number}`,
    fields: [
      [`talent-${number}-name`, "Nom du talent", "text"],
      [`talent-${number}-description`, "Description / effets", "textarea", "large"]
    ]
  };
}

function getDynamicCollectionCount(character, collection) {
  const countKey = `${collection.prefix}-count`;
  const savedCount = Number(character.fields[countKey]);
  if (Number.isInteger(savedCount) && savedCount >= 0) return savedCount;

  const fieldPattern = new RegExp(`^${collection.prefix}-(\\d+)-`);
  const existingNumbers = Object.keys(character.fields)
    .map((key) => key.match(fieldPattern))
    .filter(Boolean)
    .map((match) => Number(match[1]));
  return existingNumbers.length > 0
    ? Math.max(collection.minimumInferredCount ?? 0, ...existingNumbers)
    : collection.defaultCount;
}

function removeDynamicCollectionItem(character, collection, number) {
  const count = getDynamicCollectionCount(character, collection);
  const fieldPattern = new RegExp(`^${collection.prefix}-(\\d+)-(.+)$`);
  const fieldsByNumber = Object.keys(character.fields)
    .map((key) => ({ key, match: key.match(fieldPattern) }))
    .filter(({ match }) => match && Number(match[1]) >= number);
  const suffixes = new Set(fieldsByNumber.map(({ match }) => match[2]));

  for (let current = number; current < count; current += 1) {
    for (const suffix of suffixes) {
      const currentKey = `${collection.prefix}-${current}-${suffix}`;
      const nextKey = `${collection.prefix}-${current + 1}-${suffix}`;
      if (Object.hasOwn(character.fields, nextKey)) {
        character.fields[currentKey] = character.fields[nextKey];
      } else {
        delete character.fields[currentKey];
      }
    }
  }
  for (const { key, match } of fieldsByNumber) {
    if (Number(match[1]) === count) delete character.fields[key];
  }
  character.fields[`${collection.prefix}-count`] = String(count - 1);
}

function newCharacter() {
  return { id: crypto.randomUUID(), name: "Nouveau personnage", assignedPlayerId: null, fields: {} };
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

  parsed.characters.forEach((character) => {
    migrateCharacterFields(character);
    character.assignedPlayerId ??= null;
  });
  const activeId = parsed.characters.some((character) => character.id === parsed.activeId)
    ? parsed.activeId
    : parsed.characters[0]?.id ?? "";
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
    (character.assignedPlayerId === null || typeof character.assignedPlayerId === "string") &&
    character.fields &&
    typeof character.fields === "object" &&
    !Array.isArray(character.fields) &&
    Object.values(character.fields).every((value) => typeof value === "string");
}

async function requestCharacters(method, roomId, playerId, characters) {
  const url = new URL("/api/characters", window.location.origin);
  if (method === "GET") {
    url.searchParams.set("roomId", roomId);
    url.searchParams.set("playerId", playerId);
  }
  const options = { method };
  if (method !== "GET") {
    options.headers = { "content-type": "application/json" };
    options.body = JSON.stringify({ roomId, playerId, characters });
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

async function requestCharacter(method, roomId, characterId, character) {
  const url = new URL(`/api/characters/${encodeURIComponent(characterId)}`, window.location.origin);
  if (method === "DELETE") url.searchParams.set("roomId", roomId);
  const response = await fetch(url, {
    method,
    headers: method === "PUT" ? { "content-type": "application/json" } : undefined,
    body: method === "PUT" ? JSON.stringify({ roomId, character }) : undefined
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Le serveur a renvoyé une réponse illisible.");
  }
  if (!response.ok) {
    throw new Error(result.error || `Erreur HTTP ${response.status}`);
  }
  return result;
}

async function loadD1State(roomId, playerId, isGM) {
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

  let remoteCharacters = (await requestCharacters("GET", roomId, playerId)).characters;
  if (localState) {
    if (localState.characters.length > 0) {
      const characters = localState.characters.map((character) => ({
        ...character,
        assignedPlayerId: character.assignedPlayerId ?? (isGM ? null : playerId)
      }));
      await requestCharacters("POST", roomId, playerId, characters);
      remoteCharacters = (await requestCharacters("GET", roomId, playerId)).characters;
    }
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

  let savedActiveId = null;
  try {
    savedActiveId = localStorage.getItem(ACTIVE_KEY);
  } catch (error) {
    migrationWarning ??= error;
  }
  const preferredId = localState?.activeId ?? savedActiveId;
  const visibleCharacters = isGM
    ? remoteCharacters
    : remoteCharacters.filter((character) => character.assignedPlayerId === playerId);
  const activeId = visibleCharacters.some((character) => character.id === preferredId)
    ? preferredId
    : visibleCharacters[0]?.id ?? "";
  if (activeId) {
    try {
      localStorage.setItem(ACTIVE_KEY, activeId);
    } catch (error) {
      migrationWarning ??= error;
    }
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

function removeBackpackWeightFields(character) {
  let changed = false;
  for (const key of Object.keys(character.fields)) {
    if (/^equipment-table-0-\d+-2$/.test(key)) {
      delete character.fields[key];
      changed = true;
    }
  }
  return changed;
}

let state = { activeId: "", characters: [] };
let storageReady = false;
let storageMode = "local";
let playerId = "";
let roomId = "";
let isGM = false;
let statRollTarget = "everyone";
let rollHistory = [];
let rollHistoryLoadError = "";
let roomPlayers = [];
let saveTimer;
const pendingCharacters = new Map();
let savingRemote = false;
let remoteSavePromise;
let refreshQueued = false;
let statusTimer;
const tabContainer = document.querySelector("#page-tabs");
const content = document.querySelector("#sheet-content");
const characterSelect = document.querySelector("#character-select");
const assignmentControl = document.querySelector("#assignment-control");
const assignmentSelect = document.querySelector("#character-assignment");
const saveStatus = document.querySelector("#save-status");
const appShell = document.querySelector(".app-shell");
let currentPageId = pages[0].id;

async function getPopoverSize() {
  const [width, height] = await Promise.all([
    OBR.action.getWidth(),
    OBR.action.getHeight()
  ]);
  return {
    width: Math.max(MIN_POPOVER_WIDTH, width ?? MIN_POPOVER_WIDTH),
    height: Math.max(MIN_POPOVER_HEIGHT, height ?? MIN_POPOVER_HEIGHT)
  };
}

async function setPopoverSize(width, height, axes) {
  const updates = [];
  if (axes.includes("x")) updates.push(OBR.action.setWidth(Math.max(MIN_POPOVER_WIDTH, Math.round(width))));
  if (axes.includes("y")) updates.push(OBR.action.setHeight(Math.max(MIN_POPOVER_HEIGHT, Math.round(height))));
  await Promise.all(updates);
}

function updateResizeControlInsets() {
  const root = document.documentElement;
  root.style.setProperty("--page-scrollbar-width", `${Math.max(0, window.innerWidth - root.clientWidth)}px`);
  root.style.setProperty("--page-scrollbar-height", `${Math.max(0, window.innerHeight - root.clientHeight)}px`);
}

function installPageResize() {
  if (!OBR.isAvailable) return;

  for (const handle of document.querySelectorAll(".page-resize-handle")) {
    const axes = handle.dataset.resize;

    handle.addEventListener("pointerdown", async (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const pointerId = event.pointerId;
      handle.setPointerCapture(event.pointerId);
      let finishResize = () => {};

      try {
        const size = await getPopoverSize();
        if (!handle.hasPointerCapture(pointerId)) return;

        const initial = {
          x: event.clientX,
          y: event.clientY,
          width: size.width,
          height: size.height
        };
        let nextWidth = size.width;
        let nextHeight = size.height;
        let updatePending = false;
        let updating = false;
        let resizeFrame = 0;
        appShell.classList.add("is-resizing");

        const flushResize = async () => {
          if (updating || !updatePending) return;
          updating = true;
          updatePending = false;
          try {
            await setPopoverSize(nextWidth, nextHeight, axes);
          } catch (error) {
            finishResize();
            showStatus(`Impossible de redimensionner la fenêtre : ${error.message}`, true);
          } finally {
            updating = false;
            if (updatePending) void flushResize();
          }
        };
        const scheduleResize = () => {
          updatePending = true;
          if (resizeFrame) return;
          resizeFrame = requestAnimationFrame(() => {
            resizeFrame = 0;
            void flushResize();
          });
        };
        const onPointerMove = (moveEvent) => {
          if (axes.includes("x")) {
            nextWidth = Math.max(MIN_POPOVER_WIDTH, initial.width + moveEvent.clientX - initial.x);
          }
          if (axes.includes("y")) {
            nextHeight = Math.max(MIN_POPOVER_HEIGHT, initial.height + moveEvent.clientY - initial.y);
          }
          scheduleResize();
        };
        finishResize = () => {
          appShell.classList.remove("is-resizing");
          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("pointerup", finishResize);
          window.removeEventListener("pointercancel", finishResize);
        };

        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", finishResize);
        window.addEventListener("pointercancel", finishResize);
      } catch (error) {
        if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
        showStatus(`Impossible de redimensionner la fenêtre : ${error.message}`, true);
      }
    });

    handle.addEventListener("keydown", async (event) => {
      const step = event.shiftKey ? 40 : 16;
      let deltaX = 0;
      let deltaY = 0;
      if (axes.includes("x") && event.key === "ArrowRight") deltaX = step;
      if (axes.includes("x") && event.key === "ArrowLeft") deltaX = -step;
      if (axes.includes("y") && event.key === "ArrowDown") deltaY = step;
      if (axes.includes("y") && event.key === "ArrowUp") deltaY = -step;
      if (!deltaX && !deltaY) return;

      event.preventDefault();
      try {
        const size = await getPopoverSize();
        await setPopoverSize(size.width + deltaX, size.height + deltaY, axes);
      } catch (error) {
        showStatus(`Impossible de redimensionner la fenêtre : ${error.message}`, true);
      }
    });
  }
}

function observeSheetScale() {
  if (!OBR.isAvailable) return;
  const updateScale = () => {
    const scale = Math.max(1, Math.min(1.4, appShell.clientWidth / MIN_POPOVER_WIDTH));
    document.documentElement.style.setProperty("--sheet-scale", String(scale));
  };
  new ResizeObserver(updateScale).observe(appShell);
  updateScale();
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

function saveState(character = activeCharacter()) {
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

  if (!character) return;
  pendingCharacters.set(character.id, {
    ...character,
    fields: { ...character.fields }
  });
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
  if (remoteSavePromise) return remoteSavePromise;
  if (pendingCharacters.size === 0) return true;
  savingRemote = true;
  remoteSavePromise = (async () => {
    let failed = false;
    let notificationFailed = false;
    while (pendingCharacters.size > 0) {
      const [characterId, snapshot] = pendingCharacters.entries().next().value;
      pendingCharacters.delete(characterId);
      try {
        await requestCharacter("PUT", roomId, characterId, snapshot);
        try {
          await OBR.broadcast.sendMessage("sharvaralk.characters", { roomId }, { destination: "REMOTE" });
        } catch (error) {
          notificationFailed = true;
          console.error("Could not notify room participants about a saved character:", error);
        }
      } catch (error) {
        const hasNewerSnapshot = pendingCharacters.has(characterId);
        if (!hasNewerSnapshot) pendingCharacters.set(characterId, snapshot);
        showStatus(`Échec de sauvegarde D1 : ${error.message}`, true);
        if (hasNewerSnapshot) continue;
        failed = true;
        break;
      }
    }
    if (!failed) {
      showStatus(notificationFailed
        ? "Fiches enregistrées, mais les autres participants doivent actualiser."
        : "Modifications enregistrées dans D1", notificationFailed);
    }
    return !failed;
  })().finally(() => {
    savingRemote = false;
    remoteSavePromise = undefined;
    if (refreshQueued) {
      refreshQueued = false;
      void refreshRoomState();
    }
  });
  return remoteSavePromise;
}

function visibleCharacters() {
  if (storageMode !== "d1" || isGM) return state.characters;
  return state.characters.filter((character) => character.assignedPlayerId === playerId);
}

function characterOptionLabel(character) {
  if (!isGM) return character.name;
  if (!character.assignedPlayerId) return `${character.name} — PNJ`;
  const player = roomPlayers.find((candidate) => candidate.id === character.assignedPlayerId);
  return `${character.name} — ${player?.name ?? "joueur absent"}`;
}

async function refreshRoomState() {
  if (!storageReady || storageMode !== "d1") return;
  if (savingRemote || pendingCharacters.size > 0) {
    refreshQueued = true;
    return;
  }
  try {
    const characters = (await requestCharacters("GET", roomId, playerId)).characters;
    if (savingRemote || pendingCharacters.size > 0) {
      refreshQueued = true;
      return;
    }
    state.characters = characters;
    if (!visibleCharacters().some((character) => character.id === state.activeId)) {
      state.activeId = visibleCharacters()[0]?.id ?? "";
    }
    renderCharacterSelect();
    renderPage(currentPageId);
    showStatus("Feuilles de la salle actualisées");
  } catch (error) {
    showStatus(`Impossible d’actualiser les feuilles : ${error.message}`, true);
  }
}

function activeCharacter() {
  return visibleCharacters().find((character) => character.id === state.activeId);
}

function setCharacterName(character, name) {
  character.name = name.trim() || "Personnage sans nom";
  const option = characterSelect.querySelector(`option[value="${CSS.escape(character.id)}"]`);
  if (option) option.textContent = characterOptionLabel(character);
}

function renderCharacterSelect() {
  const characters = visibleCharacters();
  characterSelect.replaceChildren();
  for (const character of characters) {
    const option = document.createElement("option");
    option.value = character.id;
    option.textContent = characterOptionLabel(character);
    option.selected = character.id === state.activeId;
    characterSelect.append(option);
  }
  characterSelect.disabled = !storageReady || characters.length <= 1;
  tabContainer.hidden = characters.length === 0;
  const addButton = document.querySelector("#add-character");
  const deleteButton = document.querySelector("#delete-character");
  addButton.hidden = !storageReady || !isGM;
  deleteButton.hidden = !storageReady || !isGM;
  addButton.disabled = !storageReady;
  deleteButton.disabled = !storageReady || !activeCharacter();
  renderAssignmentControl();
}

function renderAssignmentControl() {
  assignmentControl.hidden = !storageReady || !isGM || !activeCharacter();
  assignmentSelect.replaceChildren();
  if (assignmentControl.hidden) return;

  const unassigned = document.createElement("option");
  unassigned.value = "";
  unassigned.textContent = "PNJ — non attribué";
  assignmentSelect.append(unassigned);

  for (const player of roomPlayers.filter((candidate) => candidate.role === "PLAYER")) {
    const option = document.createElement("option");
    option.value = player.id;
    option.textContent = player.name;
    assignmentSelect.append(option);
  }

  const character = activeCharacter();
  if (character.assignedPlayerId && !roomPlayers.some((player) => player.id === character.assignedPlayerId)) {
    const unavailable = document.createElement("option");
    unavailable.value = character.assignedPlayerId;
    unavailable.textContent = "Joueur absent";
    assignmentSelect.append(unavailable);
  }
  assignmentSelect.value = character.assignedPlayerId ?? "";
}

function renderTabs(selectedPage = pages[0].id) {
  tabContainer.replaceChildren();
  tabContainer.hidden = visibleCharacters().length === 0 && !isGM;
  const addTab = (pageId, title) => {
    const button = document.createElement("button");
    button.className = "page-tab";
    button.type = "button";
    button.textContent = title;
    button.dataset.pageId = pageId;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(pageId === selectedPage));
    button.addEventListener("click", () => renderPage(pageId));
    tabContainer.append(button);
  };
  for (const page of pages) {
    addTab(page.id, page.title);
  }
  if (isGM) addTab(ROLL_HISTORY_PAGE_ID, "Historique des jets");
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
    saveState(character);
  });
}

function checkDicePlusReady() {
  const requestId = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    let settled = false;
    let unsubscribe = () => {};
    let timeoutId;
    const finish = (ready, error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      unsubscribe();
      if (error) reject(error);
      else resolve(ready);
    };

    unsubscribe = OBR.broadcast.onMessage("dice-plus/isReady", (event) => {
      const data = event.data;
      if (data && typeof data === "object" && data.requestId === requestId && data.ready === true) {
        finish(true);
      }
    });
    timeoutId = setTimeout(() => finish(false), 1000);
    void OBR.broadcast.sendMessage("dice-plus/isReady", {
      requestId,
      timestamp: Date.now()
    }, { destination: "ALL" }).catch((error) => finish(false, error));
  });
}

function requestDicePlusRoll(rollId, playerId, playerName, rollTarget, receiveResult = true, diceNotation = "1d100") {
  const request = {
    rollId,
    playerId,
    playerName,
    rollTarget,
    diceNotation,
    showResults: true,
    timestamp: Date.now(),
    source: DICE_PLUS_SOURCE
  };
  if (!receiveResult) {
    return OBR.broadcast.sendMessage("dice-plus/roll-request", request, { destination: "ALL" })
      .then(() => null);
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let unsubscribeResult = () => {};
    let unsubscribeError = () => {};
    let timeoutId;
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      unsubscribeResult();
      unsubscribeError();
      if (error) reject(error);
      else resolve(result);
    };

    unsubscribeResult = OBR.broadcast.onMessage(`${DICE_PLUS_SOURCE}/roll-result`, (event) => {
      const data = event.data;
      if (!data || typeof data !== "object" || data.rollId !== rollId) return;
      const totalValue = data.result?.totalValue;
      if (!Number.isFinite(totalValue) || (diceNotation === "1d100" && (!Number.isInteger(totalValue) || totalValue < 1 || totalValue > 100))) {
        finish(new Error("Dice+ returned an invalid dice result."));
        return;
      }
      finish(null, totalValue);
    });
    unsubscribeError = OBR.broadcast.onMessage(`${DICE_PLUS_SOURCE}/roll-error`, (event) => {
      const data = event.data;
      if (!data || typeof data !== "object" || data.rollId !== rollId || data.warning === true) return;
      finish(new Error(String(data.error || "Dice+ could not complete the roll.")));
    });
    timeoutId = setTimeout(() => finish(new Error("Dice+ did not return a result in time.")), 30000);
    void OBR.broadcast.sendMessage("dice-plus/roll-request", request, { destination: "ALL" })
      .catch((error) => finish(error));
  });
}

function normalizeDiceFormula(formula) {
  const notation = formula.replace(/\s+/g, "");
  const formulaPattern = /^(?:[1-9]\d*)?d(?:[1-9]\d*|%)(?:[+-](?:(?:[1-9]\d*)?d(?:[1-9]\d*|%)|\d+(?:\.\d+)?))*$/i;
  return notation.length <= 64 && formulaPattern.test(notation) ? notation : null;
}

async function rollDiceFormula(button, formula, resultOutput) {
  if (button.disabled) return;
  const notation = normalizeDiceFormula(formula);
  if (!notation) {
    const message = "Formule de dégâts invalide. Exemple : 1d8+2.";
    resultOutput.textContent = "!";
    resultOutput.title = message;
    showStatus(message, true);
    return;
  }

  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  resultOutput.textContent = "…";
  resultOutput.title = "";
  try {
    if (!OBR.isAvailable) throw new Error("Les jets Dice+ sont disponibles dans Owlbear Rodeo uniquement.");
    if (!(await checkDicePlusReady())) throw new Error("Dice+ n'est pas chargé ou n'a pas répondu.");

    const [playerId, playerName] = await Promise.all([
      OBR.player.getId(),
      OBR.player.getName()
    ]);
    const result = await requestDicePlusRoll(
      `weapon:${crypto.randomUUID()}`,
      playerId,
      playerName,
      "everyone",
      true,
      notation
    );
    resultOutput.textContent = String(result);
    resultOutput.title = `${notation} = ${result}`;
    showStatus(`Dégâts ${notation} : ${result}`);
  } catch (error) {
    const message = `Jet de dégâts impossible : ${error.message}`;
    resultOutput.textContent = "!";
    resultOutput.title = message;
    showStatus(message, true);
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }
}

function setRollResult(output, message, outcomeClass) {
  output.classList.remove("is-success", "is-failure", "is-critical", "is-critical-failure");
  if (outcomeClass) output.classList.add(outcomeClass);
  output.textContent = message;
  output.hidden = false;
}

function getStatRollOutcome(roll, total) {
  if (roll === 100) return { label: "Échec critique", className: "is-critical-failure", variant: "ERROR" };
  if (roll < total) return { label: "Succès", className: "is-success", variant: "SUCCESS" };
  if (roll > total) return { label: "Échec", className: "is-failure", variant: "ERROR" };
  return { label: "Critique", className: "is-critical", variant: "INFO" };
}

function getRollHistoryStorageKey() {
  return `${ROLL_HISTORY_KEY}.${roomId}`;
}

function isValidRollHistoryEntry(entry) {
  return entry &&
    typeof entry === "object" &&
    typeof entry.id === "string" &&
    Number.isFinite(entry.timestamp) &&
    typeof entry.playerName === "string" &&
    Number.isInteger(entry.columnIndex) &&
    entry.columnIndex >= 0 &&
    entry.columnIndex < STAT_COLUMNS.length &&
    Number.isFinite(entry.total) &&
    Number.isInteger(entry.roll) &&
    entry.roll >= 1 &&
    entry.roll <= 100 &&
    ["Succès", "Échec", "Critique", "Échec critique"].includes(entry.outcome) &&
    ["everyone", "gm_only", "self"].includes(entry.rollTarget);
}

function loadRollHistory() {
  if (!isGM || !roomId) return [];
  try {
    const saved = localStorage.getItem(getRollHistoryStorageKey());
    if (saved === null) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every(isValidRollHistoryEntry)) {
      throw new Error("Les données de l'historique des jets ne sont pas valides.");
    }
    return parsed;
  } catch (error) {
    rollHistoryLoadError = `Impossible de charger l'historique des jets : ${error.message}`;
    return [];
  }
}

function saveRollHistory() {
  try {
    localStorage.setItem(getRollHistoryStorageKey(), JSON.stringify(rollHistory));
    return true;
  } catch (error) {
    showStatus(`Impossible d'enregistrer l'historique des jets : ${error.message}`, true);
    return false;
  }
}

function recordRollHistoryEntry(entry) {
  if (!isGM || rollHistory.some((roll) => roll.id === entry.id)) return;
  rollHistory.unshift(entry);
  saveRollHistory();
  if (currentPageId === ROLL_HISTORY_PAGE_ID) renderPage(ROLL_HISTORY_PAGE_ID);
}

function showStatRollNotification(data) {
  if (!data || typeof data !== "object" || typeof data.rollId !== "string") return;
  const [type, targetValue, totalValue, requestId] = data.rollId.split(":");
  const total = Number(totalValue);
  const roll = data.result?.totalValue;
  let checkName;
  let columnIndex;
  if (type === "stat") {
    columnIndex = Number(targetValue);
    checkName = STAT_COLUMNS[columnIndex];
  } else if (type === "skill") {
    try {
      checkName = decodeURIComponent(targetValue);
    } catch {
      return;
    }
  }
  if (
    !checkName ||
    !requestId ||
    (type === "stat" && (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex >= STAT_COLUMNS.length)) ||
    (type !== "stat" && type !== "skill") ||
    !Number.isFinite(total) ||
    !Number.isInteger(roll) ||
    roll < 1 ||
    roll > 100
  ) {
    return;
  }

  const visibleToPlayer = data.rollTarget === "everyone" ||
    (data.rollTarget === "gm_only" && isGM) ||
    (data.rollTarget === "self" && data.playerId === playerId);
  if (!visibleToPlayer) return;

  const outcome = getStatRollOutcome(roll, total);
  const message = `${checkName} : D100 ${roll} contre Total ${total} — ${outcome.label}`;
  if (type === "stat") {
    recordRollHistoryEntry({
      id: data.rollId,
      timestamp: Number.isFinite(data.timestamp) ? data.timestamp : Date.now(),
      playerName: typeof data.playerName === "string" ? data.playerName : "Joueur inconnu",
      columnIndex,
      total,
      roll,
      outcome: outcome.label,
      rollTarget: data.rollTarget
    });
  }
  void OBR.notification.show(message, outcome.variant).catch((error) => {
    showStatus(`Résultat obtenu, mais notification Owlbear impossible : ${error.message}`, true);
  });
}

function renderRollHistoryPage() {
  const toolbar = document.createElement("div");
  toolbar.className = "roll-history-toolbar";
  const heading = document.createElement("h2");
  heading.textContent = "Historique des jets";
  const clearButton = document.createElement("button");
  clearButton.className = "roll-history-clear";
  clearButton.type = "button";
  clearButton.textContent = "Effacer l'historique";
  clearButton.addEventListener("click", () => {
    rollHistory = [];
    const saved = saveRollHistory();
    renderPage(ROLL_HISTORY_PAGE_ID);
    if (saved) showStatus("Historique des jets effacé");
  });
  toolbar.append(heading, clearButton);
  content.append(toolbar);

  if (rollHistory.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Aucun jet de caractéristique enregistré.";
    content.append(empty);
    return;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "roll-history-table-wrapper";
  const table = document.createElement("table");
  table.className = "roll-history-table";
  const headers = ["Date", "Joueur", "Caractéristique", "D100", "Total", "Résultat", "Visibilité"];
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  for (const header of headers) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = header;
    headerRow.append(cell);
  }
  thead.append(headerRow);
  table.append(thead);

  const targetLabels = {
    everyone: "Tout le monde",
    gm_only: "MJ uniquement",
    self: "Caché (moi seul)"
  };
  const tbody = document.createElement("tbody");
  for (const roll of rollHistory) {
    const row = document.createElement("tr");
    const values = [
      new Date(roll.timestamp).toLocaleString("fr-FR"),
      roll.playerName,
      STAT_COLUMNS[roll.columnIndex],
      String(roll.roll),
      String(roll.total),
      roll.outcome,
      targetLabels[roll.rollTarget]
    ];
    for (const [index, value] of values.entries()) {
      const cell = document.createElement("td");
      cell.textContent = value;
      if (index === 5) cell.className = `roll-history-result ${getStatRollOutcome(roll.roll, roll.total).className}`;
      row.append(cell);
    }
    tbody.append(row);
  }
  table.append(tbody);
  wrapper.append(table);
  content.append(wrapper);
}

async function rollCheck(totalCell, checkName, checkType, targetValue, resultOutput, rollTarget) {
  if (totalCell.dataset.rolling === "true") return;
  const totalText = totalCell.textContent.trim();
  const baseTotal = Number(totalText);
  if (totalText === "" || !Number.isFinite(baseTotal)) {
    const message = "Renseignez des valeurs numériques pour calculer le Total.";
    setRollResult(resultOutput, message);
    showStatus(message, true);
    return;
  }

  totalCell.dataset.rolling = "true";
  totalCell.setAttribute("aria-busy", "true");
  try {
    const bonusMalusInput = window.prompt("Bonus/Malus ?", "0");
    if (bonusMalusInput === null) return;
    const bonusMalusText = bonusMalusInput.trim();
    const bonusMalus = Number(bonusMalusText);
    if (bonusMalusText === "" || !Number.isFinite(bonusMalus)) {
      const message = "Saisissez un nombre valide pour le bonus ou le malus.";
      setRollResult(resultOutput, message);
      showStatus(message, true);
      return;
    }

    const total = baseTotal + bonusMalus;
    if (!Number.isFinite(total)) throw new Error("Le Total modifié n'est pas valide.");
    setRollResult(resultOutput, "Jet D100 en cours…");
    if (!OBR.isAvailable) throw new Error("Les jets Dice+ sont disponibles dans Owlbear Rodeo uniquement.");
    if (!(await checkDicePlusReady())) throw new Error("Dice+ n'est pas chargé ou n'a pas répondu.");

    const [playerId, playerName] = await Promise.all([
      OBR.player.getId(),
      OBR.player.getName()
    ]);
    const canSeeResult = rollTarget !== "gm_only" || isGM;
    const rollIdTarget = checkType === "skill" ? encodeURIComponent(targetValue) : targetValue;
    const rollId = `${checkType}:${rollIdTarget}:${total}:${crypto.randomUUID()}`;
    const roll = await requestDicePlusRoll(
      rollId,
      playerId,
      playerName,
      rollTarget,
      canSeeResult
    );
    if (!canSeeResult) {
      const message = "Jet D100 envoyé au MJ; résultat masqué.";
      setRollResult(resultOutput, message);
      showStatus(message);
      return;
    }

    const outcome = getStatRollOutcome(roll, total);
    totalCell.title = `Dernier jet : ${roll} contre ${total} — ${outcome.label}. Cliquer pour relancer.`;
    const message = `${checkName} : D100 ${roll} contre Total ${total} — ${outcome.label}`;
    setRollResult(resultOutput, message, outcome.className);
    showStatus(message);
  } catch (error) {
    const message = `Jet D100 impossible : ${error.message}`;
    setRollResult(resultOutput, message);
    showStatus(message, true);
  } finally {
    delete totalCell.dataset.rolling;
    totalCell.removeAttribute("aria-busy");
  }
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
  const columns = STAT_COLUMNS;
  const rows = ["Norm.", "P.C.", "Mod.", "Bonus", "Total"];
  const container = document.createElement("div");
  container.className = "stat-matrix-container";
  const matrix = document.createElement("div");
  matrix.className = "stat-matrix";
  matrix.setAttribute("role", "table");
  matrix.setAttribute("aria-label", "Caractéristiques");
  const totalInputs = [];
  const totalTitle = "Cliquer ou appuyer sur Entrée pour lancer un D100 avec un bonus ou malus.";
  const resultOutput = document.createElement("p");
  resultOutput.className = "stat-roll-result";
  resultOutput.setAttribute("role", "status");
  resultOutput.hidden = true;
  const visibilityLabel = document.createElement("label");
  visibilityLabel.className = "stat-roll-visibility";
  visibilityLabel.htmlFor = "stat-roll-target";
  visibilityLabel.append(document.createTextNode("Visibilité des jets"));
  const visibilitySelect = document.createElement("select");
  visibilitySelect.id = "stat-roll-target";
  visibilitySelect.setAttribute("aria-label", "Visibilité des jets de caractéristique");
  [
    ["everyone", "Tout le monde"],
    ["gm_only", "MJ uniquement"],
    ["self", "Caché (moi seul)"]
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    visibilitySelect.append(option);
  });
  visibilitySelect.value = statRollTarget;
  visibilitySelect.addEventListener("change", () => { statRollTarget = visibilitySelect.value; });
  visibilityLabel.append(visibilitySelect);

  const updateTotals = () => {
    resultOutput.textContent = "";
    resultOutput.hidden = true;
    resultOutput.classList.remove("is-success", "is-failure", "is-critical", "is-critical-failure");
    totalInputs.forEach((input, columnIndex) => {
      input.title = totalTitle;
      const total = getCharacterStatTotal(character, columnIndex);
      input.textContent = total === null ? "" : String(total);
    });
  };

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
      const isTotal = rowIndex === rows.length - 1;
      const input = isTotal ? document.createElement("button") : document.createElement("input");
      input.className = "stat-input";
      input.dataset.field = key;
      if (isTotal) {
        input.type = "button";
        input.classList.add("is-total");
        input.setAttribute("aria-label", `Total, ${column}; cliquer ou appuyer sur Entrée pour saisir un bonus ou malus et lancer un D100`);
        totalInputs.push(input);
        input.addEventListener("click", () => {
          void rollCheck(input, column, "stat", columnIndex, resultOutput, visibilitySelect.value);
        });
      } else {
        input.type = "text";
        input.inputMode = "text";
        input.setAttribute("aria-label", `${rowName}, ${column}`);
        input.setAttribute("role", "cell");
        input.value = character.fields[key] ?? "";
        bindFieldInput(input, key, character);
        input.addEventListener("input", updateTotals);
      }
      matrix.append(input);
    });
  });
  updateTotals();
  container.append(matrix, visibilityLabel, resultOutput);
  return container;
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
    ["hostile", "Animosité"],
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
  const experienceInput = document.createElement("div");
  experienceInput.className = "level-box split-value-box";
  experienceInput.append(
    renderLineField(character, "experience", "Expérience actuelle", { hiddenLabel: true, type: "number", className: "split-value" }),
    renderLineField(character, "experience-next-level", "Expérience nécessaire pour le niveau suivant", { hiddenLabel: true, type: "number", className: "split-value" })
  );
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
  hitPoints.append(renderLineField(character, "hit-points", "Points de vie maximum", {
    hiddenLabel: true,
    className: "hp-maximum"
  }));
  const hpValues = document.createElement("div");
  hpValues.className = "hp-current split-value-box";
  hpValues.append(
    renderLineField(character, "current-hp", "Points de vie actuels", { hiddenLabel: true, className: "split-value" }),
    renderLineField(character, "hit-points-total", "Points de vie totaux", { hiddenLabel: true, className: "split-value" })
  );
  hitPoints.append(hpValues);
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
  if (table.dynamicRows) {
    return renderDynamicTable(section, pageId, sectionIndex, character);
  }

  const grid = document.createElement("div");
  grid.className = `sheet-table${table.paired ? " sheet-table-paired" : ""}`;
  grid.style.setProperty("--column-count", String(table.columns.length));
  grid.style.setProperty("--column-widths", getTableGridTemplate(table));

  for (const [index, title] of table.columns.entries()) {
    const heading = document.createElement("span");
    heading.className = "table-heading";
    heading.textContent = title;
    if (table.widths[index] === "small" || (typeof table.widths[index] === "number" && table.widths[index] <= 10)) heading.classList.add("is-small");
    grid.append(heading);
  }

  const rowCount = typeof table.rows === "number" ? table.rows : table.rows.length;
  for (let row = 0; row < rowCount; row += 1) {
    for (let column = 0; column < table.columns.length; column += 1) {
      const storageColumn = table.storageColumns?.[column] ?? column;
      const fieldKey = `${pageId}-table-${sectionIndex}-${row}-${storageColumn}`;
      const input = document.createElement("input");
      input.className = "table-input";
      input.type = "text";
      input.dataset.field = fieldKey;
      input.setAttribute("aria-label", `${section.title}, ligne ${row + 1}, ${table.columns[column]}`);
      if (table.widths[column] === "small" || (typeof table.widths[column] === "number" && table.widths[column] <= 10)) input.classList.add("is-small");
      if (table.paired && column === 2) input.classList.add("pair-divider");
      input.value = character.fields[fieldKey] ?? (typeof table.rows === "number" ? "" : table.rows[row] ?? "");
      input.addEventListener("input", () => {
        character.fields[fieldKey] = input.value;
        saveState(character);
      });
      grid.append(input);
    }
  }
  return grid;
}

function getTableGridTemplate(table) {
  return table.widths.map((width) => typeof width === "number" ? `${width}%` : width === "small" ? "0.68fr" : "1.4fr").join(" ");
}

function renderDynamicTable(section, pageId, sectionIndex, character) {
  const table = section.table;
  const countKey = table.rowCountKey ?? `${pageId}-table-${sectionIndex}-row-count`;
  const savedCount = Number(character.fields[countKey]);
  const defaultRowCount = typeof table.rows === "number" ? table.rows : table.rows.length;
  const rowCount = Number.isInteger(savedCount) && savedCount >= 0 ? savedCount : defaultRowCount;
  const storageColumns = table.storageColumns ?? table.columns.map((_, index) => index);
  const storedColumns = storageColumns.filter(Number.isInteger);
  const sortState = table.sortable ? tableSortStates.get(character.id) : null;
  const tableElement = document.createElement("div");
  tableElement.className = "inventory-table";

  const header = document.createElement("div");
  header.className = "inventory-row inventory-table-header";
  const headerActionSpacer = document.createElement("span");
  headerActionSpacer.setAttribute("aria-hidden", "true");
  const headerColumns = document.createElement("div");
  headerColumns.className = "inventory-data-grid";
  headerColumns.style.setProperty("--inventory-column-widths", getTableGridTemplate(table));
  for (const [column, title] of table.columns.entries()) {
    if (!table.sortable) {
      const heading = document.createElement("span");
      const isSmall = table.widths[column] === "small" ||
        (typeof table.widths[column] === "number" && table.widths[column] <= 10);
      heading.className = `table-heading${isSmall ? " is-small" : ""}`;
      heading.textContent = title;
      headerColumns.append(heading);
      continue;
    }

    const sortButton = document.createElement("button");
    sortButton.className = "inventory-sort-button";
    sortButton.type = "button";
    if (table.widths[column] === "small" || (typeof table.widths[column] === "number" && table.widths[column] <= 10)) {
      sortButton.classList.add("is-small");
    }
    const isSorted = sortState?.column === column;
    sortButton.textContent = `${title}${isSorted ? sortState.ascending ? " ↑" : " ↓" : ""}`;
    sortButton.setAttribute("aria-label", `Trier par ${title}${isSorted ? `, ordre ${sortState.ascending ? "croissant" : "décroissant"}` : ""}`);
    sortButton.addEventListener("click", () => {
      const ascending = sortState?.column === column ? !sortState.ascending : true;
      const sortStorageColumn = storedColumns[column];
      const values = Array.from({ length: rowCount }, (_, row) => ({
        row,
        sortValue: character.fields[`${pageId}-table-${sectionIndex}-${row}-${sortStorageColumn}`] ?? ""
      }));
      values.sort((left, right) => {
        const leftValue = left.sortValue.trim();
        const rightValue = right.sortValue.trim();
        if (!leftValue) return rightValue ? 1 : left.row - right.row;
        if (!rightValue) return -1;
        const leftNumber = Number(leftValue);
        const rightNumber = Number(rightValue);
        const comparison = Number.isFinite(leftNumber) && Number.isFinite(rightNumber)
          ? leftNumber - rightNumber
          : leftValue.localeCompare(rightValue, "fr", { numeric: true, sensitivity: "base" });
        return (ascending ? comparison : -comparison) || left.row - right.row;
      });

      const movedRows = values.map(({ row }) => storedColumns.map((storageColumn) =>
        character.fields[`${pageId}-table-${sectionIndex}-${row}-${storageColumn}`]
      ));
      for (const [row, rowValues] of movedRows.entries()) {
        for (const [column, storageColumn] of storedColumns.entries()) {
          const fieldKey = `${pageId}-table-${sectionIndex}-${row}-${storageColumn}`;
          if (rowValues[column] === undefined) delete character.fields[fieldKey];
          else character.fields[fieldKey] = rowValues[column];
        }
      }

      tableSortStates.set(character.id, { column, ascending });
      saveState(character);
      renderPage(pageId);
    });
    headerColumns.append(sortButton);
  }
  header.append(headerActionSpacer, headerColumns);
  tableElement.append(header);

  for (let row = 0; row < rowCount; row += 1) {
    const rowElement = document.createElement("div");
    rowElement.className = "inventory-row";
    const deleteButton = document.createElement("button");
    deleteButton.className = "inventory-row-delete";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.disabled = rowCount <= 1;
    deleteButton.setAttribute("aria-label", `Supprimer la ligne ${row + 1} de la section « ${section.title} »`);
    deleteButton.addEventListener("click", () => {
      for (let currentRow = row; currentRow < rowCount - 1; currentRow += 1) {
        for (const storageColumn of storedColumns) {
          const currentKey = `${pageId}-table-${sectionIndex}-${currentRow}-${storageColumn}`;
          const nextKey = `${pageId}-table-${sectionIndex}-${currentRow + 1}-${storageColumn}`;
          if (Object.hasOwn(character.fields, nextKey)) character.fields[currentKey] = character.fields[nextKey];
          else delete character.fields[currentKey];
        }
      }
      for (const storageColumn of storedColumns) {
        delete character.fields[`${pageId}-table-${sectionIndex}-${rowCount - 1}-${storageColumn}`];
      }
      character.fields[countKey] = String(rowCount - 1);
      saveState(character);
      renderPage(pageId);
    });

    const columns = document.createElement("div");
    columns.className = "inventory-data-grid";
    columns.style.setProperty("--inventory-column-widths", getTableGridTemplate(table));
    for (const [column, title] of table.columns.entries()) {
      if (column === table.rollColumn) {
        const control = document.createElement("div");
        control.className = "weapon-roll-control";
        const rollButton = document.createElement("button");
        rollButton.className = "weapon-roll-button";
        rollButton.type = "button";
        rollButton.textContent = "Roll";
        rollButton.setAttribute("aria-label", `Lancer les dégâts de la ligne ${row + 1}`);
        const result = document.createElement("output");
        result.className = "weapon-roll-result";
        result.setAttribute("aria-live", "polite");
        const formulaKey = `${pageId}-table-${sectionIndex}-${row}-${storageColumns[table.formulaColumn]}`;
        rollButton.addEventListener("click", () => {
          void rollDiceFormula(rollButton, character.fields[formulaKey] ?? "", result);
        });
        control.append(rollButton, result);
        columns.append(control);
        continue;
      }

      const storageColumn = storageColumns[column] ?? column;
      const fieldKey = `${pageId}-table-${sectionIndex}-${row}-${storageColumn}`;
      const options = table.columnOptions?.[column];
      const input = document.createElement(options ? "select" : "input");
      input.className = "table-input";
      input.dataset.field = fieldKey;
      input.setAttribute("aria-label", `${section.title}, ligne ${row + 1}, ${title}`);
      if (table.widths[column] === "small" || (typeof table.widths[column] === "number" && table.widths[column] <= 10)) {
        input.classList.add("is-small");
      }
      if (options) {
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "—";
        input.append(placeholder);
        for (const optionValue of options) {
          const option = document.createElement("option");
          option.value = optionValue;
          option.textContent = optionValue;
          input.append(option);
        }
      } else {
        input.type = "text";
        input.placeholder = table.placeholders?.[column] ?? "";
      }
      const savedValue = character.fields[fieldKey];
      const defaultValue = options ? table.defaults?.[row] ?? "" : "";
      input.value = options && savedValue
        ? options.find((option) => option.toLocaleLowerCase("fr") === savedValue.toLocaleLowerCase("fr")) ?? savedValue
        : savedValue ?? defaultValue;
      input.addEventListener(options ? "change" : "input", () => {
        character.fields[fieldKey] = input.value;
        saveState(character);
      });
      columns.append(input);
    }
    rowElement.append(deleteButton, columns);
    tableElement.append(rowElement);
  }

  const addButton = document.createElement("button");
  addButton.className = "dynamic-card-add inventory-add-row";
  addButton.type = "button";
  addButton.textContent = "＋ Ajouter une ligne";
  addButton.addEventListener("click", () => {
    character.fields[countKey] = String(rowCount + 1);
    saveState(character);
    renderPage(pageId);
  });
  tableElement.append(addButton);
  return tableElement;
}

function bindSkillField(input, key, character) {
  input.dataset.field = key;
  input.addEventListener("input", () => {
    character.fields[key] = input.value;
    saveState(character);
  });
}

function getStatColumnName(attribute) {
  const normalize = (value) => String(value ?? "").replace(/[^a-z0-9]/gi, "").toLowerCase();
  const normalizedAttribute = normalize(attribute);
  return STAT_COLUMNS.find((column) => normalize(column) === normalizedAttribute) ?? "";
}

function getCharacterStatTotal(character, columnIndex) {
  if (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex >= STAT_COLUMNS.length) {
    return null;
  }
  const values = [0, 1, 2, 3]
    .map((rowIndex) => String(character.fields[`stats-${rowIndex}-${columnIndex}`] ?? "").trim())
    .filter((value) => value !== "");
  const numbers = values.map(Number);
  if (numbers.length === 0 || !numbers.every(Number.isFinite)) return null;
  return numbers.reduce((total, value) => total + value, 0);
}

function renderSkillRow(character, sectionIndex, columnIndex, rowIndex, skill, resultOutput, variable = false) {
  const row = document.createElement("div");
  row.className = `skill-row${variable ? " is-variable" : ""}`;

  const skillName = skill?.name ?? skill?.[0] ?? "compétence";
  const nameKey = `skills-${sectionIndex}-${columnIndex}-${rowIndex}-name`;
  let variableNameInput;
  if (variable) {
    variableNameInput = document.createElement("input");
    variableNameInput.className = "skill-name-input";
    variableNameInput.type = "text";
    variableNameInput.setAttribute("aria-label", "Nom de la compétence variable");
    variableNameInput.value = character.fields[nameKey] ?? skill?.name ?? "";
    bindSkillField(variableNameInput, nameKey, character);
    row.append(variableNameInput);
  } else {
    const name = document.createElement("span");
    name.className = "skill-name";
    name.textContent = skill[0];
    row.append(name);
  }

  const attributeKey = `skills-${sectionIndex}-${columnIndex}-${rowIndex}-attribute`;
  const initialStat = getStatColumnName(character.fields[attributeKey] ?? skill?.attribute ?? skill?.[1]);
  let statSelect;
  let statOutput;
  if (variable) {
    statSelect = document.createElement("select");
    statSelect.className = "skill-stat-select";
    statSelect.setAttribute("aria-label", `Caractéristique de ${skillName}`);
    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.textContent = "—";
    statSelect.append(emptyOption);
    for (const column of STAT_COLUMNS) {
      const option = document.createElement("option");
      option.value = column;
      const total = getCharacterStatTotal(character, STAT_COLUMNS.indexOf(column));
      option.textContent = `${column} (${total ?? "—"})`;
      statSelect.append(option);
    }
    statSelect.value = initialStat;
    statSelect.dataset.field = attributeKey;
    statSelect.addEventListener("change", () => {
      character.fields[attributeKey] = statSelect.value;
      saveState(character);
      updateSkillTotal();
    });
    row.append(statSelect);
  } else {
    statOutput = document.createElement("output");
    statOutput.className = "skill-stat-output";
    row.append(statOutput);
  }

  const checkboxes = [];
  for (const [index, label] of ["Acquise", "+10 %", "+20 %"].entries()) {
    const key = `skills-${sectionIndex}-${columnIndex}-${rowIndex}-flag-${index}`;
    const checkbox = document.createElement("input");
    checkbox.className = "skill-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = character.fields[key] === "true";
    checkbox.setAttribute("aria-label", `${label}, ${skillName}`);
    checkbox.dataset.field = key;
    checkbox.addEventListener("change", () => {
      character.fields[key] = String(checkbox.checked);
      saveState(character);
      updateSkillTotal();
    });
    checkboxes.push(checkbox);
    row.append(checkbox);
  }

  const bonusKey = `skills-${sectionIndex}-${columnIndex}-${rowIndex}-value-0`;
  const bonusInput = document.createElement("input");
  bonusInput.className = "skill-value-input";
  bonusInput.type = "number";
  bonusInput.step = "any";
  bonusInput.inputMode = "decimal";
  bonusInput.setAttribute("aria-label", `Bonus, ${skillName}`);
  bonusInput.value = character.fields[bonusKey] ?? "";
  bindSkillField(bonusInput, bonusKey, character);
  bonusInput.addEventListener("input", updateSkillTotal);
  row.append(bonusInput);

  const totalOutput = document.createElement("button");
  totalOutput.className = "skill-value-input skill-total-output";
  totalOutput.type = "button";
  totalOutput.setAttribute("aria-label", `Total calculé, ${skillName}; cliquer ou appuyer sur Entrée pour saisir un bonus ou malus et lancer un D100`);
  totalOutput.title = "Cliquer ou appuyer sur Entrée pour saisir un bonus ou malus avant le D100.";
  totalOutput.addEventListener("click", () => {
    const currentSkillName = variable ? variableNameInput.value.trim() : skillName;
    const checkName = currentSkillName || "Compétence";
    void rollCheck(totalOutput, checkName, "skill", checkName, resultOutput, statRollTarget);
  });
  row.append(totalOutput);

  function updateSkillTotal() {
    const statName = variable ? statSelect.value : getStatColumnName(skill[1]);
    const statTotal = getCharacterStatTotal(character, STAT_COLUMNS.indexOf(statName));
    const acquired = checkboxes[0].checked;
    const bonus = bonusInput.value === "" ? 0 : bonusInput.valueAsNumber;
    const improvement = acquired
      ? (checkboxes[1].checked ? 10 : 0) + (checkboxes[2].checked ? 20 : 0)
      : 0;
    const base = sectionIndex === 0
      ? statTotal === null ? null : acquired ? statTotal : statTotal / 2
      : acquired ? statTotal : 0;
    const total = base === null || !Number.isFinite(bonus)
      ? null
      : Math.floor(base + improvement + bonus);

    if (statOutput) {
      statOutput.textContent = statTotal === null ? "" : String(statTotal);
      statOutput.title = statName ? `${statName} — total de la caractéristique` : "";
    }
    if (variable) {
      for (const option of statSelect.options) {
        if (!option.value) continue;
        const value = getCharacterStatTotal(character, STAT_COLUMNS.indexOf(option.value));
        option.textContent = `${option.value} (${value ?? "—"})`;
      }
    }
    totalOutput.textContent = total === null ? "" : String(total);
  }

  updateSkillTotal();

  return row;
}

function renderSkillColumn(character, sectionIndex, columnIndex, skills, resultOutput, variable = false) {
  const column = document.createElement("div");
  column.className = "skill-column";

  const header = document.createElement("div");
  header.className = "skill-row skill-header";
  for (const label of ["", "Car.", "Acquis", "+10%", "+20%", "Bonus", "Total"]) {
    const cell = document.createElement("span");
    cell.textContent = label;
    header.append(cell);
  }
  column.append(header);

  if (!variable) {
    skills.forEach((skill, rowIndex) => {
      column.append(renderSkillRow(character, sectionIndex, columnIndex, rowIndex, skill, resultOutput));
    });
  } else {
    let rowIndex = 0;
    skills.forEach((skillGroup) => {
      for (let groupRow = 0; groupRow < 3; groupRow += 1) {
        column.append(renderSkillRow(
          character,
          sectionIndex,
          columnIndex,
          rowIndex,
          groupRow === 0 ? skillGroup : null,
          resultOutput,
          true
        ));
        rowIndex += 1;
      }
    });
  }

  return column;
}

function renderSkillsPage(character, subtitle) {
  const sheet = document.createElement("div");
  sheet.className = "skills-sheet";

  const heading = document.createElement("div");
  heading.className = "page-heading";
  const kicker = document.createElement("span");
  kicker.className = "page-kicker";
  kicker.textContent = "FICHE DE PERSONNAGE";
  const title = document.createElement("h2");
  title.textContent = subtitle;
  heading.append(kicker, title);
  sheet.append(heading);

  const visibilityLabel = document.createElement("label");
  visibilityLabel.className = "stat-roll-visibility";
  visibilityLabel.append(document.createTextNode("Visibilité des jets"));
  const visibilitySelect = document.createElement("select");
  visibilitySelect.setAttribute("aria-label", "Visibilité des jets de compétence");
  [
    ["everyone", "Tout le monde"],
    ["gm_only", "MJ uniquement"],
    ["self", "Caché (moi seul)"]
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    visibilitySelect.append(option);
  });
  visibilitySelect.value = statRollTarget;
  visibilitySelect.addEventListener("change", () => { statRollTarget = visibilitySelect.value; });
  visibilityLabel.append(visibilitySelect);
  const resultOutput = document.createElement("p");
  resultOutput.className = "stat-roll-result";
  resultOutput.setAttribute("role", "status");
  resultOutput.hidden = true;
  sheet.append(visibilityLabel, resultOutput);

  SKILL_SECTIONS.forEach((section, sectionIndex) => {
    const sectionElement = document.createElement("section");
    sectionElement.className = "sheet-card skills-section";
    const sectionTitle = document.createElement("h3");
    sectionTitle.textContent = section.title;
    sectionElement.append(sectionTitle);
    const columns = document.createElement("div");
    columns.className = "skills-columns";
    section.columns.forEach((skills, columnIndex) => {
      columns.append(renderSkillColumn(character, sectionIndex, columnIndex, skills, resultOutput));
    });
    sectionElement.append(columns);
    sheet.append(sectionElement);
  });

  const variableSection = document.createElement("section");
  variableSection.className = "sheet-card skills-section";
  const variableTitle = document.createElement("h3");
  variableTitle.textContent = "Compétences avancées variables";
  variableSection.append(variableTitle);
  const variableColumns = document.createElement("div");
  variableColumns.className = "skills-columns";
  VARIABLE_SKILL_COLUMNS.forEach((skills, columnIndex) => {
    variableColumns.append(renderSkillColumn(character, 2, columnIndex, skills, resultOutput, true));
  });
  variableSection.append(variableColumns);
  sheet.append(variableSection);

  return sheet;
}

function renderPage(pageId) {
  const isRollHistoryPage = pageId === ROLL_HISTORY_PAGE_ID && isGM;
  const page = isRollHistoryPage ? null : pages.find((candidate) => candidate.id === pageId) ?? pages[0];
  currentPageId = isRollHistoryPage ? ROLL_HISTORY_PAGE_ID : page.id;
  content.classList.toggle("is-character-page", !isRollHistoryPage && page.layout === "character");
  for (const button of tabContainer.children) {
    button.setAttribute("aria-selected", String(button.dataset.pageId === currentPageId));
  }
  content.replaceChildren();
  if (isRollHistoryPage) {
    renderRollHistoryPage();
    content.scrollTop = 0;
    return;
  }

  const character = activeCharacter();
  if (!character) {
    const notice = document.createElement("div");
    notice.className = "empty-state";
    notice.textContent = storageReady
      ? isGM
        ? "Aucune fiche dans cette salle. Utilisez « Nouveau » pour en créer une."
        : "Le GM ne vous a pas encore attribué de fiche. Les personnages non attribués sont des PNJ."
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

  if (page.layout === "skills") {
    content.append(renderSkillsPage(character, page.subtitle));
    content.scrollTop = 0;
    return;
  }

  const heading = document.createElement("div");
  heading.className = "page-heading";
  heading.innerHTML = `<span class="page-kicker">FICHE DE PERSONNAGE</span><h2></h2>`;
  heading.querySelector("h2").textContent = page.subtitle;
  content.append(heading);

  const sectionList = document.createElement("div");
  sectionList.className = `section-list${page.dynamicCollection ? " section-list-dynamic" : ""}${page.id === "equipment" ? " section-list-equipment" : ""}`;
  const sections = page.dynamicCollection
    ? Array.from(
      { length: getDynamicCollectionCount(character, page.dynamicCollection) },
      (_, index) => page.dynamicCollection.createSection(index + 1)
    )
    : page.sections;
  for (const [index, section] of sections.entries()) {
    const card = document.createElement("section");
    card.className = "sheet-card";
    if (section.columnSpan) card.classList.add(`sheet-card-span-${section.columnSpan}`);
    if (page.dynamicCollection) {
      const cardHeading = document.createElement("div");
      cardHeading.className = "dynamic-card-heading";
      const title = document.createElement("h3");
      title.textContent = section.title;
      const deleteButton = document.createElement("button");
      deleteButton.className = "dynamic-card-delete";
      deleteButton.type = "button";
      deleteButton.textContent = "×";
      deleteButton.setAttribute("aria-label", `Supprimer ${section.title.toLowerCase()}`);
      deleteButton.title = `Supprimer ${section.title.toLowerCase()}`;
      deleteButton.addEventListener("click", () => {
        removeDynamicCollectionItem(character, page.dynamicCollection, index + 1);
        saveState(character);
        renderPage(page.id);
      });
      cardHeading.append(title, deleteButton);
      card.append(cardHeading);
    } else {
      const title = document.createElement("h3");
      title.textContent = section.title;
      card.append(title);
    }
    if (section.fields) {
      const fields = document.createElement("div");
      fields.className = "field-grid";
      if (section.fieldColumns === 1) fields.classList.add("field-grid-single-column");
      for (const field of section.fields) fields.append(renderField(field, character));
      card.append(fields);
    }
    if (section.table) card.append(renderTable(section, page.id, section.tableIndex ?? index, character));
    sectionList.append(card);
  }
  content.append(sectionList);
  if (page.dynamicCollection) {
    const addButton = document.createElement("button");
    addButton.className = "dynamic-card-add";
    addButton.type = "button";
    addButton.textContent = page.dynamicCollection.addLabel;
    addButton.addEventListener("click", () => {
      character.fields[`${page.dynamicCollection.prefix}-count`] = String(
        getDynamicCollectionCount(character, page.dynamicCollection) + 1
      );
      saveState(character);
      renderPage(page.id);
    });
    content.append(addButton);
  }
  content.scrollTop = 0;
}

characterSelect.addEventListener("change", () => {
  state.activeId = characterSelect.value;
  if (storageMode === "local") saveState();
  saveActiveSelection();
  renderCharacterSelect();
  renderPage(currentPageId);
});

assignmentSelect.addEventListener("change", () => {
  const character = activeCharacter();
  if (!isGM || !character) return;
  character.assignedPlayerId = assignmentSelect.value || null;
  saveState(character);
  renderCharacterSelect();
});

document.querySelector("#add-character").addEventListener("click", () => {
  if (!storageReady || !isGM) {
    showStatus("Seul le GM peut créer une fiche.", true);
    return;
  }
  const character = newCharacter();
  state.characters.push(character);
  state.activeId = character.id;
  saveState(character);
  saveActiveSelection();
  renderCharacterSelect();
  renderPage(pages[0].id);
});

document.querySelector("#delete-character").addEventListener("click", async () => {
  if (!isGM || !storageReady) return;
  const character = activeCharacter();
  if (!character) return;
  if (!window.confirm(`Supprimer la fiche de ${character.name} ? Cette action est définitive.`)) return;

  if (storageMode === "d1") {
    clearTimeout(saveTimer);
    if (!await flushRemoteSave()) return;
    try {
      await requestCharacter("DELETE", roomId, character.id);
      try {
        await OBR.broadcast.sendMessage("sharvaralk.characters", { roomId }, { destination: "REMOTE" });
      } catch (error) {
        console.error("Could not notify room participants about a deleted character:", error);
      }
    } catch (error) {
      showStatus(`Échec de suppression D1 : ${error.message}`, true);
      return;
    }
  }

  state.characters = state.characters.filter((item) => item.id !== character.id);
  state.activeId = visibleCharacters()[0]?.id ?? "";
  if (storageMode === "local") saveState();
  saveActiveSelection();
  renderCharacterSelect();
  renderPage(pages[0].id);
});

async function initializeStorage() {
  document.documentElement.dataset.owlbear = String(OBR.isAvailable);
  updateResizeControlInsets();
  if (OBR.isAvailable) {
    storageMode = "d1";
    showStatus("Chargement des fiches depuis D1…");
    try {
      playerId = await OBR.player.getId();
      roomId = OBR.room.id;
      isGM = await OBR.player.getRole() === "GM";
      rollHistory = loadRollHistory();
      roomPlayers = await OBR.party.getPlayers();
      const loaded = await loadD1State(roomId, playerId, isGM);
      state = { activeId: loaded.activeId, characters: loaded.characters };
      storageReady = true;
      document.querySelector(".status-note").textContent = "Stockage cloud D1";
      if (loaded.migrationWarning) {
        showStatus(`Fiches D1 chargées, mais certaines données locales n'ont pas pu être migrées : ${loaded.migrationWarning.message}`, true);
      } else if (rollHistoryLoadError) {
        showStatus(`Fiches chargées depuis D1. ${rollHistoryLoadError}`, true);
      } else {
        showStatus("Fiches chargées depuis D1");
      }
      OBR.party.onChange((players) => {
        roomPlayers = players;
        renderCharacterSelect();
      });
      OBR.broadcast.onMessage("sharvaralk.characters", (event) => {
        if (event.data?.roomId === roomId) void refreshRoomState();
      });
      OBR.broadcast.onMessage(`${DICE_PLUS_SOURCE}/roll-result`, (event) => {
        showStatRollNotification(event.data);
      });
      try {
        await OBR.broadcast.sendMessage("sharvaralk.characters", { roomId }, { destination: "REMOTE" });
      } catch (error) {
        console.error("Could not notify room participants that this extension is ready:", error);
      }
    } catch (error) {
      state = { activeId: "", characters: [] };
      showStatus(`Fiches non chargées depuis D1 : ${error.message}`, true);
    }
  } else {
    storageMode = "local";
    isGM = true;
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
  const charactersWithRemovedWeights = state.characters.filter(removeBackpackWeightFields);
  if (storageReady && charactersWithRemovedWeights.length > 0) {
    if (storageMode === "local") {
      saveState();
    } else {
      charactersWithRemovedWeights.forEach((character) => saveState(character));
    }
  }
  renderCharacterSelect();
  renderTabs();
  renderPage(pages[0].id);
}

installPageResize();
observeSheetScale();
updateResizeControlInsets();
window.addEventListener("resize", updateResizeControlInsets);
showStatus("Chargement des fiches…");
OBR.onReady(() => { void initializeStorage(); });
