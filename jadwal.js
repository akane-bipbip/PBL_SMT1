
const el = {
  tabel: document.getElementById("tabelJadwal"),
  form: document.getElementById("formJadwal"),
  judulForm: document.getElementById("formTitle"),
  ringkasan: document.getElementById("ringkasanJadwal"),
  cari: document.getElementById("cari"),
  btnCari: document.getElementById("btnCari"),
  btnClearCari: document.getElementById("btnClearCari"),
  infoCari: document.getElementById("infoCari"),
  id: document.getElementById("jId"),
  mk: document.getElementById("jMK"),
  kode: document.getElementById("jKode"),
  topik: document.getElementById("jTopik"),
  tanggal: document.getElementById("jTanggal"),
  waktuMulai: document.getElementById("jWaktuMulai"),
  waktuSelesai: document.getElementById("jWaktuSelesai")
};

let semuaJadwal = [];
let dataTampil = [];
let requestSeq = 0;

[el.mk, el.kode].forEach((input) => {
  if (!input) return;
  input.readOnly = false;
  input.disabled = false;
  input.removeAttribute("readonly");
  input.removeAttribute("disabled");
});

const tampilNamaMK = (j) => j.mk_nama || namaMK(j.mk);

function parseWaktu(teks) {
  const m = teks.trim().match(/^(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})$/);
  if (!m) return null;
  const [h1, m1, h2, m2] = m.slice(1).map(Number);
  if (h1 > 23 || h2 > 23 || m1 > 59 || m2 > 59) return null;
  const mulai = h1 * 60 + m1;
  const selesai = h2 * 60 + m2;
  if (mulai >= selesai) return null;
  return { mulai, selesai, teks: `${pad(h1)}.${pad(m1)}-${pad(h2)}.${pad(m2)}` };
}

function filterLokal(q) {
  const kata = q.toLowerCase();
  if (!kata) return [...semuaJadwal];
  return semuaJadwal.filter((j) =>
    `${tampilNamaMK(j)} ${j.mk} ${j.topik} ${j.tanggal} ${fmtTanggal(j.tanggal, true)} ${j.waktu}`
      .toLowerCase()
      .includes(kata)
  );
}

async function muatSemua() {
  const res = await API.jadwal.getAll();
  semuaJadwal = res.data || [];
}

async function muatData(q = el.cari.value.trim()) {
  const seq = ++requestSeq;
  try {
    const res = await API.jadwal.getAll(q ? { q } : {});
    if (seq !== requestSeq) return;
    const rows = res.data || [];
    if (!q) semuaJadwal = rows;
    dataTampil = rows;
    render();
  } catch (err) {
    if (seq !== requestSeq) return;
    el.tabel.innerHTML = `<tr><td colspan="6" class="kosong">${esc(err.message || "Gagal memuat jadwal dari database. Pastikan Apache & MySQL aktif.")}</td></tr>`;
  }
}

function resetPencarian() {
  el.cari.value = "";
  pencarian.sync();
  dataTampil = [...semuaJadwal];
  render();
  muatData("");
  el.cari.focus();
}

