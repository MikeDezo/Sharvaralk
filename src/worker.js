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
    Object.values(character.fields).every((value) => typeof value === "string");
}

async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function validateBody(body) {
  return body &&
    isValidPlayerId(body.playerId) &&
    Array.isArray(body.characters) &&
    body.characters.length > 0 &&
    body.characters.every(isValidCharacter) &&
    new Set(body.characters.map((character) => character.id)).size === body.characters.length;
}

function insertCharacter(db, playerId, character, conflictAction) {
  return db.prepare(
    `INSERT INTO characters (player_id, id, name, data)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (player_id, id) ${conflictAction}`
  ).bind(playerId, character.id, character.name, JSON.stringify(character));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/characters") {
      return env.ASSETS.fetch(request);
    }

    try {
      if (request.method === "GET") {
        const playerId = url.searchParams.get("playerId");
        if (!isValidPlayerId(playerId)) {
          return jsonResponse({ error: "Identifiant de joueur invalide." }, 400);
        }

        const result = await env.DB.prepare(
          "SELECT data FROM characters WHERE player_id = ? ORDER BY rowid"
        ).bind(playerId).all();

        return jsonResponse({ characters: result.results.map((row) => JSON.parse(row.data)) });
      }

      if (request.method !== "POST" && request.method !== "PUT") {
        return jsonResponse({ error: "Méthode non autorisée." }, 405);
      }

      const body = await readBody(request);
      if (!validateBody(body)) {
        return jsonResponse({ error: "Données de feuilles invalides." }, 400);
      }

      if (request.method === "POST") {
        await env.DB.batch(body.characters.map((character) =>
          insertCharacter(env.DB, body.playerId, character, "DO NOTHING")
        ));
      } else {
        const statements = [
          env.DB.prepare("DELETE FROM characters WHERE player_id = ?").bind(body.playerId),
          ...body.characters.map((character) =>
            insertCharacter(env.DB, body.playerId, character, "DO UPDATE SET name = excluded.name, data = excluded.data, updated_at = CURRENT_TIMESTAMP")
          )
        ];
        await env.DB.batch(statements);
      }

      return jsonResponse({ ok: true });
    } catch (error) {
      console.error("D1 character storage request failed:", error);
      return jsonResponse({ error: "La base D1 n'a pas pu traiter la requête." }, 500);
    }
  }
};
