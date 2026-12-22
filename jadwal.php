<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

function parseJadwalTime($value) {
    if (!preg_match('/^(\d{1,2})[.:](\d{2})-(\d{1,2})[.:](\d{2})$/', $value, $matches)) {
        return null;
    }

    $startHour = (int)$matches[1];
    $startMinute = (int)$matches[2];
    $endHour = (int)$matches[3];
    $endMinute = (int)$matches[4];
    if ($startHour > 23 || $endHour > 23 || $startMinute > 59 || $endMinute > 59) {
        return null;
    }

    $start = $startHour * 60 + $startMinute;
    $end = $endHour * 60 + $endMinute;
    if ($start >= $end) return null;

    return [
        "start" => $start,
        "end" => $end,
        "value" => sprintf("%02d.%02d-%02d.%02d", $startHour, $startMinute, $endHour, $endMinute)
    ];
}

if ($method === 'GET') {
    try {
        $q       = requestText($_GET['q'] ?? '', "Kata pencarian");
        $mk      = requestText($_GET['mk'] ?? '', "Kode mata kuliah");
        $tanggal = requestText($_GET['tanggal'] ?? '', "Tanggal");
        if (textLength($mk) > 20) {
            sendResponse("error", "Kode mata kuliah maksimal 20 karakter", null, 400);
        }
        if ($tanggal !== '' && !isValidDate($tanggal)) {
            sendResponse("error", "Format tanggal harus YYYY-MM-DD dan tanggal harus valid", null, 400);
        }

        $sql = "SELECT j.id, j.mk, COALESCE(NULLIF(j.nama_mk, ''), m.nama) AS mk_nama, j.topik, j.tanggal, j.waktu, j.created_at
                FROM jadwal j
                LEFT JOIN mata_kuliah m ON j.mk = m.kode
                WHERE 1=1";
        $params = [];

        if ($q !== '') {
            $like = '%' . $q . '%';
            $sql .= " AND (j.topik LIKE ? OR j.mk LIKE ? OR COALESCE(NULLIF(j.nama_mk, ''), m.nama, '') LIKE ? OR j.waktu LIKE ? OR CAST(j.tanggal AS CHAR) LIKE ? OR DATE_FORMAT(j.tanggal, '%W %e %M %Y') LIKE ?)";
            array_push($params, $like, $like, $like, $like, $like, $like);
        }
        if ($mk !== '') {
            $sql .= " AND j.mk = ?";
            $params[] = $mk;
        }
        if ($tanggal !== '') {
            $sql .= " AND j.tanggal = ?";
            $params[] = $tanggal;
        }

        $sql .= " ORDER BY j.tanggal ASC, j.waktu ASC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();
        sendResponse("success", "Data jadwal berhasil dimuat", $rows);
    } catch (PDOException $e) {
        error_log("Failed to load jadwal: " . $e->getMessage());
        sendResponse("error", "Gagal memuat jadwal", null, 500);
    }
}

if ($method === 'POST') {
    $input   = getJsonInput();
    $id      = requestId($input['id'] ?? null, "ID jadwal");
    $mk      = requestText($input['mk'] ?? '', "Kode mata kuliah");
    $namaMk  = preg_replace('/\s+/', ' ', requestText($input['nama_mk'] ?? '', "Nama mata kuliah"));
    $topik   = preg_replace('/\s+/', ' ', requestText($input['topik'] ?? '', "Topik jadwal"));
    $tanggal = requestText($input['tanggal'] ?? '', "Tanggal");
    $waktuInput = preg_replace('/\s+/', '', requestText($input['waktu'] ?? '', "Waktu"));
    $parsedTime = parseJadwalTime($waktuInput);

    if ($namaMk === '') return sendResponse("error", "Nama mata kuliah wajib diisi", null, 400);
    if (textLength($namaMk) > 100) return sendResponse("error", "Nama mata kuliah maksimal 100 karakter", null, 400);
    if ($mk === '') return sendResponse("error", "Kode mata kuliah wajib diisi", null, 400);
    if (textLength($mk) > 20) return sendResponse("error", "Kode maksimal 20 karakter", null, 400);
    if ($topik === '') return sendResponse("error", "Topik jadwal wajib diisi", null, 400);
    if (textLength($topik) > 100) return sendResponse("error", "Topik jadwal maksimal 100 karakter", null, 400);
    if ($tanggal === '' || !isValidDate($tanggal)) return sendResponse("error", "Tanggal harus valid dengan format YYYY-MM-DD", null, 400);
    if (!$parsedTime) return sendResponse("error", "Waktu harus valid dan selesai setelah waktu mulai", null, 400);
    $waktu = $parsedTime["value"];

    try {
        if ($id) {
            $exists = $pdo->prepare("SELECT id FROM jadwal WHERE id = ?");
            $exists->execute([$id]);
            if (!$exists->fetch()) {
                sendResponse("error", "Jadwal tidak ditemukan", null, 404);
            }
        }

        $existing = $pdo->prepare("SELECT id, waktu FROM jadwal WHERE tanggal = ? AND id != ?");
        $existing->execute([$tanggal, $id ?? 0]);
        foreach ($existing->fetchAll() as $row) {
            $existingTime = parseJadwalTime($row['waktu']);
            if ($existingTime
                && $parsedTime["start"] < $existingTime["end"]
                && $existingTime["start"] < $parsedTime["end"]) {
                sendResponse("error", "Waktu jadwal bentrok dengan jadwal lain pada tanggal tersebut", null, 409);
            }
        }

        if ($id) {
            $stmt = $pdo->prepare("UPDATE jadwal SET mk = ?, nama_mk = ?, topik = ?, tanggal = ?, waktu = ? WHERE id = ?");
            $stmt->execute([$mk, $namaMk, $topik, $tanggal, $waktu, $id]);
            sendResponse("success", "Jadwal berhasil diperbarui");
        } else {
            $stmt = $pdo->prepare("INSERT INTO jadwal (mk, nama_mk, topik, tanggal, waktu) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$mk, $namaMk, $topik, $tanggal, $waktu]);
            $newId = $pdo->lastInsertId();
            sendResponse("success", "Jadwal berhasil ditambahkan", ["id" => (int)$newId], 201);
        }
    } catch (PDOException $e) {
        error_log("Failed to save jadwal: " . $e->getMessage());
        sendResponse("error", "Gagal menyimpan jadwal", null, 500);
    }
}

if ($method === 'DELETE') {
    $input = getJsonInput();
    $id = requestId($_GET['id'] ?? $input['id'] ?? null, "ID jadwal", true);

    try {
        $stmt = $pdo->prepare("DELETE FROM jadwal WHERE id = ?");
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            sendResponse("error", "Jadwal tidak ditemukan", null, 404);
        }
        sendResponse("success", "Jadwal berhasil dihapus");
    } catch (PDOException $e) {
        error_log("Failed to delete jadwal: " . $e->getMessage());
        sendResponse("error", "Gagal menghapus jadwal", null, 500);
    }
}

sendResponse("error", "Metode HTTP tidak didukung", null, 405);
?>
