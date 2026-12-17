# Database MNN

## Instalasi Supabase baru

1. Buka **SQL Editor** pada project Supabase.
2. Jalankan seluruh isi [`schema.sql`](schema.sql) sebagai role `postgres`.
3. Schema lengkap ini sudah mencakup admin, produk, berita, pengajuan UMKM, fungsi review, pembatas pengiriman, RLS, bucket publik `mnn-products`, dan bucket privat `mnn-submissions`.

File dapat dijalankan kembali tanpa menghapus data. Tabel dan indeks yang sudah ada dipertahankan; policy bernama `mnn_*`, fungsi review, serta konfigurasi kedua bucket diperbarui. Ini bukan mekanisme untuk mengubah kolom dari versi schema lain: perubahan struktur selanjutnya tetap memerlukan migrasi.

## Database katalog yang sudah terpasang

Jika tabel `mnn_admins`, `mnn_products`, dan `mnn_news` dari schema awal sudah tersedia, jalankan hanya [`migrations/002_product_submissions.sql`](migrations/002_product_submissions.sql). Migrasi ini menambahkan fitur pengajuan dan review tanpa menghapus produk atau berita yang sudah ada. Tidak perlu menjalankan migrasi ini lagi setelah memasang schema lengkap.

## Menambahkan admin pertama

Buat akun dengan email dan password melalui **Authentication → Users → Add user**. Setelah akun tersedia, jalankan query berikut di SQL Editor, dengan mengganti email contoh:

```sql
insert into public.mnn_admins (user_id)
select id from auth.users where lower(email) = lower('admin@domain-anda.id')
on conflict (user_id) do nothing;

-- Pastikan akun muncul pada hasil query ini.
select users.id, users.email
from public.mnn_admins as admins
join auth.users as users on users.id = admins.user_id
where lower(users.email) = lower('admin@domain-anda.id');
```

Akun yang hanya ada di Authentication belum memiliki akses dasbor sebelum tercatat di `mnn_admins`. Schema tidak membuat akun atau menyimpan password admin.

## Environment aplikasi

Salin [`.env.example`](../.env.example) menjadi `.env.local` untuk pengembangan. Untuk deployment, isi variabel pada pengaturan environment penyedia hosting:

| Variabel | Kegunaan |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key project |
| `SUPABASE_SERVICE_ROLE_KEY` | Key server untuk menerima pengajuan dan mengelola foto privat |
| `LOCAL_DEMO` | Tetap `false` untuk memakai Supabase; `true` hanya untuk demo development lokal |

Untuk demo lokal, isi juga `LOCAL_ADMIN_EMAIL` dan `LOCAL_ADMIN_PASSWORD`. Kredensial demo hanya berlaku saat `next dev`, tidak menjadi akun Supabase, dan tidak dipakai saat production.

`.gitignore` mengecualikan file environment, key privat, `.local/`, database lokal, log, serta hasil build/test. `.env.example` yang kosong dan seluruh file schema/migrasi SQL tetap disertakan dalam Git.

## Perilaku akses

- Publik hanya membaca produk dan berita berstatus `published`.
- Pengajuan diterima melalui API server; publik tidak diberi akses langsung ke tabel pengajuan.
- Admin membaca antrean review melalui RLS. Fungsi review memeriksa keanggotaan `mnn_admins` sebelum memproses data.
- Persetujuan membuat produk `draft`. Admin tetap menyunting dan memublikasikan produk secara terpisah.
- Foto pengajuan berada dalam bucket privat; aplikasi memeriksa akses admin sebelum menyajikannya.

Referensi implementasi: [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security), [akses fungsi database](https://supabase.com/docs/guides/database/functions), dan [akses Storage](https://supabase.com/docs/guides/storage/security/access-control). Detail alur aplikasi tersedia di [panduan pengajuan produk](../docs/product-submissions.md).
