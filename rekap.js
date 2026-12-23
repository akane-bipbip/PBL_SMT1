// ===================================================
// REKAP AKADEMIK (API DATABASE)
// ===================================================

const hitung = (daftar, status) => daftar.filter((t) => t.status === status).length;

async function muatRekap() {
  try {
    const [resMK, resTugas] = await Promise.all([
      API.mataKuliah.getAll(),
      API.tugas.getAll()
    ]);

    const mk = (resMK.data || []).sort((a, b) => a.kode.localeCompare(b.kode));
    const tugas = resTugas.data || [];

    const belum = hitung(tugas, "Belum Mulai");
    const proses = hitung(tugas, "Dikerjakan");
    const selesai = hitung(tugas, "Selesai");
    const total = tugas.length;

    const persen = (n) => (total ? Math.round((n / total) * 100) : 0);

    document.getElementById("rTotal").textContent = total;
    document.getElementById("rBelum").textContent = belum;
    document.getElementById("rProses").textContent = proses;
    document.getElementById("rSelesai").textContent = selesai;
    document.getElementById("lBelum").textContent = persen(belum) + "%";
    document.getElementById("lProses").textContent = persen(proses) + "%";
    document.getElementById("lSelesai").textContent = persen(selesai) + "%";

    // Diagram donat memakai conic-gradient
    const p1 = total ? (belum / total) * 100 : 0;
    const p2 = total ? p1 + (proses / total) * 100 : 0;
    document.getElementById("donut").style.background = total
      ? `conic-gradient(#7d9db3 0 ${p1}%, #fd9250 ${p1}% ${p2}%, #00bf63 ${p2}% 100%)`
      : "#ddd";

    // Tabel rekap per mata kuliah
    document.getElementById("tabelRekap").innerHTML = mk.length
      ? mk
          .map((m) => {
            const daftar = tugas.filter((t) => t.mk === m.kode);
            return `
          <tr>
            <td>${esc(m.nama)}</td>
            <td>${hitung(daftar, "Belum Mulai")}</td>
            <td>${hitung(daftar, "Dikerjakan")}</td>
            <td>${hitung(daftar, "Selesai")}</td>
            <td>${daftar.length}</td>
          </tr>`;
          })
          .join("")
      : `<tr><td colspan="5" class="kosong">Belum ada mata kuliah</td></tr>`;
  } catch (err) {
    document.getElementById("tabelRekap").innerHTML = `<tr><td colspan="5" class="kosong">${esc(err.message || "Gagal memuat data dari database. Pastikan Apache & MySQL aktif.")}</td></tr>`;
  }
}

muatRekap();
