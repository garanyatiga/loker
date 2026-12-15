# Loker remote aman

Kumpulan lowongan kerja remote yang bisa dilamar dari Indonesia, fokus ke posisi non-IT dan ramah pemula. Setiap lowongan ditautkan ke halaman aslinya.

## Cara kerja

- `scripts/update.mjs` mengambil lowongan dari Jobicy, Remote OK, RemoteJobs.org, Himalayas, Remotive, Working Nomads, We Work Remotely, dan halaman karier resmi perusahaan (daftarnya di `scripts/companies.json`), lalu menyaring yang terbuka untuk Indonesia, APAC, Asia, atau seluruh dunia.
- GitHub Actions menjalankannya tiap Senin pagi dan menyimpan hasilnya ke `data/jobs.json`.
- `index.html` menampilkan isi `data/jobs.json` lewat GitHub Pages.

Kalau hasil pengambilan terlalu sedikit (misalnya ada sumber yang sedang error), data lama tidak ditimpa.

## Update manual

Tab **Actions** → **Update lowongan mingguan** → **Run workflow**.

## Tambah perusahaan

Tambahkan baris baru di `scripts/companies.json` sesuai sistem rekrutmennya (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, atau Recruitee).

## Sumber data

Data dari [Jobicy](https://jobicy.com), [Remote OK](https://remoteok.com), [RemoteJobs.org](https://remotejobs.org), [Himalayas](https://himalayas.app), [Remotive](https://remotive.com), [Working Nomads](https://www.workingnomads.com), [We Work Remotely](https://weworkremotely.com), dan halaman karier resmi perusahaan. Situs ini hanya mengumpulkan info, bukan perekrut.

Catatan aturan sumber: Remotive hanya boleh diambil maks 4x sehari (skrip ini cuma 1x seminggu). Himalayas dan Remotive minta sumbernya disebut dan lowongannya tidak dikirim ulang ke situs lain atau Google Jobs, jadi halaman ini sengaja tidak memakai data terstruktur JobPosting.
