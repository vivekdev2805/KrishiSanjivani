const express = require("express");
const router = express.Router();
const db = require("../models/db");
const bcrypt = require("bcryptjs");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// signup
router.post("/signup", async (req, res) => {
  try {
    let { name, email, password } = req.body;

    name = (name || "").trim();
    email = (email || "").trim().toLowerCase();
    password = (password || "").trim();

    const old = { name, email };

    if (!name || !email || !password) {
      return res.status(400).render("auth/signup", {
        error: "All fields are required.",
        old,
      });
    }

    if (name.length < 2) {
      return res.status(400).render("auth/signup", {
        error: "Name must be at least 2 characters long.",
        old,
      });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).render("auth/signup", {
        error: "Please enter a valid email address.",
        old,
      });
    }

    if (password.length < 6) {
      return res.status(400).render("auth/signup", {
        error: "Password must be at least 6 characters long.",
        old,
      });
    }

    db.query("SELECT id FROM users WHERE email = ?", [email], async (checkErr, checkResults) => {
      if (checkErr) {
        return res.status(500).render("auth/signup", {
          error: "Database error. Please try again.",
          old,
        });
      }

      if (checkResults.length > 0) {
        return res.status(400).render("auth/signup", {
          error: "Email already registered.",
          old,
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      db.query(
        "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
        [name, email, hashedPassword],
        (insertErr) => {
          if (insertErr) {
            return res.status(500).render("auth/signup", {
              error: "Unable to register right now.",
              old,
            });
          }

          res.redirect("/login");
        }
      );
    });
  } catch (error) {
    return res.status(500).render("auth/signup", {
      error: "Something went wrong.",
      old: {},
    });
  }
});

router.post("/login", (req, res) => {
  let { email, password } = req.body;

  email = (email || "").trim().toLowerCase();
  password = (password || "").trim();

  const old = { email };

  if (!email || !password) {
    return res.status(400).render("auth/login", {
      error: "All fields are required.",
      old,
    });
  }

  if (!emailRegex.test(email)) {
    return res.status(400).render("auth/login", {
      error: "Please enter a valid email address.",
      old,
    });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) {
      return res.status(500).render("auth/login", {
        error: "Database error. Please try again.",
        old,
      });
    }

    if (results.length === 0) {
      return res.status(400).render("auth/login", {
        error: "User not found.",
        old,
      });
    }

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).render("auth/login", {
        error: "Incorrect password.",
        old,
      });
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
    };

    res.redirect("/dashboard");
  });
});

router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

module.exports = router;