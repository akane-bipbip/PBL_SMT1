<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $q         = requestText($_GET['q'] ?? '', "Kata pencarian");
        $status    = requestText($_GET['status'] ?? '', "Status");
        $prioritas = requestText($_GET['prioritas'] ?? '', "Prioritas");
        $mk        = requestText($_GET['mk'] ?? '', "Kode mata kuliah");

        if ($status !== '' && !in_array($status, ['Belum Mulai', 'Dikerjakan', 'Selesai'], true)) {
            sendResponse("error", "Status filter tidak valid", null, 400);
        }
        if ($prioritas !== '' && !in_array($prioritas, ['Tinggi', 'Sedang', 'Rendah'], true)) {
            sendResponse("error", "Prioritas filter tidak valid", null, 400);
        }

        $sql = "SELECT t.id, t.judul, t.catatan, t.mk, m.nama AS mk_nama, t.mulai, t.deadline, t.prioritas, t.status, t.created_at
                FROM tugas t
                LEFT JOIN mata_kuliah m ON t.mk = m.kode
                WHERE 1=1";
        $params = [];

        if ($q !== '') {
            $like = '%' . $q . '%';
            $sql .= " AND (t.judul LIKE ? OR COALESCE(t.catatan, '') LIKE ? OR t.mk LIKE ? OR COALESCE(m.nama, '') LIKE ? OR t.prioritas LIKE ? OR t.status LIKE ?)";
            array_push($params, $like, $like, $like, $like, $like, $like);
        }
        if ($status !== '') {
            $sql .= " AND t.status = ?";
            $params[] = $status;
        }
        if ($prioritas !== '') {
            $sql .= " AND t.prioritas = ?";
            $params[] = $prioritas;
        }
        if ($mk !== '') {
            $sql .= " AND t.mk = ?";
            $params[] = $mk;
        }

        $sql .= " ORDER BY t.deadline ASC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();
        sendResponse("success", "Data tugas berhasil dimuat", $rows);
    } catch (PDOException $e) {
        error_log("Failed to load tugas: " . $e->getMessage());
        sendResponse("error", "Gagal memuat tugas", null, 500);
    }
}

if ($method === 'POST') {
    $input = getJsonInput();
    $id        = requestId($input['id'] ?? null, "ID tugas");
    $judul     = preg_replace('/\s+/', ' ', requestText($input['judul'] ?? '', "Judul tugas"));
    $catatan   = requestText($input['catatan'] ?? '', "Catatan");
    $mk        = requestText($input['mk'] ?? '', "Kode mata kuliah");
    $mulai     = requestText($input['mulai'] ?? '', "Tanggal diberikan");
    $deadline  = requestText($input['deadline'] ?? '', "Deadline");
    $prioritas = requestText($input['prioritas'] ?? 'Sedang', "Prioritas");
    $status    = requestText($input['status'] ?? 'Belum Mulai', "Status");

    if ($judul === '') return sendResponse("error", "Judul tugas wajib diisi", null, 400);
    if (textLength($judul) > 100) return sendResponse("error", "Judul tugas maksimal 100 karakter", null, 400);
    if ($mk === '') return sendResponse("error", "Mata kuliah wajib dipilih", null, 400);
    if (textLength($mk) > 10) return sendResponse("error", "Kode mata kuliah maksimal 10 karakter", null, 400);
    if ($mulai === '' || $deadline === '') return sendResponse("error", "Tanggal diberikan dan deadline wajib diisi", null, 400);
    if (!isValidDate($mulai) || !isValidDate($deadline)) return sendResponse("error", "Format tanggal harus YYYY-MM-DD dan tanggal harus valid", null, 400);
    if ($deadline < $mulai) return sendResponse("error", "Deadline tidak boleh sebelum tanggal diberikan", null, 400);

    $validPrioritas = ['Tinggi', 'Sedang', 'Rendah'];
    if (!in_array($prioritas, $validPrioritas, true)) {
        sendResponse("error", "Prioritas tidak valid", null, 400);
    }

    $validStatus = ['Belum Mulai', 'Dikerjakan', 'Selesai'];
    if (!in_array($status, $validStatus, true)) {
        sendResponse("error", "Status tidak valid", null, 400);
    }

    try {
        $chkMk = $pdo->prepare("SELECT kode FROM mata_kuliah WHERE kode = ?");
        $chkMk->execute([$mk]);
        if (!$chkMk->fetch()) {
            return sendResponse("error", "Mata kuliah dengan kode {$mk} tidak ditemukan", null, 400);
        }

        if ($id) {
            $exists = $pdo->prepare("SELECT id FROM tugas WHERE id = ?");
            $exists->execute([$id]);
            if (!$exists->fetch()) {
                sendResponse("error", "Tugas tidak ditemukan", null, 404);
            }
            $stmt = $pdo->prepare("UPDATE tugas SET judul = ?, catatan = ?, mk = ?, mulai = ?, deadline = ?, prioritas = ?, status = ? WHERE id = ?");
            $stmt->execute([$judul, $catatan, $mk, $mulai, $deadline, $prioritas, $status, $id]);
            sendResponse("success", "Tugas berhasil diperbarui");
        } else {
            $stmt = $pdo->prepare("INSERT INTO tugas (judul, catatan, mk, mulai, deadline, prioritas, status) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$judul, $catatan, $mk, $mulai, $deadline, $prioritas, $status]);
            $newId = $pdo->lastInsertId();
            sendResponse("success", "Tugas berhasil ditambahkan", ["id" => (int)$newId], 201);
        }
    } catch (PDOException $e) {
        error_log("Failed to save tugas: " . $e->getMessage());
        sendResponse("error", "Gagal menyimpan tugas", null, 500);
    }
}

if ($method === 'PATCH') {
    $input = getJsonInput();
    $id = requestId($input['id'] ?? null, "ID tugas", true);
    $status = requestText($input['status'] ?? '', "Status");

    $validStatus = ['Belum Mulai', 'Dikerjakan', 'Selesai'];
    if (!in_array($status, $validStatus, true)) {
        sendResponse("error", "Data status tidak valid", null, 400);
    }

    try {
        $exists = $pdo->prepare("SELECT id FROM tugas WHERE id = ?");
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            sendResponse("error", "Tugas tidak ditemukan", null, 404);
        }
        $stmt = $pdo->prepare("UPDATE tugas SET status = ? WHERE id = ?");
        $stmt->execute([$status, $id]);
        sendResponse("success", "Status tugas berhasil diperbarui");
    } catch (PDOException $e) {
        error_log("Failed to update tugas status: " . $e->getMessage());
        sendResponse("error", "Gagal memperbarui status", null, 500);
    }
}

if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = requestId($_GET['id'] ?? $input['id'] ?? null, "ID tugas", true);

    try {
        $stmt = $pdo->prepare("DELETE FROM tugas WHERE id = ?");
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            sendResponse("error", "Tugas tidak ditemukan", null, 404);
        }
        sendResponse("success", "Tugas berhasil dihapus");
    } catch (PDOException $e) {
        error_log("Failed to delete tugas: " . $e->getMessage());
        sendResponse("error", "Gagal menghapus tugas", null, 500);
    }
}

sendResponse("error", "Metode HTTP tidak didukung", null, 405);
?>
