const STATUS = ["Belum Mulai", "Dikerjakan", "Selesai"];

const el = {
  tabel: document.getElementById("tabelTugas"),
  form: document.getElementById("formTugas"),
  judulForm: document.getElementById("formTitle"),
  id: document.getElementById("tId"),
  judul: document.getElementById("tJudul"),
  mk: document.getElementById("tMK"),
  mulai: document.getElementById("tMulai"),
  deadline: document.getElementById("tDeadline"),
  prioritas: document.getElementById("tPrioritas"),
  status: document.getElementById("tStatus"),
  catatan: document.getElementById("tCatatan")
};

const filter = {
  cari: document.getElementById("cari"),
  status: document.getElementById("fStatus"),
  prioritas: document.getElementById("fPrioritas"),
  mk: document.getElementById("fMK")
};

let semuaTugas = [];

function isiPilihanMK() {
  const daftar = [...cacheMK].sort((a, b) => a.kode.localeCompare(b.kode));
  const opsi = daftar.map((m) => `<option value="${esc(m.kode)}">${esc(m.nama)}</option>`).join("");
  el.mk.innerHTML = opsi || `<option value="">Belum ada mata kuliah</option>`;
  filter.mk.innerHTML = `<option value="">Semua Mata Kuliah</option>` + opsi;
}


async function muatData() {
  try {
    const res = await API.tugas.getAll();
    semuaTugas = res.data || [];
    render();
  } catch (err) {
    el.tabel.innerHTML = `<tr><td colspan="7" class="kosong">Gagal memuat tugas dari database. Pastikan XAMPP aktif.</td></tr>`;
  }
}

function render() {
  const q = filter.cari.value.trim().toLowerCase();
  const data = semuaTugas
    .filter((t) => {
      const teks = `${t.judul} ${t.catatan || ""} ${namaMK(t.mk)}`.toLowerCase();
      return (
        teks.includes(q) &&
        (!filter.status.value || t.status === filter.status.value) &&
        (!filter.prioritas.value || t.prioritas === filter.prioritas.value) &&
        (!filter.mk.value || t.mk === filter.mk.value)
      );
    })
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  el.tabel.innerHTML = data.length
    ? data
        .map((t) => {
          const telat = t.status !== "Selesai" && daysLeft(t.deadline) < 0;
          return `
        <tr class="${String(t.id) === String(el.id.value) ? "sedang-edit" : ""}">
          <td>${esc(t.judul)}<small>${esc(t.catatan || "")}</small></td>
          <td>${esc(namaMK(t.mk))}</td>
          <td>${fmtTanggal(t.mulai)}</td>
          <td class="${telat ? "telat" : ""}">${fmtTanggal(t.deadline)}${telat ? "<small>Terlambat</small>" : ""}</td>
          <td class="p-${t.prioritas.toLowerCase()}">${esc(t.prioritas)}</td>
          <td>
            <select data-status="${t.id}">
              ${STATUS.map((s) => `<option ${s === t.status ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </td>
          <td class="aksi">
            <button type="button" data-aksi="edit" data-id="${t.id}" title="Edit">✎</button>
            <span class="sep"></span>
            <button type="button" data-aksi="hapus" data-id="${t.id}" title="Hapus">🗑</button>
          </td>
        </tr>`;
        })
        .join("")
    : `<tr><td colspan="7" class="kosong">Tidak ada tugas ditemukan</td></tr>`;
}

function resetForm() {
  el.form.reset();
  el.id.value = "";
  el.mulai.value = todayISO();
  el.judulForm.textContent = "Tambah Tugas";
  render();
}

el.form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const item = {
    id: el.id.value ? Number(el.id.value) : null,
    judul: el.judul.value.trim().replace(/\s+/g, " "),
    catatan: el.catatan.value.trim(),
    mk: el.mk.value,
    mulai: el.mulai.value,
    deadline: el.deadline.value,
    prioritas: el.prioritas.value,
    status: el.status.value
  };

  if (!item.judul) return toast("Judul tugas wajib diisi", "error");
  if (!item.mk) return toast("Tambahkan mata kuliah terlebih dahulu", "error");
  if (!item.mulai || !item.deadline) return toast("Tanggal diberikan dan deadline wajib diisi", "error");
  if (item.deadline < item.mulai) return toast("Deadline tidak boleh sebelum tanggal diberikan", "error");

  try {
    const res = await API.tugas.save(item);
    toast(res.message || (item.id ? "Tugas berhasil diperbarui" : "Tugas berhasil ditambahkan"));
    resetForm();
    await muatData();
  } catch (err) {
    toast(err.message || "Gagal menyimpan tugas ke database", "error");
  }
});

el.tabel.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const item = semuaTugas.find((t) => String(t.id) === String(btn.dataset.id));
  if (!item) return;

  if (btn.dataset.aksi === "edit") {
    el.id.value = item.id;
    el.judul.value = item.judul;
    el.mk.value = item.mk;
    el.mulai.value = item.mulai;
    el.deadline.value = item.deadline;
    el.prioritas.value = item.prioritas;
    el.status.value = item.status;
    el.catatan.value = item.catatan || "";
    el.judulForm.textContent = "Edit Tugas";
    render();
    el.judul.focus();
    return;
  }

  if (!confirm(`Hapus tugas "${item.judul}"?`)) return;

  try {
    const res = await API.tugas.delete(item.id);
    toast(res.message || "Tugas berhasil dihapus");
    if (String(el.id.value) === String(item.id)) el.id.value = "";
    resetForm();
    await muatData();
  } catch (err) {
    toast(err.message || "Gagal menghapus tugas dari database", "error");
  }
});


el.tabel.addEventListener("change", async (e) => {
  const id = e.target.dataset.status;
  if (!id) return;
  const status = e.target.value;

  try {
    await API.tugas.updateStatus(id, status);
    toast(`Status diubah menjadi "${status}"`);
    await muatData();
  } catch (err) {
    toast(err.message || "Gagal memperbarui status", "error");
    await muatData();
  }
});

Object.values(filter).forEach((f) => f.addEventListener("input", render));
document.getElementById("btnBatal").addEventListener("click", resetForm);
document.getElementById("btnTambah").addEventListener("click", () => {
  resetForm();
  el.judul.focus();
});


async function inisialisasi() {
  await muatCacheMK();
  isiPilihanMK();
  resetForm();
  await muatData();
}

inisialisasi();
