const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const messageEl = document.getElementById("message");

function setMessage(text, isError = true) {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.style.color = isError ? "#ff5555" : "#00bf63";
}

if (registerForm) {
  registerForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    setMessage("Sedang memproses pendaftaran...", false);

    const account = {
      name: document.getElementById("name").value.trim(),
      email: document.getElementById("email").value.trim(),
      username: document.getElementById("username").value.trim(),
      password: document.getElementById("password").value
    };

    try {
      const res = await fetch("../api/auth.php?action=register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(account)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal membuat akun");
      }

      alert("Akun berhasil dibuat dan tersimpan permanen di database! Silakan login.");
      window.location.href = "login.html";
    } catch (err) {
      setMessage(err.message || "Terjadi kesalahan saat pendaftaran");
    }
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    setMessage("Sedang memverifikasi...", false);

    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
      const res = await fetch("../api/auth.php?action=login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Username atau password salah!");
      }

      sessionStorage.setItem("loggedInUser", JSON.stringify(data.data.user));

      window.location.href = "../dashboard.html";
    } catch (err) {
      setMessage(err.message || "Gagal login. Pastikan database dan XAMPP aktif.");
    }
  });
}


function logout() {
  sessionStorage.removeItem("loggedInUser");
  window.location.href = window.location.pathname.includes("/login/") ? "login.html" : "login/login.html";
}
