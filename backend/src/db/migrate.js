const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const db = require("./index");
const config = require("../config");
const { normalizeUrl } = require("../utils/normalizeUrl");

async function migrateAndSeed() {
  console.log("[Database] Running schema migrations...");
  const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await db.query(schemaSql);

  // 1. Admin Users Seed
  const adminEmail = config.adminEmail;
  const adminPassword = config.adminPassword;
  const existingAdmin = await db.query("SELECT * FROM admin_users WHERE LOWER(email) = $1", [
    adminEmail,
  ]);

  if (existingAdmin.rows.length === 0) {
    console.log(`[Database] Creating initial admin user (${adminEmail})...`);
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(adminPassword, salt);
    await db.query("INSERT INTO admin_users (email, password_hash) VALUES ($1, $2)", [
      adminEmail,
      hash,
    ]);
    console.log("[Database] Admin user initialized.");
  }

  // 2. Settings Seed
  const existingSettings = await db.query("SELECT COUNT(*) FROM site_settings");
  if (parseInt(existingSettings.rows[0].count, 10) === 0) {
    console.log("[Database] Seeding site_settings from backup...");
    let settingsData = [];
    const possiblePaths = [
      path.join("/backup_supabase", "site_settings.json"),
      path.join(__dirname, "..", "..", "..", "backup_supabase", "site_settings.json"),
    ];
    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        settingsData = JSON.parse(fs.readFileSync(p, "utf8"));
        break;
      }
    }

    if (settingsData.length === 0) {
      settingsData = [
        {
          key: "hero",
          value: {
            eyebrow: "209 posts · 2,449 followers",
            title: "CIVILION",
            title_emphasis: "1949",
            description:
              "Official Instagram of Civilion 1949, Civil Engineering UGM fanatics. ¡Vinci per noi!",
            background_url: "public/assets/images/hero-bg.webp",
            location: "Departemen Teknik Sipil dan Lingkungan UGM, Yogyakarta",
          },
        },
        {
          key: "release",
          value: {
            eyebrow: "Koleksi chant CIVILION",
            title: "THIS IS US!",
            title_emphasis: "",
            cover_label: "CIVILION 1949",
            cover_title: "CIVILION CHANT!",
          },
        },
        {
          key: "branding",
          value: {
            logo_url: "public/assets/images/logo-civilion.jpg",
            collaborator_logo_url: "public/assets/images/logo-civilion.jpg",
            source_url: "https://www.instagram.com/civilion1949/",
          },
        },
        {
          key: "footer",
          value: {
            text: "CIVILION 1949. Teknik Sipil dan Lingkungan UGM.",
          },
        },
      ];
    }

    for (const item of settingsData) {
      const val = { ...item.value };
      if (val.background_url) val.background_url = normalizeUrl(val.background_url);
      if (val.logo_url) val.logo_url = normalizeUrl(val.logo_url);
      if (val.collaborator_logo_url)
        val.collaborator_logo_url = normalizeUrl(val.collaborator_logo_url);

      await db.query(
        "INSERT INTO site_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = NOW()",
        [item.key, JSON.stringify(val)]
      );
    }
    console.log(`[Database] Inserted ${settingsData.length} settings.`);
  }

  // 3. Chants Seed
  const existingChants = await db.query("SELECT COUNT(*) FROM chants");
  if (parseInt(existingChants.rows[0].count, 10) === 0) {
    console.log("[Database] Seeding chants from backup...");
    let chantsData = [];
    const possiblePaths = [
      path.join("/backup_supabase", "chants.json"),
      path.join(__dirname, "..", "..", "..", "backup_supabase", "chants.json"),
    ];
    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        chantsData = JSON.parse(fs.readFileSync(p, "utf8"));
        break;
      }
    }

    if (chantsData.length > 0) {
      for (const chant of chantsData) {
        await db.query(
          `INSERT INTO chants (id, sort_order, title, audio_url, audio_type, lyrics, published, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            chant.id,
            chant.sort_order ?? 0,
            chant.title,
            normalizeUrl(chant.audio_url),
            chant.audio_type || "audio/mpeg",
            chant.lyrics || [],
            chant.published ?? true,
            chant.created_at || new Date(),
            chant.updated_at || new Date(),
          ]
        );
      }
      console.log(`[Database] Successfully seeded ${chantsData.length} live chants.`);
    }
  }

  console.log("[Database] Migration and seeding complete.");
}

module.exports = { migrateAndSeed, normalizeUrl };
