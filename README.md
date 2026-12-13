# 10 Seconds

Web untuk remaja yang mengalami atau melihat bullying. Tersedia dalam **6 bahasa**: English, Bahasa Indonesia, 中文 (Mandarin), Bahasa Melayu, தமிழ் (Tamil), dan Español. Bahasa dipilih lewat menu bola dunia di bagian atas halaman.

- Saat pertama dibuka, web memakai bahasa browser pengguna kalau termasuk 6 bahasa itu. Kalau tidak, web memakai English.
- Kamu bisa membagikan link langsung ke satu bahasa, misalnya `https://alamat-webmu.vercel.app/?lang=zh` (kode: `en`, `id`, `zh`, `ms`, `ta`, `es`).
- Teman Cerita otomatis menjawab dalam bahasa yang dipilih, atau dalam bahasa yang dipakai pengguna saat menulis.
- Deteksi kata krisis (misalnya ingin bunuh diri) bekerja dalam keenam bahasa.
- Terjemahan Mandarin, Melayu, Tamil, dan Spanyol dibuat dengan bantuan AI. Sebaiknya diperiksa oleh penutur asli, terutama bagian darurat dan krisis.

Web ini **berjalan sendiri** setelah di-hosting. Semua halaman, slide Belajar, catatan, Lingkaran Aman, Bantuan 10 Detik, tombol keluar cepat, dan nomor darurat langsung bisa dipakai tanpa pengaturan apa pun. Hanya fitur AI (Teman Cerita, Latihan Bicara, Simulator, saran khusus) yang butuh **kunci API**. Tanpa kunci, fitur-fitur itu berjalan dalam **mode demo** dengan jawaban contoh, dan di footer tertulis "Demo mode: AI not connected".

Server chatbot bisa memakai salah satu dari dua layanan. Pilihannya otomatis, tergantung kunci mana yang diisi:

| Layanan | Biaya | Model | Kunci yang diisi |
|---|---|---|---|
| **Cloudflare Workers AI** (disarankan) | **Gratis** 10.000 "neuron" per hari, tanpa kartu kredit. Kira-kira cukup untuk 100–200 pesan per hari. Diisi ulang setiap pukul 00.00 UTC (08.00 WITA). | Gemma 4 dari Google (model terbuka) | `CLOUDFLARE_ACCOUNT_ID` dan `CLOUDFLARE_API_TOKEN` |
| **Claude API** dari Anthropic | Berbayar sesuai pemakaian | Claude Haiku 5.5 | `ANTHROPIC_API_KEY` |

Kalau keduanya diisi, Cloudflare yang dipakai. Isi `AI_PROVIDER` = `anthropic` kalau ingin memakai Claude.

## Isi folder

| File | Fungsi |
|---|---|
| `index.html` | Seluruh tampilan web (satu file) |
| `api/_ai.js` | Inti chatbot: meneruskan pesan ke Cloudflare Workers AI atau Claude API, dengan aturan keselamatan anak dan cadangan model |
| `api/chat.js` | Fungsi server untuk **Vercel** (alamat `/api/chat`) |
| `netlify/functions/chat.mjs` | Fungsi server untuk **Netlify** (alamat yang sama, `/api/chat`) |
| `vercel.json`, `netlify.toml`, `package.json` | Pengaturan hosting, tidak perlu diubah |

## Kenapa tidak memakai Gemini API

Ketentuan Gemini API dari Google (berlaku 23 Maret 2026) melarang API dipakai di situs yang ditujukan untuk, atau kemungkinan besar dipakai oleh, orang di bawah 18 tahun. 10 Seconds memang dibuat untuk remaja 13–17 tahun, jadi Gemini API tidak boleh dipakai di sini.

Model Gemma di Cloudflare adalah model terbuka dari Google yang dijalankan oleh Cloudflare, jadi tidak memakai Gemini API. Anthropic juga mengizinkan produk untuk anak di bawah umur asalkan ada pengaman tambahan (lihat bagian "Pengaman untuk pengguna di bawah umur"). Saat mendaftar layanan mana pun, minta orang tua membaca ketentuannya.

## Langkah 1A: Buat kunci Cloudflare Workers AI (gratis)

Minta orang tua atau wali membuat akunnya.

1. Daftar gratis di **dash.cloudflare.com**.
2. Di menu kiri, buka **AI → Workers AI**, lalu pilih **Use REST API**.
3. Salin **Account ID** yang ditampilkan di sana.
4. Pilih **Create a Workers AI API Token**, lalu salin token yang muncul. Token hanya ditampilkan sekali.

Simpan dua nilai itu untuk Langkah 3. Dengan model bawaan (Gemma 4 dan Llama 3.1 8B), kamu tidak perlu memasukkan kartu kredit.

## Langkah 1B: Atau, buat kunci API Claude (berbayar)

Akun API harus dibuat dan dibayar oleh orang dewasa, jadi minta orang tua atau wali membuatnya.

