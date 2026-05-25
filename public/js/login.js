const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setError(input, errorElement, message) {
  input.classList.add("input-invalid");
  errorElement.textContent = message;
}

function clearError(input, errorElement) {
  input.classList.remove("input-invalid");
  errorElement.textContent = "";
}

loginForm.addEventListener("submit", function (e) {
  let isValid = true;

  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  if (!email) {
    setError(emailInput, emailError, "Email is required.");
    isValid = false;
  } else if (!emailRegex.test(email)) {
    setError(emailInput, emailError, "Enter a valid email address.");
    isValid = false;
  } else {
    clearError(emailInput, emailError);
  }

  if (!password) {
    setError(passwordInput, passwordError, "Password is required.");
    isValid = false;
  } else if (password.length < 6) {
    setError(passwordInput, passwordError, "Password must be at least 6 characters.");
    isValid = false;
  } else {
    clearError(passwordInput, passwordError);
  }

  if (!isValid) {
    e.preventDefault();
  }
});

emailInput.addEventListener("input", () => clearError(emailInput, emailError));
passwordInput.addEventListener("input", () => clearError(passwordInput, passwordError));