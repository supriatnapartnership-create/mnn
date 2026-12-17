# Pendaftaran dan review produk UMKM

## Alur

1. Pengunjung membuka `/daftarkan-produk`, mengisi data usaha dan produk, mengunggah 1–4 foto, lalu menyetujui pengiriman data.
2. Pratinjau kartu katalog mengikuti nama, kategori, foto, harga, dan izin menampilkan produsen.
3. Pengajuan disimpan sebagai `pending`. Data kontak dan foto pengajuan hanya dapat dibaca admin, bukan katalog publik.
4. Admin membuka `/admin/review-produk`. Menu ini berada di atas **Daftar Produk**. Tersedia antrean menunggu review serta riwayat disetujui dan ditolak.
5. Persetujuan menyalin foto ke penyimpanan katalog dan membuat tepat satu produk `draft`. Pembuatan draft dan perubahan status review dilakukan dalam satu transaksi database. Persetujuan berulang tidak membuat produk ganda atau menimpa hasil suntingan admin.
6. Admin menyunting draft melalui editor produk yang sudah ada. Hanya status `published` yang membuat produk tampil di katalog publik.
7. Penolakan membutuhkan catatan minimal 10 karakter dan tidak membuat produk katalog.

Tidak ada akun UMKM baru atau pengiriman email/WhatsApp otomatis. Pengiriman formulir menyimpan data untuk ditinjau admin. Kontak pengaju terpisah dari nomor komersial MNN pada katalog.

## Development lokal

Dengan konfigurasi `LOCAL_DEMO=true` yang sudah ada, tabel pengajuan dan pembatas pengiriman dibuat otomatis di `.local/mnn-catalog.sqlite`. Foto pengajuan disimpan di `.local/submissions/<id>/`, di luar `public`, dan hanya dilayani melalui route yang memeriksa akses admin. Foto baru disalin ke `.local/uploads` ketika disetujui.

Bagian **Sebaran per kategori** dan **Publikasi Berita & Wawasan** telah dihapus dari overview dashboard. Kartu ringkasan di atasnya tetap tersedia.

## Supabase / produksi

Untuk instalasi baru, jalankan seluruh `supabase/schema.sql`, yang sudah mencakup katalog dan fitur pengajuan. Untuk database yang sudah memakai schema katalog awal, jalankan hanya `supabase/migrations/002_product_submissions.sql`. Keduanya menyediakan tabel pengajuan dengan RLS, fungsi review atomik khusus admin, pembatas pengiriman, dan bucket privat `mnn-submissions`. Petunjuk pemasangan dan penambahan admin tersedia di [panduan database](../supabase/README.md).

Gunakan `.env.example` sebagai template. Tambahkan `SUPABASE_SERVICE_ROLE_KEY` pada environment **server** deployment. Jangan memakai awalan `NEXT_PUBLIC_` untuk key ini. URL dan publishable key tetap memakai konfigurasi Supabase yang sudah ada. Service-role client hanya digunakan di modul server untuk penerimaan pengajuan dan penyimpanan foto privat; pembacaan/review admin tetap memeriksa keanggotaan admin.

Untuk instalasi di belakang reverse proxy, proxy harus memasok `Host`/`Origin` yang konsisten dan menimpa `X-Forwarded-For` dari klien. Batas pengiriman per jam disimpan di database, bukan hanya memori proses: delapan permintaan per alamat IP dan tiga pengajuan valid per nomor kontak. Setiap file dibatasi 2 MB dan dikodekan ulang menjadi WebP setelah format serta ukuran piksel diperiksa.

Migrasi Supabase disiapkan tetapi belum dijalankan pada database produksi dari workspace ini. Tidak ada deployment dilakukan.

## Verifikasi

- `npm test`: sepuluh tes, termasuk validasi pengajuan, foto privat, rollback, penolakan, persetujuan idempoten, draft tidak publik, dan publikasi eksplisit.
- Uji browser: pengisian formulir, unggahan foto, pratinjau langsung, dan konfirmasi dengan nomor pengajuan.
- `node scripts/verify-submissions.mjs`: menjalankan jalur HTTP lokal yang sebenarnya, termasuk login admin, review, persetujuan, editor produk, publish, penolakan, perlindungan foto, dan penghapusan bagian overview. Membutuhkan satu pengajuan fixture dari UI dengan nama penanggung jawab `Pengujian Internal MNN` dan judul `[UJI] Produk Review MNN`. Fixture dan sesi verifikasi dihapus setelah pemeriksaan.