function render() {
  const q = el.cari.value.trim();
  const data = [...dataTampil].sort(
    (a, b) => a.tanggal.localeCompare(b.tanggal) || a.waktu.localeCompare(b.waktu)
  );

  if (el.ringkasan) {
    el.ringkasan.textContent = `${semuaJadwal.length} jadwal`;
  }

  perbaruiInfoPencarian(el.infoCari, {
    aktif: Boolean(q),
    jumlahTampil: data.length,
    jumlahTotal: semuaJadwal.length,
    kataKunci: q,
    label: "jadwal",
    onReset: resetPencarian
  });

  const pesanKosong = q
    ? `Tidak ada jadwal yang cocok dengan "${esc(q)}"`
    : "Belum ada jadwal";

  el.tabel.innerHTML = data.length
    ? data
        .map(
          (j) => `
        <tr class="${String(j.id) === String(el.id.value) ? "sedang-edit" : ""}">
          <td>${esc(tampilNamaMK(j))}</td>
          <td>${esc(j.mk)}</td>
          <td>${esc(j.topik)}</td>
          <td>${fmtTanggal(j.tanggal, true)}</td>
          <td>${esc(j.waktu)}</td>
          <td class="aksi">
            <button type="button" data-aksi="edit" data-id="${j.id}" title="Edit">✎</button>
            <span class="sep"></span>
            <button type="button" data-aksi="hapus" data-id="${j.id}" title="Hapus">🗑</button>
          </td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="6" class="kosong">${pesanKosong}</td></tr>`;
}

function resetForm() {
  el.form.reset();
  el.id.value = "";
  el.mk.value = "";
  el.kode.value = "";
  el.waktuMulai.value = "";
  el.waktuSelesai.value = "";
  el.tanggal.value = todayISO();
  el.judulForm.textContent = "Tambah Jadwal";
  render();
}

/* ----- CREATE & UPDATE KE DATABASE ----- */
el.form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = el.id.value ? Number(el.id.value) : null;
  const namaMk = el.mk.value.trim().replace(/\s+/g, " ");
  const kode = el.kode.value.trim();
  const topik = el.topik.value.trim().replace(/\s+/g, " ");
  const mulaiStr = el.waktuMulai.value;
  const selesaiStr = el.waktuSelesai.value;

  if (!namaMk) return toast("Nama mata kuliah wajib diisi", "error");
  if (!kode) return toast("Kode mata kuliah wajib diisi", "error");
  if (!topik) return toast("Topik wajib diisi", "error");
  if (!el.tanggal.value) return toast("Tanggal wajib diisi", "error");
  if (!mulaiStr || !selesaiStr) return toast("Waktu mulai dan selesai wajib diisi", "error");

  const waktu = parseWaktu(`${mulaiStr}-${selesaiStr}`);
  if (!waktu) return toast("Jam selesai harus lebih akhir dari jam mulai", "error");

  // Cek bentrok dengan jadwal lain di tanggal yang sama
  const bentrok = semuaJadwal.find((j) => {
    if (String(j.id) === String(id) || j.tanggal !== el.tanggal.value) return false;
    const w = parseWaktu(j.waktu);
    return w && waktu.mulai < w.selesai && w.mulai < waktu.selesai;
  });
  if (bentrok) return toast(`Bentrok dengan ${tampilNamaMK(bentrok)} (${bentrok.waktu})`, "error");

  const item = { id, mk: kode, nama_mk: namaMk, topik, tanggal: el.tanggal.value, waktu: waktu.teks };

  try {
    const res = await API.jadwal.save(item);
    toast(res.message || (id ? "Jadwal berhasil diperbarui" : "Jadwal berhasil ditambahkan"));
    resetForm();
    if (el.cari.value.trim()) {
      await muatSemua();
      await muatData();
    } else {
      await muatData("");
    }
  } catch (err) {
    toast(err.message || "Gagal menyimpan jadwal ke database", "error");
  }
});

/* ----- Tombol Edit & Hapus ----- */
el.tabel.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const item =
    dataTampil.find((j) => String(j.id) === String(btn.dataset.id)) ||
    semuaJadwal.find((j) => String(j.id) === String(btn.dataset.id));
  if (!item) return;

  if (btn.dataset.aksi === "edit") {
    const w = parseWaktu(item.waktu);
    el.id.value = item.id;
    el.mk.value = tampilNamaMK(item);
    el.kode.value = item.mk;
    el.topik.value = item.topik;
    el.tanggal.value = item.tanggal;
    el.waktuMulai.value = w ? `${pad(Math.floor(w.mulai / 60))}:${pad(w.mulai % 60)}` : "";
    el.waktuSelesai.value = w ? `${pad(Math.floor(w.selesai / 60))}:${pad(w.selesai % 60)}` : "";
    el.judulForm.textContent = "Edit Jadwal";
    render();
    el.mk.focus();
    return;
  }

  if (!confirm(`Hapus jadwal ${tampilNamaMK(item)} - ${item.topik}?`)) return;

  try {
    const res = await API.jadwal.delete(item.id);
    toast(res.message || "Jadwal dihapus");
    if (String(el.id.value) === String(item.id)) el.id.value = "";
    resetForm();
    if (el.cari.value.trim()) {
      await muatSemua();
      await muatData();
    } else {
      await muatData("");
    }
  } catch (err) {
    toast(err.message || "Gagal menghapus jadwal", "error");
  }
});

const pencarian = inisialisasiPencarian({
  input: el.cari,
  clearBtn: el.btnClearCari,
  submitBtn: el.btnCari,
  onInput: (q) => {
    dataTampil = filterLokal(q);
    render();
  },
  onSearch: (q) => muatData(q)
});

document.getElementById("btnBatal").addEventListener("click", resetForm);
document.getElementById("btnTambah").addEventListener("click", () => {
  resetForm();
  el.mk.focus();
});

// Load awal
async function inisialisasi() {
  await muatCacheMK();
  resetForm();
  await muatData("");
}

inisialisasi();
