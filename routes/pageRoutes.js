const express = require("express");
const router = express.Router();
const db = require("../models/db");
const bcrypt = require("bcryptjs");

/* ================= AUTH ================= */

function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

/* ================= DASHBOARD ================= */

router.get("/dashboard", requireAuth, (req, res) => {
  res.render("pages/dashboard", {
    user: req.session.user,
    activePage: "dashboard",
  });
});

/* ================= SETTINGS ================= */

router.get("/settings", requireAuth, (req, res) => {
  db.query(
    "SELECT id, name, email, phone, crop_updates, animal_alerts, govt_schemes FROM users WHERE id = ?",
    [req.session.user.id],
    (err, results) => {
      if (err || results.length === 0) {
        return res.send("Unable to load settings.");
      }

      const user = results[0];

      req.session.user.name = user.name;
      req.session.user.email = user.email;

      res.render("pages/settings", {
        user,
        activePage: "settings",
        success: null,
        error: null,
      });
    }
  );
});

/* ================= SETTINGS POST ROUTES ================= */

// PROFILE UPDATE
router.post("/settings/profile", requireAuth, (req, res) => {
  const { name, email, phone } = req.body;

  db.query(
    "UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?",
    [name, email, phone, req.session.user.id],
    (err) => {
      if (err) {
        console.log(err);
        return res.redirect("/settings?error=profile_update_failed");
      }

      req.session.user.name = name;
      req.session.user.email = email;

      return res.redirect("/settings?success=profile_updated");
    }
  );
});

// PREFERENCES UPDATE (LANGUAGE + THEME REMOVED)
router.post("/settings/preferences", requireAuth, (req, res) => {
  const { crop_updates, animal_alerts } = req.body;

  db.query(
    `UPDATE users 
     SET crop_updates = ?, animal_alerts = ? 
     WHERE id = ?`,
    [
      crop_updates ? 1 : 0,
      animal_alerts ? 1 : 0,
      req.session.user.id,
    ],
    (err) => {
      if (err) {
        console.log(err);
        return res.redirect("/settings?error=preferences_failed");
      }

      return res.redirect("/settings?success=preferences_updated");
    }
  );
});

// PASSWORD UPDATE
router.post("/settings/password", requireAuth, (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (newPassword !== confirmPassword) {
    return res.redirect("/settings?error=password_mismatch");
  }

  db.query(
    "SELECT password FROM users WHERE id = ?",
    [req.session.user.id],
    (err, results) => {
      if (err || results.length === 0) {
        return res.redirect("/settings?error=user_not_found");
      }

      const hashedPassword = results[0].password;

      bcrypt.compare(currentPassword, hashedPassword, (err, isMatch) => {
        if (!isMatch) {
          return res.redirect("/settings?error=wrong_password");
        }

        const newHashed = bcrypt.hashSync(newPassword, 10);

        db.query(
          "UPDATE users SET password = ? WHERE id = ?",
          [newHashed, req.session.user.id],
          (err) => {
            if (err) {
              return res.redirect("/settings?error=password_update_failed");
            }

            return res.redirect("/settings?success=password_updated");
          }
        );
      });
    }
  );
});

/* ================= CROPS ================= */

router.get("/crops", requireAuth, (req, res) => {
  db.query("SELECT * FROM crops", (err, results) => {
    if (err) return res.send("Unable to load crops.");

    res.render("pages/crops", {
      user: req.session.user,
      activePage: "crops",
      crops: results,
    });
  });
});

/* ================= CROP DETAIL ================= */

router.get("/crop-detail/:slug", requireAuth, (req, res) => {
  const slug = req.params.slug;

  db.query(
    "SELECT * FROM crops WHERE slug = ?",
    [slug],
    (err, cropResults) => {
      if (err || cropResults.length === 0) {
        return res.status(404).send("Crop not found");
      }

      let crop = cropResults[0];

      crop.climate = crop.climate_en || crop.climate || "Not available";
      crop.soil = crop.soil_en || crop.soil || "Not available";
      crop.sowingTime = crop.sowing_time_en || crop.sowingTime || "Not available";
      crop.irrigation = crop.irrigation_en || crop.irrigation || "Not available";
      crop.fertilizers = crop.fertilizers_en || crop.fertilizers || "Not available";
      crop.harvesting = crop.harvesting_en || crop.harvesting || "Not available";

      if (typeof crop.careTips === "string") {
        crop.careTips = crop.careTips
          .split(",")
          .map(t => t.trim())
          .filter(t => t.length > 0);
      }

      if (!Array.isArray(crop.careTips)) {
        crop.careTips = [];
      }

      let cropKey = (crop.name_en || "").toLowerCase();

      if (cropKey === "paddy") {
        cropKey = "rice";
      }

      db.query(
        `SELECT * FROM diseases 
         WHERE category_type = 'crop'
         AND LOWER(category_name_en) = LOWER(?)`,
        [cropKey],
        (diseaseErr, diseaseResults) => {
          if (diseaseErr) {
            console.log(diseaseErr);
            return res.send("Disease load error");
          }

          return res.render("pages/cropDetail", {
            user: req.session.user,
            activePage: "crops",
            crop,
            diseases: diseaseResults || []
          });
        }
      );
    }
  );
});

