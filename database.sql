CREATE DATABASE IF NOT EXISTS `scholar_planner` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `scholar_planner`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  CONSTRAINT `fk_tugas_mk` FOREIGN KEY (`mk`) REFERENCES `mata_kuliah` (`kode`) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `jadwal` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `mk` VARCHAR(10) NOT NULL,
  `topik` VARCHAR(100) NOT NULL,
  `tanggal` DATE NOT NULL,
  `waktu` VARCHAR(20) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_jadwal_mk` FOREIGN KEY (`mk`) REFERENCES `mata_kuliah` (`kode`) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `users` (`id`, `name`, `email`, `username`, `password`) VALUES
(1, 'Grace Desika', 'grace@example.com', 'grace', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
(2, 'Sara Ayu Stefanie', 'sara@example.com', 'sara', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
(3, 'Administrator', 'admin@example.com', 'admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi')
ON DUPLICATE KEY UPDATE `id`=`id`;

INSERT INTO `mata_kuliah` (`kode`, `nama`, `sks`) VALUES
('IF101', 'Dasar Pemrograman', 3),
('IF102', 'Sistem Komputer', 3),
('IF103', 'Pendidikan Pancasila', 2),
('IF104', 'Matematika', 2),
('IF105', 'Dasar Pemrograman Web', 3),
('IF106', 'Proyek Perangkat Lunak', 3),
('IF107', 'Pengantar Teknologi Informasi', 2)
ON DUPLICATE KEY UPDATE `kode`=`kode`;

INSERT INTO `tugas` (`judul`, `catatan`, `mk`, `mulai`, `deadline`, `prioritas`, `status`) VALUES
('Tugas P3', 'Kerjakan Modul', 'IF101', CURDATE() - INTERVAL 2 DAY, CURDATE() + INTERVAL 2 DAY, 'Tinggi', 'Dikerjakan'),
('Tugas P6', 'Kerjakan Modul', 'IF102', CURDATE() - INTERVAL 2 DAY, CURDATE() + INTERVAL 2 DAY, 'Tinggi', 'Belum Mulai'),
('Tugas Refleksi', 'Analisis Artikel', 'IF103', CURDATE(), CURDATE() + INTERVAL 3 DAY, 'Sedang', 'Selesai'),
('Tugas Himpunan', 'Selesaikan Tugas', 'IF104', CURDATE(), CURDATE() + INTERVAL 3 DAY, 'Rendah', 'Selesai');

INSERT INTO `jadwal` (`mk`, `topik`, `tanggal`, `waktu`) VALUES
('IF103', 'Dasar Pancasila', CURDATE(), '08.00-12.00'),
('IF104', 'Himpunan', CURDATE(), '13.00-16.30'),
('IF101', 'Perulangan', CURDATE() + INTERVAL 1 DAY, '08.00-10.00'),
('IF102', 'Memori Komputer', CURDATE() + INTERVAL 2 DAY, '10.15-12.15'),
('IF105', 'HTML', CURDATE() + INTERVAL 3 DAY, '10.15-12.15');
