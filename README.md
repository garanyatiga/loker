# Loker remote aman

Kumpulan lowongan kerja remote yang bisa dilamar dari Indonesia, fokus ke posisi non-IT dan ramah pemula. Setiap lowongan ditautkan ke halaman aslinya.

## Cara kerja

- `scripts/update.mjs` mengambil lowongan dari Jobicy, Remote OK, RemoteJobs.org, dan halaman karier resmi perusahaan (daftarnya di `scripts/companies.json`), lalu menyaring yang terbuka untuk Indonesia, APAC, Asia, atau seluruh dunia.
- GitHub Actions menjalankannya tiap Senin pagi dan menyimpan hasilnya ke `data/jobs.json`.
- `index.html` menampilkan isi `data/jobs.json` lewat GitHub Pages.

Kalau hasil pengambilan terlalu sedikit (misalnya ada sumber yang sedang error), data lama tidak ditimpa.

## Update manual

Tab **Actions** → **Update lowongan mingguan** → **Run workflow**.

## Tambah perusahaan

Tambahkan baris baru di `scripts/companies.json` sesuai sistem rekrutmennya (Greenhouse, Lever, atau Ashby).

## Sumber data

Data dari [Jobicy](https://jobicy.com), [Remote OK](https://remoteok.com), [RemoteJobs.org](https://remotejobs.org), dan halaman karier resmi perusahaan. Situs ini hanya mengumpulkan info, bukan perekrut.
