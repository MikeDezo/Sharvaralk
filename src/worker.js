function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function isValidPlayerId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 128 &&
    !/[\u0000-\u001f\u007f]/.test(value);
}

function isValidRoomId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 128 &&
    !/[\u0000-\u001f\u007f]/.test(value);
}

function isValidCharacter(character) {
  return character &&
    typeof character.id === "string" &&
    character.id.length > 0 &&
    character.id.length <= 128 &&
    typeof character.name === "string" &&
    character.name.length <= 200 &&
    character.fields &&
    typeof character.fields === "object" &&
    !Array.isArray(character.fields) &&
    (character.assignedPlayerId === null || isValidPlayerId(character.assignedPlayerId)) &&
    Object.values(character.fields).every((value) => typeof value === "string");
}

async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function validateImportBody(body) {
  return body &&
    isValidRoomId(body.roomId) &&
    isValidPlayerId(body.playerId) &&
    Array.isArray(body.characters) &&
    body.characters.length > 0 &&
    body.characters.every(isValidCharacter) &&
    new Set(body.characters.map((character) => character.id)).size === body.characters.length;
}

function insertCharacter(db, roomId, character, conflictAction) {
  return db.prepare(
    `INSERT INTO room_characters (room_id, id, assigned_player_id, name, data)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (room_id, id) ${conflictAction}`
  ).bind(roomId, character.id, character.assignedPlayerId, character.name, JSON.stringify(character));
}

function isValidCharacterPath(pathname) {
  const prefix = "/api/characters/";
  if (!pathname.startsWith(prefix)) return null;
  try {
    const id = decodeURIComponent(pathname.slice(prefix.length));
    return id.length > 0 && id.length <= 128 ? id : null;
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const characterId = isValidCharacterPath(url.pathname);
    if (url.pathname !== "/api/characters" && characterId === null) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (request.method === "GET" && url.pathname === "/api/characters") {
        const roomId = url.searchParams.get("roomId");
        const playerId = url.searchParams.get("playerId");
        if (!isValidRoomId(roomId) || !isValidPlayerId(playerId)) {
          return jsonResponse({ error: "Identifiant de salle ou de joueur invalide." }, 400);
        }

        const importRecord = await env.DB.prepare(
          "SELECT 1 FROM room_character_imports WHERE room_id = ? AND player_id = ?"
        ).bind(roomId, playerId).first();
        if (!importRecord) {
          const legacy = await env.DB.prepare(
            "SELECT data FROM characters WHERE player_id = ? ORDER BY rowid"
          ).bind(playerId).all();
          const statements = legacy.results.map((row) => {
            const character = { ...JSON.parse(row.data), assignedPlayerId: playerId };
            if (!isValidCharacter(character)) {
              throw new Error("Une ancienne fiche D1 n'est pas valide.");
            }
            return insertCharacter(env.DB, roomId, character, "DO NOTHING");
          });
          statements.push(env.DB.prepare(
            `INSERT INTO room_character_imports (room_id, player_id)
             VALUES (?, ?)
             ON CONFLICT (room_id, player_id) DO NOTHING`
          ).bind(roomId, playerId));
          await env.DB.batch(statements);
        }

        const result = await env.DB.prepare(
          "SELECT data FROM room_characters WHERE room_id = ? ORDER BY rowid"
        ).bind(roomId).all();

        return jsonResponse({ characters: result.results.map((row) => JSON.parse(row.data)) });
      }

      if (request.method === "POST" && url.pathname === "/api/characters") {
        const body = await readBody(request);
        if (!validateImportBody(body)) {
          return jsonResponse({ error: "Données de feuilles invalides." }, 400);
        }
        await env.DB.batch(body.characters.map((character) =>
          insertCharacter(env.DB, body.roomId, character, "DO NOTHING")
        ));
        return jsonResponse({ ok: true });
      }

      if (request.method === "PUT" && characterId !== null) {
        const body = await readBody(request);
        if (!body || !isValidRoomId(body.roomId) ||
          !isValidCharacter(body.character) || body.character.id !== characterId) {
          return jsonResponse({ error: "Données de fiche invalides." }, 400);
        }
        await insertCharacter(
          env.DB,
          body.roomId,
          body.character,
          "DO UPDATE SET assigned_player_id = excluded.assigned_player_id, name = excluded.name, data = excluded.data, updated_at = CURRENT_TIMESTAMP"
        ).run();
        return jsonResponse({ ok: true });
      }

      if (request.method === "DELETE" && characterId !== null) {
        const roomId = url.searchParams.get("roomId");
        if (!isValidRoomId(roomId)) {
          return jsonResponse({ error: "Identifiant de salle invalide." }, 400);
        }
        await env.DB.prepare(
          "DELETE FROM room_characters WHERE room_id = ? AND id = ?"
        ).bind(roomId, characterId).run();
        return jsonResponse({ ok: true });
      }

      if (url.pathname === "/api/characters" || characterId !== null) {
        return jsonResponse({ error: "Méthode non autorisée." }, 405);
      }
      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error("D1 character storage request failed:", error);
      return jsonResponse({ error: "La base D1 n'a pas pu traiter la requête." }, 500);
    }
  }
};
