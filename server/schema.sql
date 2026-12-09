-- Espacios compartidos de Peso a Peso. El servidor solo guarda datos cifrados:
-- no tiene la llave, así que no puede leer ningún movimiento.
CREATE TABLE IF NOT EXISTS spaces (
  id      TEXT PRIMARY KEY,          -- número del espacio (al azar, lo inventa el teléfono)
  token   TEXT NOT NULL,             -- huella (SHA-256) del permiso para leer y escribir
  bytes   INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL,
  seen    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ops (
  seq   INTEGER PRIMARY KEY AUTOINCREMENT,
  space TEXT NOT NULL,
  data  TEXT NOT NULL,               -- cambio cifrado (AES-GCM), en base64
  at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ops_space_seq ON ops (space, seq);
