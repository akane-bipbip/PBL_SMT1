CREATE DATABASE IF NOT EXISTS `scholar_planner` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `scholar_planner`;

CREATE TABLE IF NOT EXISTS `mata_kuliah` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `kode` VARCHAR(10) NOT NULL UNIQUE,
  `nama` VARCHAR(100) NOT NULL,
  `sks` INT NOT NULL DEFAULT 3,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tugas` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `judul` VARCHAR(100) NOT NULL,
  `catatan` TEXT DEFAULT NULL,
  `mk` VARCHAR(10) NOT NULL,
  `mulai` DATE NOT NULL,
  `deadline` DATE NOT NULL,
  `prioritas` ENUM('Tinggi', 'Sedang', 'Rendah') NOT NULL DEFAULT 'Sedang',
  `status` ENUM('Belum Mulai', 'Dikerjakan', 'Selesai') NOT NULL DEFAULT 'Belum Mulai',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_tugas_status_deadline` (`status`, `deadline`),
  KEY `idx_tugas_mk_deadline` (`mk`, `deadline`),
  CONSTRAINT `fk_tugas_mk` FOREIGN KEY (`mk`) REFERENCES `mata_kuliah` (`kode`) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `jadwal` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `mk` VARCHAR(20) NOT NULL,
  `nama_mk` VARCHAR(100) DEFAULT NULL,
  `topik` VARCHAR(100) NOT NULL,
  `tanggal` DATE NOT NULL,
  `waktu` VARCHAR(20) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_jadwal_tanggal_waktu` (`tanggal`, `waktu`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `mata_kuliah` (`kode`, `nama`, `sks`) VALUES
('IF101', 'Dasar Pemrograman', 3),
('IF102', 'Sistem Komputer', 3),
('IF103', 'Pendidikan Pancasila', 2),
('IF104', 'Matematika', 2),
('IF105', 'Dasar Pemrograman Web', 3),
('IF106', 'Proyek Perangkat Lunak', 3),
('IF107', 'Pengantar Teknologi Informasi', 2)
ON DUPLICATE KEY UPDATE `kode`=`kode`;

INSERT INTO `tugas` (`judul`, `catatan`, `mk`, `mulai`, `deadline`, `prioritas`, `status`)
SELECT 'Tugas P3', 'Kerjakan Modul', 'IF101', DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'Tinggi', 'Dikerjakan'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `tugas` WHERE `judul` = 'Tugas P3' AND `mk` = 'IF101');
INSERT INTO `tugas` (`judul`, `catatan`, `mk`, `mulai`, `deadline`, `prioritas`, `status`)
SELECT 'Tugas P6', 'Kerjakan Modul', 'IF102', DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'Tinggi', 'Belum Mulai'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `tugas` WHERE `judul` = 'Tugas P6' AND `mk` = 'IF102');
INSERT INTO `tugas` (`judul`, `catatan`, `mk`, `mulai`, `deadline`, `prioritas`, `status`)
SELECT 'Tugas Refleksi', 'Analisis Artikel', 'IF103', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'Sedang', 'Selesai'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `tugas` WHERE `judul` = 'Tugas Refleksi' AND `mk` = 'IF103');
INSERT INTO `tugas` (`judul`, `catatan`, `mk`, `mulai`, `deadline`, `prioritas`, `status`)
SELECT 'Tugas Himpunan', 'Selesaikan Tugas', 'IF104', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'Rendah', 'Selesai'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `tugas` WHERE `judul` = 'Tugas Himpunan' AND `mk` = 'IF104');

INSERT INTO `jadwal` (`mk`, `topik`, `tanggal`, `waktu`)
SELECT 'IF103', 'Dasar Pancasila', CURDATE(), '08.00-12.00'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `jadwal` WHERE `mk` = 'IF103' AND `topik` = 'Dasar Pancasila');
INSERT INTO `jadwal` (`mk`, `topik`, `tanggal`, `waktu`)
SELECT 'IF104', 'Himpunan', CURDATE(), '13.00-16.30'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `jadwal` WHERE `mk` = 'IF104' AND `topik` = 'Himpunan');
INSERT INTO `jadwal` (`mk`, `topik`, `tanggal`, `waktu`)
SELECT 'IF101', 'Perulangan', DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08.00-10.00'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `jadwal` WHERE `mk` = 'IF101' AND `topik` = 'Perulangan');
INSERT INTO `jadwal` (`mk`, `topik`, `tanggal`, `waktu`)
SELECT 'IF102', 'Memori Komputer', DATE_ADD(CURDATE(), INTERVAL 2 DAY), '10.15-12.15'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `jadwal` WHERE `mk` = 'IF102' AND `topik` = 'Memori Komputer');
INSERT INTO `jadwal` (`mk`, `topik`, `tanggal`, `waktu`)
SELECT 'IF105', 'HTML', DATE_ADD(CURDATE(), INTERVAL 3 DAY), '10.15-12.15'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `jadwal` WHERE `mk` = 'IF105' AND `topik` = 'HTML');
