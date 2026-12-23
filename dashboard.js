
function labelSisa(deadline) {
  const sisa = daysLeft(deadline);
  if (sisa < 0) return `<span class="chip late">Terlambat ${Math.abs(sisa)} hari</span>`;
  if (sisa === 0) return `<span class="chip late">Hari ini</span>`;
  return `<span class="chip">${sisa} hari lagi</span>`;
}

async function muatDashboard() {
  try {
    await muatCacheMK();

    const [resTugas, resJadwal] = await Promise.all([
      API.tugas.getAll(),
      API.jadwal.getAll()
    ]);

    const tugas = resTugas.data || [];
    const jadwal = resJadwal.data || [];

    const belumSelesai = tugas.filter((t) => t.status !== "Selesai");
    const dekatDeadline = belumSelesai
      .filter((t) => t.deadline && daysLeft(t.deadline) <= 3)
      .sort((a, b) => (a.deadline || "").localeCompare(b.deadline || ""));
    const jadwalHariIni = jadwal
      .filter((j) => j.tanggal === todayISO())
      .sort((a, b) => (a.waktu || "").localeCompare(b.waktu || ""));

    document.getElementById("statBelum").textContent = belumSelesai.length;
    document.getElementById("statDekat").textContent = dekatDeadline.length;
    document.getElementById("statJadwal").textContent = jadwalHariIni.length;

    document.getElementById("listDeadline").innerHTML = dekatDeadline.length
      ? dekatDeadline
          .map((t) => `<li class="between"><span>${esc(t.judul)} - ${esc(namaMK(t.mk))}</span>${labelSisa(t.deadline)}</li>`)
          .join("")
      : `<li class="empty">Tidak ada tugas yang mendekati deadline</li>`;

    document.getElementById("listJadwal").innerHTML = jadwalHariIni.length
      ? jadwalHariIni
          .map((j) => `<li><span class="chip">${esc(j.waktu)}</span><span>${esc(j.mk_nama || namaMK(j.mk))} - ${esc(j.topik)}</span></li>`)
          .join("")
      : `<li class="empty">Tidak ada jadwal hari ini</li>`;
  } catch (err) {
    const msg = esc(err.message || "Gagal memuat data dari database. Pastikan Apache & MySQL aktif.");
    document.getElementById("listDeadline").innerHTML = `<li class="empty">${msg}</li>`;
    document.getElementById("listJadwal").innerHTML = `<li class="empty">${msg}</li>`;
  }
}

muatDashboard();
