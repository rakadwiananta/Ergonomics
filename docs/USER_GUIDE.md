# Panduan Pengguna - Ergonomic Posture Monitor

## Ikhtisar

Ergonomic Posture Monitor adalah aplikasi yang menggunakan AI untuk memantau postur tubuh Anda secara real-time dan memberikan peringatan untuk mencegah masalah ergonomis seperti nyeri leher, punggung, dan bahu.

## Fitur Utama

- 📹 **Monitoring Real-time**: Analisis postur menggunakan kamera
- 🔔 **Peringatan Otomatis**: Notifikasi saat postur buruk terdeteksi
- 📊 **Analisis Statistik**: Laporan detail tentang postur Anda
- ⚙️ **Pengaturan Fleksibel**: Kustomisasi sesuai kebutuhan
- 📱 **Responsif**: Bekerja di desktop dan mobile

## Memulai

### Persyaratan Sistem

- **Browser**: Chrome, Firefox, Safari, atau Edge terbaru
- **Kamera**: Webcam atau kamera built-in
- **Koneksi Internet**: Untuk komunikasi dengan server
- **Izin**: Akses kamera dan notifikasi

### Instalasi

1. **Clone Repository**
   ```bash
   git clone https://github.com/rakadwiananta/Ergonomics.git
   cd ergonomic-monitoring
   ```

2. **Setup Backend**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # Linux/Mac
   # atau
   venv\Scripts\activate     # Windows
   pip install -r requirements.txt
   ```

3. **Setup Frontend**
   ```bash
   cd frontend
   npm install
   ```

4. **Jalankan Aplikasi**
   ```bash
   # Terminal 1 - Backend
   cd backend
   uvicorn main:app --reload
   
   # Terminal 2 - Frontend
   cd frontend
   npm start
   ```

5. **Buka Browser**
   - Buka `http://localhost:3000`
   - Izinkan akses kamera saat diminta

## Menggunakan Aplikasi

### 1. Dashboard Utama

Dashboard menampilkan:
- **Status Postur Saat Ini**: Indikator visual postur (Baik/Cukup/Buruk)
- **Peringatan**: Daftar masalah postur yang terdeteksi
- **Video Stream**: Tampilan kamera dengan analisis real-time
- **Statistik Cepat**: Ringkasan sesi saat ini

### 2. Tab Monitor

**Fitur:**
- 📹 **Video Stream**: Tampilan kamera dengan landmark tubuh
- 🎯 **Status Real-time**: Indikator postur yang berubah sesuai posisi
- ⚠️ **Peringatan Visual**: Highlight area yang bermasalah
- 📊 **Grafik Sudut**: Visualisasi sudut leher, punggung, dan bahu

**Cara Penggunaan:**
1. Pastikan Anda berada di depan kamera
2. Duduk dengan posisi yang nyaman
3. Aplikasi akan mulai menganalisis postur Anda
4. Perhatikan peringatan yang muncul

### 3. Tab Analytics

**Fitur:**
- 📈 **Skor Postur**: Skor keseluruhan postur Anda (0-100)
- 📊 **Distribusi Postur**: Persentase postur baik/cukup/buruk
- 📉 **Tren Peringatan**: Grafik peringatan dari waktu ke waktu
- 💡 **Rekomendasi**: Saran perbaikan postur

**Cara Membaca:**
- **Skor 80-100**: Postur sangat baik
- **Skor 60-79**: Postur cukup, perlu perbaikan
- **Skor 0-59**: Postur buruk, perlu perhatian serius

### 4. Tab Settings

**Pengaturan Deteksi Postur:**
- **Batas Sudut Leher**: Sensitivitas deteksi posisi leher
- **Batas Sudut Punggung**: Sensitivitas deteksi posisi punggung
- **Batas Sudut Bahu**: Sensitivitas deteksi posisi bahu

**Pengaturan Peringatan:**
- **Aktifkan Peringatan**: On/off sistem peringatan
- **Interval Peringatan**: Frekuensi peringatan (15-60 menit)
- **Suara Peringatan**: On/off suara notifikasi
- **Getaran**: On/off getaran (jika tersedia)