1. Buka **platform.claude.com** dan daftar atau masuk.
2. Buka menu **Billing**, lalu isi saldo. API Claude berbayar sesuai pemakaian, tidak ada versi gratis. Untuk uji coba dan penjurian, saldo kecil biasanya sudah cukup. Cek harga terbaru di halaman harga Anthropic.
3. Kalau tersedia, atur **batas pengeluaran bulanan** di menu **Limits** supaya tagihan tidak bisa melewati angka yang kalian tentukan.
4. Buka menu **API Keys**, pilih **Create Key**, beri nama misalnya `10-seconds`, lalu salin kuncinya (diawali `sk-ant-`). Kunci hanya ditampilkan sekali.

**Jangan pernah** menaruh kunci ini di `index.html`, di chat, di screenshot, atau di GitHub. Kunci hanya diisi di pengaturan hosting (Langkah 3).

## Langkah 2: Unggah folder ke GitHub

1. Buat akun di github.com, lalu buat repositori baru. Pilih **Private** supaya kodenya tidak dilihat orang lain.
2. Pilih **Add file → Upload files**, lalu seret semua isi folder ini (termasuk folder `api` dan `netlify`). Pilih **Commit changes**.

## Langkah 3A: Hosting di Vercel (disarankan)

1. Buka vercel.com dan masuk dengan akun GitHub.
2. Pilih **Add New → Project**, lalu impor repositori tadi. Biarkan *Framework Preset* = **Other** dan jangan ubah pengaturan build.
3. Sebelum menekan Deploy, buka **Environment Variables** dan tambahkan kunci dari Langkah 1:
   - Untuk Cloudflare (gratis): `CLOUDFLARE_ACCOUNT_ID` = Account ID, dan `CLOUDFLARE_API_TOKEN` = token
   - Atau untuk Claude: `ANTHROPIC_API_KEY` = kunci `sk-ant-...`
4. Tekan **Deploy**. Setelah selesai, buka alamat web (misalnya `nama-proyek.vercel.app`).
5. Gulir ke footer. Kalau tertulis **"AI connected"**, chatbot sudah tersambung.

Kalau kunci baru ditambahkan setelah deploy, buka **Deployments**, pilih deploy terakhir, lalu **Redeploy** supaya kuncinya terbaca.

## Langkah 3B: Hosting di Netlify (alternatif)

1. Buka netlify.com, pilih **Add new site → Import an existing project**, lalu pilih repositori dari GitHub.
2. Biarkan build command kosong. Folder publish sudah diatur `netlify.toml`.
3. Buka **Site configuration → Environment variables** dan tambahkan kunci yang sama seperti di Vercel (Langkah 3A nomor 3).
4. Deploy ulang, lalu cek tulisan "AI connected" di footer.

Hosting statis biasa (GitHub Pages, hosting cPanel) juga bisa menampilkan web ini, tapi tidak bisa menjalankan fungsi server. Di sana AI akan selalu dalam mode demo.

### Kalau web sudah ada di GitHub Pages

GitHub Pages hanya menyajikan file. Folder `api/` tidak dijalankan di sana, jadi Teman Cerita, Latihan Bicara, dan Simulator memakai mode demo. Supaya AI menyala:

1. Ganti semua file di repositori dengan isi zip terbaru (termasuk folder `api/` dan `netlify/`).
2. Buka vercel.com, **Add New → Project**, lalu pilih repositori yang sama.
3. Isi `CLOUDFLARE_ACCOUNT_ID` dan `CLOUDFLARE_API_TOKEN` di **Environment Variables**, lalu **Deploy**.
4. Bagikan alamat dari Vercel (misalnya `10second.vercel.app`) sebagai link demo. GitHub Pages boleh tetap menyala, tetapi di sana AI tetap mode demo.

## Pengaturan tambahan (opsional)

| Variabel | Isi | Kegunaan |
|---|---|---|
| `AI_PROVIDER` | `cloudflare` atau `anthropic` | Memilih layanan kalau kedua kunci diisi |
| `CLOUDFLARE_MODEL` | misalnya `@cf/meta/llama-3.1-8b-instruct-fp8` | Mengganti model Cloudflare. Bawaannya `@cf/google/gemma-4-26b-a4b-it`, dengan Llama 3.1 8B sebagai cadangan. |
| `ANTHROPIC_MODEL` | misalnya `claude-sonnet-5-5` | Mengganti model Claude. Bawaannya `claude-haiku-5-5`, dengan `claude-sonnet-5-5` sebagai cadangan. |

## Kalau ada masalah

| Yang terlihat | Penyebab dan solusi |
|---|---|
| Footer: "Demo mode: AI not connected" | Kunci belum diisi, nama variabel salah, atau belum redeploy. Nama harus persis seperti di tabel atas. Untuk Cloudflare, kedua variabel harus diisi. |
| Footer "AI connected", tapi chat menjawab "AI can't be reached" | Kunci atau token salah, Account ID salah, atau saldo Claude habis. Pesan kesalahan lengkapnya ada di Vercel, menu **Logs**. |
| Chat menulis "Today's free AI quota has run out" | Kuota gratis Cloudflare hari itu habis. Kuota diisi ulang pukul 08.00 WITA, dan fitur lain tetap bisa dipakai. |
| Chat kadang lambat | Model sedang sibuk. Server otomatis mencoba model cadangan. |
| Tombol keluar membuka halaman matematika | Memang begitu. Itu halaman pengalih supaya orang lain tidak tahu apa yang sedang dibuka. Isinya baru dibuat saat tombol keluar ditekan, jadi tidak muncul di bawah halaman. |

