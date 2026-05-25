const signupForm = document.getElementById("signupForm");
const nameInput = document.getElementById("name");
const emailInput2 = document.getElementById("email");
const passwordInput2 = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

const nameError = document.getElementById("nameError");
const emailError2 = document.getElementById("emailError");
const passwordError2 = document.getElementById("passwordError");
const confirmPasswordError = document.getElementById("confirmPasswordError");

const emailRegex2 = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nameRegex = /^[A-Za-z\s]+$/;

function setError(input, errorElement, message) {
  input.classList.add("input-invalid");
  errorElement.textContent = message;
}

function clearError(input, errorElement) {
  input.classList.remove("input-invalid");
  errorElement.textContent = "";
}

signupForm.addEventListener("submit", function (e) {
  let isValid = true;

  const name = nameInput.value.trim();
  const email = emailInput2.value.trim();
  const password = passwordInput2.value.trim();
  const confirmPassword = confirmPasswordInput.value.trim();

  if (!name) {
    setError(nameInput, nameError, "Name is required.");
    isValid = false;
  } else if (name.length < 2) {
    setError(nameInput, nameError, "Name must be at least 2 characters.");
    isValid = false;
  } else if (!nameRegex.test(name)) {
    setError(nameInput, nameError, "Name should contain letters only.");
    isValid = false;
  } else {
    clearError(nameInput, nameError);
  }

  if (!email) {
    setError(emailInput2, emailError2, "Email is required.");
    isValid = false;
  } else if (!emailRegex2.test(email)) {
    setError(emailInput2, emailError2, "Enter a valid email address.");
    isValid = false;
  } else {
    clearError(emailInput2, emailError2);
  }

  if (!password) {
    setError(passwordInput2, passwordError2, "Password is required.");
    isValid = false;
  } else if (password.length < 6) {
    setError(passwordInput2, passwordError2, "Password must be at least 6 characters.");
    isValid = false;
  } else {
    clearError(passwordInput2, passwordError2);
  }

  if (!confirmPassword) {
    setError(confirmPasswordInput, confirmPasswordError, "Confirm password is required.");
    isValid = false;
  } else if (password !== confirmPassword) {
    setError(confirmPasswordInput, confirmPasswordError, "Passwords do not match.");
    isValid = false;
  } else {
    clearError(confirmPasswordInput, confirmPasswordError);
  }

  if (!isValid) {
    e.preventDefault();
  }
});

nameInput.addEventListener("input", () => clearError(nameInput, nameError));
emailInput2.addEventListener("input", () => clearError(emailInput2, emailError2));
passwordInput2.addEventListener("input", () => clearError(passwordInput2, passwordError2));
confirmPasswordInput.addEventListener("input", () => clearError(confirmPasswordInput, confirmPasswordError));