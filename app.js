require("dotenv").config();

const express = require("express");
const path = require("path");
const session = require("express-session");

const db = require("./models/db");
const authRoutes = require("./routes/authRoutes");
const pageRoutes = require("./routes/pageRoutes"); // ✅ add properly

const app = express();

// view engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "krishi_secret",
    resave: false,
    saveUninitialized: false,
  })
);

// ✅ Home redirect
app.get("/", (req, res) => {
  res.redirect("/login");
});

// ✅ Auth pages (simple render)
app.get("/login", (req, res) => {
  res.render("auth/login", { error: null, old: {} });
});

app.get("/signup", (req, res) => {
  res.render("auth/signup", { error: null, old: {} });
});

app.use("/", authRoutes);   // login/signup POST
app.use("/", pageRoutes);   // dashboard, settings, etc

// server start
app.listen(process.env.PORT || 3000, () => {
  console.log("Server running on http://localhost:3000");
});