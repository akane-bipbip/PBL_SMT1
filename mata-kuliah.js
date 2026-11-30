const el = {
  tabel: document.getElementById("tabelMK"),
  form: document.getElementById("formMK"),
  judul: document.getElementById("formTitle"),
  ringkasan: document.getElementById("ringkasan"),
  cari: document.getElementById("cari"),
  id: document.getElementById("mkId"),
  kode: document.getElementById("mkKode"),
  nama: document.getElementById("mkNama"),
  sks: document.getElementById("mkSks")
};

let semuaMK = [];


async function muatData() {
  try {
    const res = await API.mataKuliah.getAll();
    semuaMK = res.data || [];
    render();
  } catch (err) {
    el.tabel.innerHTML = `<tr><td colspan="4" class="kosong">Gagal memuat data dari database. Pastikan XAMPP (Apache & MySQL) aktif.</td></tr>`;
  }
}

function render() {
  const q = el.cari.value.trim().toLowerCase();
  const data = semuaMK
    .filter((m) => `${m.kode} ${m.nama}`.toLowerCase().includes(q))
    .sort((a, b) => a.kode.localeCompare(b.kode));

  const totalSks = semuaMK.reduce((n, m) => n + Number(m.sks), 0);
  el.ringkasan.textContent = `${semuaMK.length} mata kuliah · ${totalSks} SKS`;

  el.tabel.innerHTML = data.length
    ? data
        .map(
          (m) => `
        <tr class="${String(m.id) === String(el.id.value) ? "sedang-edit" : ""}">
          <td>${esc(m.kode)}</td>
          <td>${esc(m.nama)}</td>
          <td>${m.sks} SKS</td>
          <td class="aksi">
            <button type="button" data-aksi="edit" data-id="${m.id}" title="Edit">✎</button>
            <span class="sep"></span>
            <button type="button" data-aksi="hapus" data-id="${m.id}" title="Hapus">🗑</button>
          </td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="4" class="kosong">Belum ada data mata kuliah</td></tr>`;
}

function resetForm() {
  el.form.reset();
  el.id.value = "";
  el.sks.value = 3;
  el.judul.textContent = "Tambah Mata Kuliah";
  render();
}


el.form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = el.id.value ? Number(el.id.value) : null;
  const kode = el.kode.value.trim().toUpperCase();
  const nama = el.nama.value.trim().replace(/\s+/g, " ");
  const sks = Number(el.sks.value);

  if (!kode || !nama) return toast("Kode dan nama mata kuliah wajib diisi", "error");
  if (!Number.isInteger(sks) || sks < 1 || sks > 6) return toast("SKS harus angka 1 sampai 6", "error");

  try {
    const res = await API.mataKuliah.save({ id, kode, nama, sks });
    toast(res.message || (id ? "Mata kuliah berhasil diperbarui" : "Mata kuliah berhasil ditambahkan"));
    resetForm();
    await muatData();
  } catch (err) {
    toast(err.message || "Gagal menyimpan mata kuliah", "error");
  }
});


el.tabel.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const item = semuaMK.find((m) => String(m.id) === String(btn.dataset.id));
  if (!item) return;

  if (btn.dataset.aksi === "edit") {
    el.id.value = item.id;
    el.kode.value = item.kode;
    el.nama.value = item.nama;
    el.sks.value = item.sks;
    el.judul.textContent = "Edit Mata Kuliah";
    render();
    el.nama.focus();
    return;
  }


  if (!confirm(`Hapus mata kuliah "${item.nama}"?\n\nTugas dan jadwal terkait juga akan otomatis dihapus oleh database.`)) return;

  try {
    const res = await API.mataKuliah.delete(item.id);
    toast(res.message || "Mata kuliah berhasil dihapus");
    if (String(el.id.value) === String(item.id)) el.id.value = "";
    resetForm();
    await muatData();
  } catch (err) {
    toast(err.message || "Gagal menghapus mata kuliah", "error");
  }
});

el.cari.addEventListener("input", render);
document.getElementById("btnBatal").addEventListener("click", resetForm);
document.getElementById("btnTambah").addEventListener("click", () => {
  resetForm();
  el.kode.focus();
});

muatData();