/* ================= ANIMALS ================= */

router.get("/animals", requireAuth, (req, res) => {
  db.query("SELECT * FROM animals", (err, results) => {
    if (err) return res.send("Unable to load animals.");

    res.render("pages/animals", {
      user: req.session.user,
      activePage: "animals",
      animals: results,
    });
  });
});

/* ================= ANIMAL DETAIL ================= */

router.get("/animal-detail/:slug", requireAuth, (req, res) => {
  const slug = req.params.slug;

  db.query(
    "SELECT * FROM animals WHERE slug = ?",
    [slug],
    (err, animalResults) => {
      if (err || animalResults.length === 0) {
        return res.status(404).send("Animal not found");
      }

      const animal = animalResults[0];

      const animalKey = (animal.name_en || "")
        .toLowerCase()
        .replace(/\s+/g, "_");

      db.query(
        "SELECT * FROM diseases WHERE category_type = 'animal'",
        (diseaseErr, allDiseases) => {
          if (diseaseErr) {
            console.log(diseaseErr);
            return res.send("Unable to load diseases");
          }

          const filtered = allDiseases.filter(d => {
            const dbKey = (d.category_name_en || d.category_name || "")
              .toLowerCase();

            return (
              dbKey.includes(animalKey) ||
              animalKey.includes(dbKey)
            );
          });

          animal.diseases = filtered;

          return res.render("pages/animalDetail", {
            user: req.session.user,
            activePage: "animals",
            animal,
          });
        }
      );
    }
  );
});

/* ================= DISEASE INFO ================= */

router.get("/disease-info", requireAuth, (req, res) => {
  db.query("SELECT * FROM diseases ORDER BY RAND()", (err, results) => {
    if (err) return res.send("Unable to load diseases.");

    res.render("pages/diseaseInfo", {
      user: req.session.user,
      activePage: "disease-info",
      diseases: results,
    });
  });
});

/* ================= DISEASE DETAIL ================= */

router.get("/disease/:id", requireAuth, (req, res) => {
  const id = req.params.id;

  if (!id) return res.send("Invalid disease id");

  db.query(
    "SELECT * FROM diseases WHERE id = ?",
    [id],
    (err, results) => {
      if (err || !results.length) {
        return res.status(404).send("Disease not found");
      }

      res.render("pages/diseaseDetail", {
        user: req.session.user,
        activePage: "disease-info",
        disease: results[0],
      });
    }
  );
});

/* ================= FEEDBACK ================= */

router.get("/feedback", requireAuth, (req, res) => {
  res.render("pages/feedback", {
    user: req.session.user,
    activePage: "feedback",
    error: null,
    success: null
  });
});

router.post("/feedback", requireAuth, (req, res) => {
  const { message } = req.body;

  if (!message || message.trim().length < 5) {
    return res.render("pages/feedback", {
      user: req.session.user,
      activePage: "feedback",
      error: "Feedback must be at least 5 characters long.",
      success: null
    });
  }

  db.query(
    "INSERT INTO feedback (user_name, user_email, message) VALUES (?, ?, ?)",
    [req.session.user.name, req.session.user.email, message.trim()],
    (err) => {
      if (err) {
        return res.render("pages/feedback", {
          user: req.session.user,
          activePage: "feedback",
          error: "Unable to submit feedback.",
          success: null
        });
      }

      return res.render("pages/feedback", {
        user: req.session.user,
        activePage: "feedback",
        error: null,
        success: "Feedback submitted successfully!"
      });
    }
  );
});

/* ================= CONTACT US ================= */

router.get("/contact-us", requireAuth, (req, res) => {
  res.render("pages/contact", {
    user: req.session.user,
    activePage: "contact-us",
    error: null,
    success: null,
  });
});

router.post("/contact-us", requireAuth, (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.render("pages/contact", {
      user: req.session.user,
      activePage: "contact-us",
      error: "All fields are required.",
      success: null,
    });
  }

  db.query(
    "INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
    [name, email, subject, message],
    (err) => {
      if (err) {
        return res.render("pages/contact", {
          user: req.session.user,
          activePage: "contact-us",
          error: "Database error while sending message.",
          success: null,
        });
      }

      return res.render("pages/contact", {
        user: req.session.user,
        activePage: "contact-us",
        error: null,
        success: "Message sent successfully!",
      });
    }
  );
});

module.exports = router;
