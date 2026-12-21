import { pool, query } from "./db.js";
import { hashPassword } from "./password.js";
import { schemaSql } from "./schema.js";

const accounts = [
  { name: "Organizador A", email: "org-a@catraca.local", password: "senha-a", role: "organizer" },
  { name: "Organizador B", email: "org-b@catraca.local", password: "senha-b", role: "organizer" },
  { name: "Participante", email: "participante@catraca.local", password: "senha-p", role: "participant" },
];

export async function seed() {
  await query(schemaSql);
  for (const account of accounts) {
    await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [account.name, account.email, hashPassword(account.password), account.role],
    );
  }
}

const isDirect = process.argv[1]?.endsWith("seed.js");
if (isDirect) {
  seed()
    .then(async () => {
      await pool.end();
    })
    .catch(async (error) => {
      console.error(error);
      await pool.end();
      process.exit(1);
    });
}
