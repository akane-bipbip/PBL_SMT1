const pad = (n) => String(n).padStart(2, "0");

function toISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function isoOffset(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toISO(d);
}
const todayISO = () => isoOffset(0);

function daysLeft(iso) {
  const a = new Date(iso + "T00:00:00");
  const b = new Date(todayISO() + "T00:00:00");
  return Math.round((a - b) / 86400000);
}

function fmtTanggal(iso, denganHari = false) {
  if (!iso) return "-";
  const opsi = denganHari
    ? { weekday: "long", day: "numeric", month: "long" }
    : { day: "numeric", month: "long" };
  return new Date(iso + "T00:00:00").toLocaleDateString("id-ID", opsi);
}

const esc = (teks) =>
  String(teks ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

function toast(pesan, tipe = "ok") {
  let wadah = document.getElementById("toasts");
  if (!wadah) {
    wadah = document.createElement("div");
    wadah.id = "toasts";
    document.body.appendChild(wadah);
  }
  const el = document.createElement("div");
  el.className = "toast " + tipe;
  el.textContent = pesan;
  wadah.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}


function getApiUrl(endpoint) {
  const inLogin = window.location.pathname.includes("/login/");
  return (inLogin ? "../api/" : "api/") + endpoint;
}

async function apiRequest(endpoint, method = "GET", data = null) {
  const url = getApiUrl(endpoint);
  const options = {
    method: method,
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json"
    }
  };

  if (data && (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE")) {
    options.body = JSON.stringify(data);
  }

  try {
    const res = await fetch(url, options);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.message || `Gagal memproses request (HTTP ${res.status})`);
    }
    return json;
  } catch (err) {
    console.error(`API Error pada ${endpoint}:`, err);
    if (err.name === "TypeError" && err.message.includes("fetch")) {
      toast("Tidak dapat terhubung ke server/database. Pastikan Apache & MySQL di XAMPP sudah aktif!", "error");
    }
    throw err;
  }
}

const API = {
  mataKuliah: {
    getAll: () => apiRequest("mata_kuliah.php"),
    save: (data) => apiRequest("mata_kuliah.php", "POST", data),
    delete: (id) => apiRequest(`mata_kuliah.php?id=${encodeURIComponent(id)}`, "DELETE")
  },
  tugas: {
    getAll: () => apiRequest("tugas.php"),
    save: (data) => apiRequest("tugas.php", "POST", data),
    updateStatus: (id, status) => apiRequest("tugas.php", "PATCH", { id, status }),
    delete: (id) => apiRequest(`tugas.php?id=${encodeURIComponent(id)}`, "DELETE")
  },
  jadwal: {
    getAll: () => apiRequest("jadwal.php"),
    save: (data) => apiRequest("jadwal.php", "POST", data),
    delete: (id) => apiRequest(`jadwal.php?id=${encodeURIComponent(id)}`, "DELETE")
  },
  auth: {
    register: (data) => apiRequest("auth.php?action=register", "POST", data),
    login: (data) => apiRequest("auth.php?action=login", "POST", data)
  }
};


let cacheMK = [];

async function muatCacheMK() {
  try {
    const res = await API.mataKuliah.getAll();
    cacheMK = res.data || [];
    return cacheMK;
  } catch (err) {
    console.warn("Gagal memuat cache Mata Kuliah:", err);
    return [];
  }
}

function namaMK(kode) {
  const m = cacheMK.find((x) => x.kode === kode);
  return m ? m.nama : kode;
}


(function inisialisasiSidebar() {
  const sidebar = document.querySelector(".sidebar");
  if (!sidebar) return;

  const halaman = location.pathname.split("/").pop() || "index.html";
  sidebar.querySelectorAll("a").forEach((a) => {
    const tujuan = a.getAttribute("href").split("/").pop();
    a.classList.toggle("active", tujuan === halaman);
  });


  const userStr = sessionStorage.getItem("loggedInUser");
  const loginLink = sidebar.querySelector("a[href*='login.html']");
  if (userStr && loginLink) {
    try {
      const user = JSON.parse(userStr);
      loginLink.textContent = `Keluar (${user.name || user.username})`;
      loginLink.href = "#";
      loginLink.addEventListener("click", (e) => {
        e.preventDefault();
        if (confirm("Apakah Anda yakin ingin logout?")) {
          sessionStorage.removeItem("loggedInUser");
          const inLogin = location.pathname.includes("/login/");
          location.href = inLogin ? "login.html" : "login/login.html";
        }
      });
    } catch (e) {}
  }
})();
