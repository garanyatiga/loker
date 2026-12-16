# Server Cek Bahasa Inggris (Cloudflare Worker)

Server kecil untuk halaman `cek-inggris/`. Ini versi publik Juru: siapa pun di situs Remote Pertama bisa memakainya tanpa PIN, tapi:

- cuma untuk dua tugas: cek email lamaran dan cek jawaban interview (perintah ke Gemini dibuat di server, bukan di browser)
- tiap pengunjung dapat **5 cek per hari**, dan semua pengunjung digabung paling banyak **300 cek per hari**, supaya kuota Gemini aman
- cuma melayani `https://garanyatiga.github.io`
- alamat IP pengunjung tidak disimpan, cuma sidik acak yang berganti tiap hari
- kalau Gemini gagal atau sibuk, jatah pengunjung tidak terpakai

Server ini **terpisah** dari Server Juru pribadimu. Juru-mu tetap jalan seperti biasa.

## Memasang (±15 menit, sebaiknya dari laptop)

### 1. Buat API key Gemini yang terpisah
Buka **aistudio.google.com/apikey** → **Create API key** → pilih **Create API key in new project**. Salin key-nya.

Key dari project baru punya kuota sendiri, jadi pemakaian pengunjung tidak menghabiskan kuota Juru pribadimu.

### 2. Buat Worker
1. Di dasbor Cloudflare, buka **Workers & Pages** → **Create** → **Start with Hello World!**
2. Isi nama **cek-inggris**, lalu **Deploy**.
3. Tekan **Edit code**, hapus semua kode contoh, tempel seluruh isi [`worker.js`](worker.js), lalu **Deploy**.

### 3. Buat database penghitung (D1)
1. Buka **Storage & Databases → D1 SQL Database** → **Create** → nama **cek-inggris** → **Create**. Tabelnya dibuat otomatis oleh server, jadi tidak perlu menulis SQL.
2. Kembali ke Worker **cek-inggris → Settings → Bindings** → **Add** → **D1 database**.
3. Isi **Variable name** dengan `DB`, pilih database **cek-inggris**, lalu **Deploy** atau **Save**.

### 4. Isi rahasia
Worker **cek-inggris → Settings → Variables and Secrets** → **Add**:

| Nama | Tipe | Isi |
| --- | --- | --- |
| `GEMINI_API_KEY` | **Secret** | key dari langkah 1 |
| `BATAS_PER_ORANG` | Text | opsional, default `5` |
| `BATAS_TOTAL` | Text | opsional, default `300` |

### 5. Atur lokasi server (penting)
Sama seperti Juru: **Settings → Runtime → Placement** → **Region → Google Cloud Platform (GCP) → asia-southeast1** → **Deploy**. Tanpa ini, sebagian permintaan bisa ditolak Gemini dengan pesan *"User location is not supported"*.

### 6. Kirim alamatnya
Alamat Worker-nya seperti `https://cek-inggris.namaakunmu.workers.dev`. Alamat ini bukan rahasia. Isi di `cek-inggris/index.html` pada baris `const SERVER='';`.

## Mengubah batas
Ubah `BATAS_PER_ORANG` atau `BATAS_TOTAL` di **Variables and Secrets**, lalu Deploy. Tidak perlu mengubah kode.