## Animasi dan scroll halus

Scroll halus, header yang bersembunyi saat scroll ke bawah, dan animasi pembuka memakai GSAP (ScrollSmoother dan ScrollTrigger). Pustakanya sudah ditanam di dalam `index.html`, jadi tidak perlu internet tambahan. GSAP gratis dipakai di bawah lisensi standarnya (gsap.com/standard-license).

- Animasi pembuka hanya muncul sekali per kunjungan, dan langsung dipercepat kalau layar diklik, disentuh, digulir, atau tombol ditekan.
- Bar biru tipis berisi tombol **Keluar dari halaman** tidak ikut bersembunyi, supaya selalu bisa ditekan.
- Kalau perangkat diatur untuk mengurangi gerakan (*reduce motion*), semua animasi dan scroll halus mati otomatis.
- Pengaturan kehalusan ada di `ScrollSmoother.create`, angka `smooth` (detik). Makin besar makin "melayang".

## Pengaman untuk pengguna di bawah umur

Anthropic meminta produk yang dipakai anak di bawah umur memiliki pengaman tambahan. Yang sudah ada di web ini:

- **Pemberitahuan AI:** di setiap ruang chat tertulis bahwa Teman Cerita adalah AI, bukan manusia, dan AI-nya diinstruksikan untuk selalu mengakui itu.
- **Penyaringan konten:** aturan keselamatan anak selalu ditambahkan di server (`api/_ai.js`), di luar kendali browser. Di web juga ada deteksi kata krisis yang langsung menampilkan nomor darurat.
- **Edukasi:** halaman Belajar, panduan saksi, dan penjelasan apa yang dilakukan dan tidak dilakukan AI.
- **Privasi:** tidak ada akun, tidak ada database percakapan, tidak meminta nama asli, dan ada mode tanpa jejak.

Yang belum ada dan sebaiknya dibicarakan dengan orang tua atau guru kalau web ini dipakai luas: verifikasi umur, pemantauan dan pelaporan penyalahgunaan, serta pernyataan publik tentang kepatuhan pada aturan privasi anak di negara pengguna.

## Mengubah isi

Semua isi ada di `index.html`, bagian `<script>`. Setiap teks ditulis dua bahasa dengan pola `tt('English', 'Indonesia')`.

| Yang ingin diubah | Cari |
|---|---|
| Kepribadian dan aturan Teman Cerita | `SYS_CERITA` |
| Peran orang dewasa di Latihan Bicara | `SYS_ROLE`, `REACT_DESC` |
| Skenario dan penilaian Simulator | `SYS_SCENE`, `SYS_JUDGE` |
| Kartu edukasi di chat | `CARDS` |
| Nomor darurat | `CONTACTS` |
| Slide Belajar dan daftar sumber | `SLIDES`, `REFS` |
| Warna, huruf, dan gaya tampilan | `<style id="ds">`, bagian `:root` (misalnya `--coral`, `--teal`, `--navy`) |
| Isi Bantuan Cepat (tombol "Butuh bantuan?") | `id="qh"` |
| Halaman Tentang aku | `renderAbout` |
| Kata pemicu krisis (6 bahasa) | `CRISIS`, `SERIOUS`, dan `CRISIS.push(...)` |
| Pesan untuk korban | `MSG_STYLES` |
| Pusat pengetahuan | `TOPICS` |
| Halaman Privasi dan keamanan | `v-privasi` (HTML) dan `renderPrivacy` |
| Nomor darurat per negara (Indonesia, Singapura, Malaysia, negara lain) | `CONTACTS` |

Teks yang tetap di halaman (judul, tombol) ditulis dalam bahasa Indonesia di HTML, dan terjemahan Inggrisnya ada di `EN_STATIC`.

Terjemahan 4 bahasa lainnya ada di blok `<script type="application/json" id="i18n">` di awal `index.html`. Isinya:
- `s`: teks tetap, dengan kunci seperti `k12`.
- `t`: teks dari kode, dengan kunci berupa kalimat bahasa Inggris aslinya.

Kalau kamu mengubah kalimat bahasa Inggris di kode, ubah juga kuncinya di blok ini. Kalau tidak, bahasa lain akan menampilkan versi Inggris untuk kalimat itu.

## Privasi

- Pesan chat dikirim ke layanan AI yang dipilih (Cloudflare atau Anthropic) hanya untuk dijawab. Server web ini tidak menyimpan percakapan.
- Rencana, catatan kejadian, kartu, dan Lingkaran Aman hanya tersimpan di browser pengguna (localStorage). Dengan mode tanpa jejak, tidak ada yang disimpan sama sekali.
- Server menolak permintaan dari situs lain, jadi kuota atau saldo API tidak bisa dipakai situs orang lain.
