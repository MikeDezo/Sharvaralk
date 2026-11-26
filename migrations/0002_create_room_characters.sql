CREATE TABLE room_characters (
  room_id TEXT NOT NULL,
  id TEXT NOT NULL,
  assigned_player_id TEXT,
  name TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (room_id, id)
);

CREATE TABLE room_character_imports (
  room_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (room_id, player_id)
);
