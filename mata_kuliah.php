<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $q = requestText($_GET['q'] ?? '', "Kata pencarian");
        if ($q !== '') {
            $like = '%' . $q . '%';
            $stmt = $pdo->prepare("SELECT id, kode, nama, CAST(sks AS UNSIGNED) AS sks, created_at FROM mata_kuliah WHERE kode LIKE ? OR nama LIKE ? OR CAST(sks AS CHAR) LIKE ? ORDER BY kode ASC");
            $stmt->execute([$like, $like, $like]);
        } else {
            $stmt = $pdo->query("SELECT id, kode, nama, CAST(sks AS UNSIGNED) AS sks, created_at FROM mata_kuliah ORDER BY kode ASC");
        }
        $rows = $stmt->fetchAll();
        sendResponse("success", "Data mata kuliah berhasil dimuat", $rows);
    } catch (PDOException $e) {
        error_log("Failed to load mata kuliah: " . $e->getMessage());
        sendResponse("error", "Gagal memuat mata kuliah", null, 500);
    }
}

if ($method === 'POST') {
    $input = getJsonInput();
    $id    = requestId($input['id'] ?? null, "ID mata kuliah");
    $kode  = strtoupper(requestText($input['kode'] ?? '', "Kode mata kuliah"));
    $nama  = preg_replace('/\s+/', ' ', requestText($input['nama'] ?? '', "Nama mata kuliah"));
    $sksValue = requestText($input['sks'] ?? 3, "SKS");
    $sks = filter_var($sksValue, FILTER_VALIDATE_INT);

    if ($kode === '' || $nama === '') {
        sendResponse("error", "Kode dan nama mata kuliah wajib diisi", null, 400);
    }
    if (textLength($kode) > 10) {
        sendResponse("error", "Kode mata kuliah maksimal 10 karakter", null, 400);
    }
    if (textLength($nama) > 100) {
        sendResponse("error", "Nama mata kuliah maksimal 100 karakter", null, 400);
    }
    if ($sks === false || $sks < 1 || $sks > 6) {
        sendResponse("error", "SKS harus angka 1 sampai 6", null, 400);
    }

    try {
        if ($id) {
            $check = $pdo->prepare("SELECT id FROM mata_kuliah WHERE kode = ? AND id != ?");
            $check->execute([$kode, $id]);
            if ($check->fetch()) {
                sendResponse("error", "Kode {$kode} sudah digunakan oleh mata kuliah lain", null, 409);
            }

            $oldStmt = $pdo->prepare("SELECT kode FROM mata_kuliah WHERE id = ?");
            $oldStmt->execute([$id]);
            $oldRow = $oldStmt->fetch();
            if (!$oldRow) {
                sendResponse("error", "Mata kuliah tidak ditemukan", null, 404);
            }

            $pdo->beginTransaction();
            $stmt = $pdo->prepare("UPDATE mata_kuliah SET kode = ?, nama = ?, sks = ? WHERE id = ?");
            $stmt->execute([$kode, $nama, $sks, $id]);

            if ($oldRow && $oldRow['kode'] !== $kode) {
                $updJadwal = $pdo->prepare("UPDATE jadwal SET mk = ? WHERE mk = ?");
                $updJadwal->execute([$kode, $oldRow['kode']]);
            }
            $pdo->commit();

            sendResponse("success", "Mata kuliah berhasil diperbarui");
        } else {
            // Cek duplikasi kode
            $check = $pdo->prepare("SELECT id FROM mata_kuliah WHERE kode = ?");
            $check->execute([$kode]);
            if ($check->fetch()) {
                sendResponse("error", "Kode {$kode} sudah terdaftar", null, 409);
            }

            $stmt = $pdo->prepare("INSERT INTO mata_kuliah (kode, nama, sks) VALUES (?, ?, ?)");
            $stmt->execute([$kode, $nama, $sks]);
            $newId = $pdo->lastInsertId();
            sendResponse("success", "Mata kuliah berhasil ditambahkan", ["id" => (int)$newId], 201);
        }
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        error_log("Failed to save mata kuliah: " . $e->getMessage());
        sendResponse("error", "Gagal menyimpan mata kuliah", null, 500);
    }
}

if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = requestId($_GET['id'] ?? $input['id'] ?? null, "ID mata kuliah", true);

    try {
        $oldStmt = $pdo->prepare("SELECT kode FROM mata_kuliah WHERE id = ?");
        $oldStmt->execute([$id]);
        $oldRow = $oldStmt->fetch();
        if (!$oldRow) {
            sendResponse("error", "Mata kuliah tidak ditemukan", null, 404);
        }

        $pdo->beginTransaction();
        $stmt = $pdo->prepare("DELETE FROM mata_kuliah WHERE id = ?");
        $stmt->execute([$id]);

        $delJadwal = $pdo->prepare("DELETE FROM jadwal WHERE mk = ?");
        $delJadwal->execute([$oldRow['kode']]);
        $pdo->commit();

        sendResponse("success", "Mata kuliah dan data terkait berhasil dihapus");
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        error_log("Failed to delete mata kuliah: " . $e->getMessage());
        sendResponse("error", "Gagal menghapus mata kuliah", null, 500);
    }
}

sendResponse("error", "Metode HTTP tidak didukung", null, 405);
?>
