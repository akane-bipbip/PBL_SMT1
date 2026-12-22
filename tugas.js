// ===================================================
// CRUD TUGAS MAHASISWA (API DATABASE & PENCARIAN)
// ===================================================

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
  btnCari: document.getElementById("btnCari"),
  btnClearCari: document.getElementById("btnClearCari"),
  infoCari: document.getElementById("infoCari"),
  status: document.getElementById("fStatus"),
  prioritas: document.getElementById("fPrioritas"),
  mk: document.getElementById("fMK")
};

let semuaTugas = [];
let dataTampil = [];
let requestSeq = 0;

function isiPilihanMK() {
  const daftar = [...cacheMK].sort((a, b) => a.kode.localeCompare(b.kode));
  const opsi = daftar.map((m) => `<option value="${esc(m.kode)}">${esc(m.nama)}</option>`).join("");
  el.mk.innerHTML = opsi || `<option value="">Belum ada mata kuliah</option>`;
  filter.mk.innerHTML = `<option value="">Semua Mata Kuliah</option>` + opsi;
}

function getParamsFilter() {
  return {
    q: filter.cari.value.trim(),
    status: filter.status.value,
    prioritas: filter.prioritas.value,
    mk: filter.mk.value
  };
}

function adaFilterAktif() {
  const p = getParamsFilter();
  return Boolean(p.q || p.status || p.prioritas || p.mk);
}

function filterLokal() {
  const p = getParamsFilter();
  const q = p.q.toLowerCase();
  return semuaTugas.filter((t) => {
    const teks = `${t.judul} ${t.catatan || ""} ${t.mk} ${namaMK(t.mk)} ${t.prioritas} ${t.status}`.toLowerCase();
    return (
      (!q || teks.includes(q)) &&
      (!p.status || t.status === p.status) &&
      (!p.prioritas || t.prioritas === p.prioritas) &&
      (!p.mk || t.mk === p.mk)
    );
  });
}

/* ----- READ & SEARCH DARI DATABASE ----- */
async function muatSemua() {
  const res = await API.tugas.getAll({});
  semuaTugas = res.data || [];
}

async function muatData(params = getParamsFilter()) {
  const seq = ++requestSeq;
  try {
    const res = await API.tugas.getAll(params);
    if (seq !== requestSeq) return;
    const rows = res.data || [];
    if (!params.q && !params.status && !params.prioritas && !params.mk) {
      semuaTugas = rows;
    }
    dataTampil = rows;
    render();
  } catch (err) {
    if (seq !== requestSeq) return;
    el.tabel.innerHTML = `<tr><td colspan="7" class="kosong">${esc(err.message || "Gagal memuat tugas dari database. Pastikan Apache & MySQL aktif.")}</td></tr>`;
  }
}

function resetPencarian() {
  filter.cari.value = "";
  filter.status.value = "";
  filter.prioritas.value = "";
  filter.mk.value = "";
  pencarian.sync();
  dataTampil = [...semuaTugas];
  render();
  muatData({});
  filter.cari.focus();
}

function render() {
  const q = filter.cari.value.trim();
  const data = [...dataTampil].sort((a, b) => a.deadline.localeCompare(b.deadline));

  perbaruiInfoPencarian(filter.infoCari, {
    aktif: adaFilterAktif(),
    jumlahTampil: data.length,
    jumlahTotal: semuaTugas.length,
    kataKunci: q,
    label: "tugas",
    onReset: resetPencarian
  });

  const pesanKosong = adaFilterAktif()
    ? "Tidak ada tugas yang cocok dengan pencarian/filter"
    : "Belum ada tugas";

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
          <td class="p-${(t.prioritas || "sedang").toLowerCase()}">${esc(t.prioritas)}</td>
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
    : `<tr><td colspan="7" class="kosong">${pesanKosong}</td></tr>`;
}

function resetForm() {
  el.form.reset();
  el.id.value = "";
  el.mulai.value = todayISO();
  el.judulForm.textContent = "Tambah Tugas";
  render();
}

/* ----- CREATE & UPDATE KE DATABASE ----- */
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
    if (adaFilterAktif()) {
      await muatSemua();
      await muatData();
    } else {
      await muatData({});
    }
  } catch (err) {
    toast(err.message || "Gagal menyimpan tugas ke database", "error");
  }
});

/* ----- Tombol Edit & Hapus ----- */
el.tabel.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const item =
    dataTampil.find((t) => String(t.id) === String(btn.dataset.id)) ||
    semuaTugas.find((t) => String(t.id) === String(btn.dataset.id));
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
    if (adaFilterAktif()) {
      await muatSemua();
      await muatData();
    } else {
      await muatData({});
    }
  } catch (err) {
    toast(err.message || "Gagal menghapus tugas dari database", "error");
  }
});

/* ----- Ubah status langsung dari tabel ----- */
el.tabel.addEventListener("change", async (e) => {
  const id = e.target.dataset.status;
  if (!id) return;
  const status = e.target.value;

  try {
    await API.tugas.updateStatus(id, status);
    toast(`Status diubah menjadi "${status}"`);
    if (adaFilterAktif()) {
      await muatSemua();
      await muatData();
    } else {
      await muatData({});
    }
  } catch (err) {
    toast(err.message || "Gagal memperbarui status", "error");
    await muatData();
  }
});

const pencarian = inisialisasiPencarian({
  input: filter.cari,
  clearBtn: filter.btnClearCari,
  submitBtn: filter.btnCari,
  onInput: () => {
    dataTampil = filterLokal();
    render();
  },
  onSearch: () => muatData()
});

[filter.status, filter.prioritas, filter.mk].forEach((sel) =>
  sel.addEventListener("change", () => {
    dataTampil = filterLokal();
    render();
    muatData();
  })
);

document.getElementById("btnBatal").addEventListener("click", resetForm);
document.getElementById("btnTambah").addEventListener("click", () => {
  resetForm();
  el.judul.focus();
});

// Load awal
async function inisialisasi() {
  await muatCacheMK();
  isiPilihanMK();
  resetForm();
  await muatData({});
}

inisialisasi();