**Pengaturan Auto Pause:**
- **Auto Pause**: Otomatis berhenti saat tidak terdeteksi
- **Waktu Tunggu**: Durasi sebelum auto pause (1-10 menit)

**Pengaturan Tampilan:**
- **Landmark Tubuh**: Tampilkan titik-titik tubuh
- **Sudut Postur**: Tampilkan sudut-sudut postur
- **Peringatan Visual**: Tampilkan peringatan di video

**Pengaturan Privasi:**
- **Simpan Data Lokal**: Simpan data di browser
- **Bagikan Analitik**: Kirim data anonim untuk perbaikan

## Tips Penggunaan

### Postur yang Benar

**Posisi Duduk:**
- Duduk tegak dengan punggung lurus
- Kaki rata di lantai
- Lutut sejajar dengan pinggul
- Bahu rileks, tidak tegang

**Posisi Leher:**
- Kepala tegak, tidak menunduk
- Layar setinggi mata
- Jarak layar 50-70 cm dari mata

**Posisi Tangan:**
- Lengan membentuk sudut 90 derajat
- Pergelangan tangan lurus
- Keyboard dan mouse mudah dijangkau

### Mengurangi Risiko

1. **Istirahat Reguler**
   - Berdiri setiap 30 menit
   - Peregangan leher dan bahu
   - Jalan-jalan sebentar

2. **Ergonomi Workstation**
   - Kursi yang mendukung punggung
   - Meja setinggi siku
   - Monitor setinggi mata

3. **Latihan Rutin**
   - Peregangan leher
   - Latihan bahu
   - Yoga atau pilates

## Troubleshooting

### Masalah Kamera

**Kamera tidak terdeteksi:**
1. Periksa izin kamera di browser
2. Pastikan tidak ada aplikasi lain menggunakan kamera
3. Restart browser
4. Periksa driver kamera

**Kualitas video buruk:**
1. Bersihkan lensa kamera
2. Perbaiki pencahayaan
3. Tutup aplikasi yang menggunakan banyak bandwidth

### Masalah Koneksi

**WebSocket terputus:**
1. Periksa koneksi internet
2. Restart aplikasi
3. Periksa firewall

**API tidak merespons:**
1. Pastikan backend berjalan
2. Periksa port 8000 tidak diblokir
3. Restart server

### Masalah Performa

**Aplikasi lambat:**
1. Tutup tab browser lain
2. Restart browser
3. Periksa penggunaan CPU/memory

**Deteksi tidak akurat:**
1. Perbaiki pencahayaan
2. Pastikan seluruh tubuh terlihat
3. Sesuaikan pengaturan sensitivitas

## Keamanan dan Privasi

### Data yang Disimpan

**Data Lokal (Browser):**
- Pengaturan aplikasi
- Statistik sesi
- Riwayat peringatan

**Data Server (Opsional):**
- Data analitik anonim
- Log error untuk debugging

### Kontrol Privasi

- **Simpan Data Lokal**: Data hanya disimpan di browser Anda
- **Bagikan Analitik**: Kirim data anonim untuk perbaikan aplikasi
- **Hapus Data**: Hapus semua data dari browser settings

### Keamanan

- Tidak ada data pribadi yang dikirim ke server
- Koneksi menggunakan HTTPS/WSS
- Data tidak dibagikan dengan pihak ketiga

## Dukungan

### Bantuan

Jika mengalami masalah:
1. Periksa bagian troubleshooting
2. Baca dokumentasi di `docs/`
3. Buat issue di GitHub repository

### Kontak

- **GitHub**: [Repository Issues](https://github.com/rakadwiananta/Ergonomics/issues)
- **Email**: [Email Support]

### Feedback

Kami menghargai feedback Anda:
- Saran fitur baru
- Laporan bug
- Ulasan pengalaman

## Versi

**Versi Saat Ini**: 1.0.0
**Tanggal Rilis**: Januari 2024

## Lisensi

Proyek ini dilisensikan di bawah MIT License. Lihat file LICENSE untuk detail lebih lanjut.
