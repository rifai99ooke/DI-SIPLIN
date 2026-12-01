from pathlib import Path
from html import escape
import subprocess
import fitz
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "panduan"
OUT.mkdir(exist_ok=True)
GREEN = "004534"
SAGE = "E5EDE6"
CREAM = "FFF8F0"
INK = "1E1B15"
MUTED = "626B64"
COPPER = "994620"
TOC = ["Nama, tujuan, dan deskripsi aplikasi", "Perancangan alur sistem", "Tampilan aplikasi dan navigasi", "Fitur Guru BK", "Panduan Guru BK — masuk dan mengelola siswa", "Panduan Guru BK — mengelola konten belajar", "Panduan Guru BK — asesmen, target, dan jurnal", "Panduan Guru BK — kuis, laporan, dan akun", "Panduan Siswa — dashboard dan materi", "Panduan Siswa — kegiatan kedisiplinan", "Bantuan dan pemecahan masalah"]

PAGES = [
    {
        "title": "1. Nama, Tujuan, dan Deskripsi Aplikasi",
        "sections": [
            ("Nama aplikasi", "SI-DISIPLIN (Sistem Digital Monitoring Kedisiplinan Siswa) adalah media belajar digital untuk membantu siswa mengenali, membangun, dan mengevaluasi kebiasaan disiplin."),
            ("Tujuan", ["Membantu siswa membangun kebiasaan belajar yang teratur dan bertanggung jawab.", "Menyediakan materi, video, tips, refleksi, target, dan evaluasi dalam satu aplikasi.", "Membantu Guru BK memantau perkembangan siswa dan memberi pendampingan berdasarkan aktivitas yang tercatat.", "Mendorong siswa mengevaluasi kemajuan secara berkala."]),
            ("Deskripsi aplikasi", "Aplikasi berbasis web ini memiliki dua peran pengguna: Guru BK dan Siswa. Guru BK mengelola konten pembelajaran, asesmen, kuis, target, jurnal, serta laporan. Siswa menggunakan materi tersebut, mengisi kegiatan yang tersedia, membuat target, dan melihat perkembangan pribadinya."),
            ("Kebutuhan penggunaan", ["Browser web modern pada komputer, tablet, atau ponsel.", "Akun SI-DISIPLIN berupa username dan password yang diberikan atau dibuat oleh pengelola.", "Koneksi internet untuk memuat data dan konten yang tersimpan di aplikasi."]),
        ],
    },
    {
        "title": "2. Perancangan Alur Sistem",
        "diagram": True,
        "sections": [
            ("Alur umum", "Pengguna membuka SI-DISIPLIN, masuk dengan akun, kemudian aplikasi menampilkan dashboard sesuai perannya. Menu yang terlihat dan tindakan yang tersedia berbeda antara Guru BK dan Siswa."),
            ("Alur berdasarkan peran", "Guru BK mengelola kegiatan dan meninjau perkembangan siswa. Siswa mempelajari materi, mengisi kegiatan yang tersedia, kemudian melihat progresnya."),
        ],
    },
    {
        "title": "3. Tampilan Aplikasi dan Navigasi",
        "mockups": True,
        "sections": [],
    },
    {
        "title": "4. Fitur Guru BK",
        "sections": [
            ("Dashboard Utama", "Memantau jumlah siswa dan kelas, ringkasan aktivitas disiplin, skor perkembangan, dan siswa yang membutuhkan perhatian."),
            ("Manajemen Kelas dan Data Siswa", "Kelas yang tersedia adalah VII, VIII, dan IX. Guru BK dapat mencari, menambahkan, mengubah, dan menghapus data siswa. Data akun mencakup nama, username, password, dan kelas."),
            ("Materi, Video, dan Tips", "Materi ditambahkan sebagai berkas PDF. Video menggunakan tautan YouTube. Tips disiplin dapat ditambahkan, diedit, disembunyikan, atau dihapus."),
            ("Self-Assessment dan Jurnal Refleksi", "Guru BK dapat mengatur pertanyaan dan membuka atau menutup self-assessment. Pertanyaan jurnal dikelola pada menu Jurnal Refleksi; aplikasi mempertahankan sedikitnya satu pertanyaan aktif."),
            ("Target Disiplin", "Menampilkan target yang dibuat siswa. Guru BK dapat mengubah status target dan menulis catatan pendampingan."),
            ("Kuis dan Evaluasi", "Guru BK membuat, mengubah, menerbitkan, menarik, dan menghapus kuis. Hasil jawaban siswa terlihat pada tabel hasil evaluasi."),
            ("Laporan dan Pengaturan", "Laporan menyediakan filter yang tersedia pada halaman serta unduhan rekap. Pengaturan mencakup profil, preferensi notifikasi, bantuan, dan keluar akun."),
        ],
    },
    {
        "title": "5. Panduan Guru BK — Masuk dan Mengelola Siswa",
        "steps": [
            ("Masuk ke aplikasi", ["Buka alamat SI-DISIPLIN di browser.", "Masukkan username dan password akun Guru BK.", "Pilih peran Guru BK bila pilihan peran tersedia, kemudian tekan tombol Masuk.", "Pastikan dashboard menampilkan nama akun Guru BK."]),
            ("Meninjau data siswa", ["Buka menu Data Siswa untuk melihat daftar siswa.", "Gunakan pencarian nama atau filter kelas bila diperlukan.", "Pastikan kelas siswa menggunakan jenjang VII, VIII, atau IX."]),
            ("Menambahkan siswa", ["Tekan Tambah siswa.", "Isi nama lengkap, username, password, lalu pilih kelas.", "Simpan data dan pastikan siswa muncul di daftar."]),
            ("Mengubah atau menghapus siswa", ["Gunakan tombol aksi pada baris siswa.", "Periksa data sebelum menyimpan perubahan.", "Untuk menghapus, tinjau konfirmasi karena data terkait siswa dapat ikut terhapus."]),
        ],
    },
    {
        "title": "6. Panduan Guru BK — Mengelola Konten Belajar",
        "steps": [
            ("Mengunggah materi PDF", ["Buka menu Materi Pembelajaran, lalu pilih Tambah konten.", "Masukkan judul dan deskripsi materi.", "Pilih berkas PDF dari perangkat. Format yang didukung adalah PDF dengan batas ukuran yang ditampilkan pada formulir.", "Tekan Simpan. Materi akan muncul pada halaman siswa.", "Gunakan tombol Edit untuk mengganti berkas atau Sembunyikan untuk menghentikan tampilannya sementara."]),
            ("Menambahkan video YouTube", ["Buka menu Video Pembelajaran dan pilih Tambah konten.", "Isi judul, deskripsi, dan tautan video YouTube.", "Simpan, lalu pastikan video muncul pada halaman siswa.", "Jika video tidak dapat diputar, pastikan tautan benar dan video mengizinkan pemutaran sematan."]),
            ("Mengelola tips disiplin", ["Buka menu Tips Disiplin dan pilih Tambah tips.", "Isi judul serta isi tips dengan kalimat yang ringkas dan sesuai usia siswa.", "Simpan. Edit, sembunyikan, atau hapus tips melalui kartu tips yang tersedia."]),
        ],
    },
    {
        "title": "7. Panduan Guru BK — Asesmen, Target, dan Jurnal",
        "steps": [
            ("Mengatur Self-Assessment", ["Buka menu Self-Assessment.", "Tambahkan pertanyaan atau ubah teks pertanyaan yang tersedia.", "Tekan Simpan pertanyaan agar perubahan diterapkan.", "Gunakan Buka asesmen atau Tutup asesmen untuk mengatur akses siswa.", "Tinjau daftar hasil siswa pada bagian Hasil Siswa."]),
            ("Memantau Target Disiplin", ["Buka menu Target Disiplin.", "Tinjau nama siswa, kelas, target, dan statusnya.", "Ubah status target setelah memeriksa perkembangannya.", "Tulis catatan pendampingan bila diperlukan, lalu simpan."]),
            ("Mengelola Jurnal Refleksi", ["Buka menu Jurnal Refleksi untuk menambah atau mengubah pertanyaan.", "Simpan pertanyaan yang akan ditampilkan kepada siswa.", "Baca jawaban jurnal siswa dan tulis umpan balik pada kartu siswa.", "Simpan catatan agar umpan balik terlihat pada data jurnal."]),
        ],
    },
    {
        "title": "8. Panduan Guru BK — Kuis, Laporan, dan Akun",
        "steps": [
            ("Membuat kuis", ["Buka Kuis dan Evaluasi, lalu tekan Buat kuis.", "Isi judul, deskripsi, pertanyaan, empat pilihan jawaban, dan kunci jawaban.", "Pilih Terbitkan agar bisa dikerjakan siswa bila kuis sudah siap.", "Simpan. Kuis draf belum muncul sebagai kuis aktif bagi siswa."]),
            ("Mengelola dan meninjau kuis", ["Gunakan Edit untuk memperbarui kuis.", "Gunakan Tarik untuk menghentikan penerbitan atau Terbitkan untuk mengaktifkannya.", "Tinjau tabel Ringkasan Kuis untuk status dan jumlah soal.", "Tinjau tabel Hasil Evaluasi untuk melihat siswa, kelas, nilai, dan tanggal pengerjaan."]),
            ("Menggunakan Laporan", ["Buka menu Laporan.", "Pilih filter bulan dan kelas yang tersedia untuk mempersempit rekap.", "Tinjau ringkasan yang berubah sesuai filter.", "Tekan Unduh laporan untuk menyimpan rekap."]),
            ("Pengaturan dan keluar", ["Buka Pengaturan untuk mengubah nama tampilan atau preferensi yang tersedia.", "Buka Bantuan untuk melihat ringkasan penggunaan.", "Tekan Keluar untuk mengakhiri sesi Guru BK."]),
        ],
    },
    {
        "title": "9. Panduan Siswa — Dashboard dan Materi",
        "steps": [
            ("Masuk sebagai siswa", ["Buka alamat SI-DISIPLIN.", "Masukkan username dan password yang diberikan Guru BK.", "Pilih peran Siswa bila pilihan peran tersedia, lalu tekan Masuk.", "Periksa nama dan kelas pada panel profil di navigasi."]),
            ("Memahami dashboard", ["Gunakan Dashboard Utama sebagai titik awal kegiatan.", "Kartu ringkasan menampilkan aktivitas belajar, target, self-assessment, dan progres disiplin.", "Pilih menu di sisi kiri untuk membuka kegiatan yang ingin dikerjakan."]),
            ("Membaca materi PDF", ["Buka Materi Pembelajaran.", "Pilih kartu materi yang ingin dipelajari.", "Tekan Buka materi untuk membuka PDF.", "Gunakan kontrol pembaca PDF untuk berpindah halaman atau memperbesar tampilan."]),
            ("Menonton video dan membaca tips", ["Buka Video Pembelajaran lalu pilih Tonton video.", "Buka tautan YouTube yang tersedia dan putar video.", "Buka Tips Disiplin, baca tip, lalu pilih satu kebiasaan yang ingin dicoba."]),
        ],
    },
    {
        "title": "10. Panduan Siswa — Kegiatan Kedisiplinan",
        "steps": [
            ("Mengisi Self-Assessment", ["Buka menu Self-Assessment saat Guru BK membuka asesmen.", "Pilih satu jawaban untuk setiap pertanyaan sesuai kebiasaanmu.", "Tekan Simpan penilaian setelah semua pertanyaan dijawab.", "Jika ada jawaban yang belum dipilih, lengkapi pertanyaan tersebut lalu simpan kembali."]),
            ("Membuat Target Disiplin", ["Buka Target Disiplin.", "Tulis satu target yang jelas dan realistis, misalnya membaca materi selama 15 menit setiap sore.", "Tekan Tambah target.", "Tandai target sebagai tercapai ketika sudah dilakukan. Guru BK dapat melihat progres dan memberi catatan."]),
            ("Menulis Jurnal Refleksi", ["Buka Jurnal Refleksi.", "Baca pertanyaan yang diberikan Guru BK.", "Tulis pengalaman, kendala, dan rencana perbaikan dengan jujur.", "Tekan Simpan refleksi. Baca umpan balik Guru BK bila tersedia."]),
            ("Mengerjakan kuis", ["Buka Kuis dan Evaluasi.", "Pilih jawaban untuk setiap soal yang tersedia.", "Tekan Kirim jawaban setelah semua jawaban dipilih.", "Setiap kuis hanya dapat dikirim satu kali. Nilai tidak ditampilkan kepada siswa."]),
            ("Melihat Hasil dan Progres", ["Buka Hasil dan Progres untuk melihat ringkasan perkembangan.", "Indeks disiplin dihitung dari aktivitas yang tersedia seperti target, asesmen, jurnal, dan kuis.", "Gunakan rincian kebiasaan untuk menentukan hal yang ingin ditingkatkan."]),
        ],
    },
    {
        "title": "11. Bantuan dan Pemecahan Masalah",
        "sections": [
            ("Tidak dapat masuk", ["Periksa kembali ejaan username dan password.", "Pastikan peran yang dipilih sesuai dengan akun.", "Minta Guru BK memeriksa akun bila data masuk tetap ditolak."]),
            ("Materi PDF tidak terbuka", ["Pastikan perangkat memiliki koneksi internet.", "Coba buka kembali kartu materi atau gunakan browser lain.", "Laporkan kepada Guru BK bila berkas tidak dapat dimuat."]),
            ("Self-assessment tidak tersedia", ["Asesmen hanya dapat diisi jika Guru BK membukanya.", "Jika belum ada pertanyaan, Guru BK perlu menambahkan dan menyimpan pertanyaan terlebih dahulu."]),
            ("Jawaban tidak dapat disimpan", ["Periksa apakah semua pertanyaan sudah dijawab.", "Pastikan koneksi internet tetap aktif saat menekan Simpan.", "Muat ulang halaman dan ulangi pengiriman jika belum muncul konfirmasi tersimpan."]),
            ("Kuis sudah dikerjakan", "Kuis hanya menerima satu pengiriman per siswa. Hubungi Guru BK jika pengiriman perlu ditinjau."),
            ("Kontak bantuan", "Gunakan menu Bantuan pada Pengaturan Guru BK atau hubungi Guru BK di sekolah untuk bantuan akun dan konten."),
        ],
    },
]


def html_section(title, content):
    out = [f"<h2>{escape(title)}</h2>"]
    if isinstance(content, list):
        out.append("<ul>" + "".join(f"<li>{escape(x)}</li>" for x in content) + "</ul>")
    else:
        out.append(f"<p>{escape(content)}</p>")
    return "".join(out)


def html_steps(title, items):
    blocks = [f"<h2>{escape(title)}</h2>"]
    blocks.append("<ol>" + "".join(f"<li>{escape(x)}</li>" for x in items) + "</ol>")
    return "".join(blocks)


def diagram_html():
    return """<div class='flow'><div class='flowbox'>Buka SI-DISIPLIN<br><small>Browser ponsel / komputer</small></div><div class='down'>↓</div><div class='flowbox'>Masuk ke akun<br><small>Username + password</small></div><div class='down'>↓</div><div class='branches'><div class='branch'><b>Guru BK</b><span>Kelola siswa &amp; konten</span><span>Atur kegiatan</span><span>Pantau hasil</span></div><div class='branch student'><b>Siswa</b><span>Pelajari materi</span><span>Isi kegiatan</span><span>Lihat progres</span></div></div><div class='down'>↓</div><div class='flowbox end'>Data aktivitas tersimpan dan digunakan untuk pemantauan</div></div>"""


def dashboard_mock(role):
    teacher = role == "Guru BK"
    nav = ["Dashboard", "Data Siswa", "Materi", "Self-Assessment"] if teacher else ["Dashboard", "Materi", "Target Disiplin", "Jurnal Refleksi"]
    cards = [("Jumlah kelas", "3"), ("Jumlah siswa", "—"), ("Aktivitas disiplin", "—"), ("Perkembangan", "—%") ] if teacher else [("Aktivitas belajar", "4"), ("Target tercapai", "—"), ("Self-assessment", "—"), ("Progres disiplin", "—%")]
    return "<div class='mock'><div class='mockbar'><i></i><i></i><i></i><span>SI-DISIPLIN · " + role + "</span></div><div class='mockbody'><aside>SI-DISIPLIN" + "".join(f"<label>{escape(item)}</label>" for item in nav) + "</aside><main><small>BERANDA / DASHBOARD</small><h3>Selamat datang!</h3><p>Ringkasan aktivitas dan perkembangan</p><div class='mockcards'>" + "".join(f"<div><small>{escape(a)}</small><b>{escape(b)}</b></div>" for a,b in cards) + "</div><section><b>Perkembangan kedisiplinan</b><div class='mockline'></div></section></main></div></div>"


def build_html():
    parts = ["""<!doctype html><html lang='id'><head><meta charset='utf-8'><title>Modul Panduan SI-DISIPLIN</title><style>
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;background:#ddd;font:11pt Arial,sans-serif;color:#1e1b15}.page{width:210mm;height:297mm;background:#fffdf9;margin:8mm auto;padding:22mm 21mm 20mm;position:relative;page-break-after:always;overflow:hidden}.page:last-child{page-break-after:auto}.head{position:absolute;top:9mm;left:21mm;right:21mm;border-bottom:1px solid #ded8cc;padding-bottom:3mm;color:#626b64;font-size:8pt}.foot{position:absolute;bottom:8mm;left:21mm;right:21mm;border-top:1px solid #ded8cc;padding-top:3mm;color:#777267;font-size:8pt;display:flex;justify-content:space-between}.kicker{color:#994620;font-weight:bold;letter-spacing:1.3px;font-size:9pt}h1,h2,h3{color:#004534}h1{font: bold 27pt Georgia,serif;line-height:1.2;margin:5mm 0}h2{font: bold 16pt Georgia,serif;border-bottom:1px solid #ded8cc;padding-bottom:2mm;margin:7mm 0 3mm}h3{font:bold 11pt Georgia,serif;margin:4mm 0 1.5mm}p{line-height:1.55;margin:1.5mm 0 3mm}ul,ol{margin:1.5mm 0 4mm;padding-left:6mm}li{line-height:1.45;margin:1.1mm 0}small{font-size:8.5pt;color:#626b64}.cover{background:linear-gradient(140deg,#fff8f0 0%,#f4efe4 63%,#e5ede6 100%);display:flex;flex-direction:column;justify-content:center}.cover .head,.cover .foot{display:none}.cover .mark{width:20mm;height:20mm;border-radius:5mm;background:#004534;color:white;display:grid;place-items:center;font:bold 18pt Georgia,serif;margin-bottom:13mm}.cover h1{font-size:34pt;max-width:140mm}.cover .subtitle{font:17pt Georgia,serif;color:#1b5e4a;margin-bottom:15mm}.cover .rule{width:34mm;border-top:3px solid #994620;margin:3mm 0 6mm}.cover .meta{color:#626b64;letter-spacing:.6px;font-size:9pt}.cover .coverbottom{position:absolute;left:21mm;right:21mm;bottom:22mm;background:#004534;color:white;padding:8mm;border-radius:4mm;font-size:11pt;line-height:1.6}.toc li{border-bottom:1px dotted #c8c0b2;padding:2mm 0}.callout{background:#e5ede6;border-left:3px solid #1b5e4a;padding:4mm 5mm;margin:4mm 0;border-radius:0 3mm 3mm 0;line-height:1.5}.note{background:#f5ead9;border-color:#994620}.flow{display:flex;flex-direction:column;align-items:center;margin:5mm auto}.flowbox{border:1px solid #c8d4ca;background:#e5ede6;border-radius:3mm;width:105mm;text-align:center;padding:4mm;font-weight:bold;color:#004534;line-height:1.5}.flowbox.end{background:#004534;color:#fff}.down{font-size:16pt;color:#994620;height:9mm}.branches{display:flex;gap:8mm}.branch{width:47mm;border:1px solid #c8d4ca;background:#fff8f0;border-radius:3mm;padding:4mm;display:flex;flex-direction:column;gap:2mm;text-align:center}.branch b{color:#004534;font: bold 12pt Georgia}.branch span{background:#e5ede6;border-radius:2mm;padding:2mm;font-size:9pt}.student{background:#f8eee7}.student span{background:#f1e5db}.mock{border:1px solid #c8c0b2;border-radius:4mm;overflow:hidden;margin:5mm 0;background:#fff}.mockbar{height:10mm;background:#f5f0e8;display:flex;align-items:center;gap:2mm;padding:0 4mm;color:#626b64;font-size:8pt}.mockbar i{width:2mm;height:2mm;border-radius:50%;background:#994620}.mockbar span{margin-left:3mm}.mockbody{display:flex;min-height:66mm}.mock aside{width:37mm;background:#faf3e7;padding:5mm 3mm;color:#004534;font-weight:bold;font-size:9pt}.mock aside label{display:block;margin-top:4mm;background:#e5ede6;padding:2.3mm;border-radius:2mm;font-size:8pt;font-weight:normal}.mock main{flex:1;padding:5mm}.mock main>small{letter-spacing:.6px}.mock main h3{font-size:15pt;margin:3mm 0}.mockcards{display:grid;grid-template-columns:repeat(2,1fr);gap:3mm;margin:4mm 0}.mockcards div,.mock main section{background:#fffaf3;border:1px solid #ded8cc;border-radius:2mm;padding:3mm}.mockcards small,.mockcards b{display:block}.mockcards b{font: bold 16pt Georgia;color:#004534;margin-top:2mm}.mockline{height:18mm;margin-top:3mm;border-bottom:2px solid #1b5e4a;background:linear-gradient(165deg,transparent 53%,#e5ede6 54%)}table{width:100%;border-collapse:collapse;margin:3mm 0 5mm}th{background:#e5ede6;text-align:left;color:#004534}td,th{border:1px solid #ded8cc;padding:2.5mm;font-size:9pt;vertical-align:top}.endnote{margin-top:10mm;padding:6mm;background:#e5ede6;border-radius:3mm;color:#004534;font-weight:bold;line-height:1.6}
@media print{body{background:#fff}.page{margin:0;box-shadow:none}}
</style></head><body>"""]
    parts[0] = parts[0].replace("min-height:66mm", "min-height:42mm").replace("height:18mm", "height:6mm").replace("padding:5mm 3mm", "padding:4mm 3mm").replace("margin-top:4mm", "margin-top:2mm").replace("padding:2.3mm", "padding:1.5mm").replace("padding:5mm}", "padding:3mm}").replace("gap:3mm;margin:4mm 0", "gap:1.5mm;margin:2mm 0").replace("padding:3mm}.mockcards", "padding:1.5mm}.mockcards").replace("margin-top:2mm}.mockline", "margin-top:1mm}.mockline").replace("margin-top:3mm;border-bottom:2px", "margin-top:1mm;border-bottom:2px").replace("</style>", ".mock main section{display:none}.mockbody{min-height:42mm}</style>")
    parts.append("<article class='page cover'><div class='mark'>SD</div><div class='kicker'>PANDUAN PENGGUNA</div><h1>SI-DISIPLIN</h1><div class='subtitle'>Sistem Digital Monitoring Kedisiplinan Siswa</div><div class='rule'></div><div class='meta'>MANUAL BOOK APLIKASI &nbsp;·&nbsp; PANDUAN FITUR DAN ALUR PENGGUNAAN</div><div class='coverbottom'>Panduan penggunaan untuk Guru BK dan Siswa<br><small style='color:#d9e6dc'>Edisi November 2026</small></div></article>")
    toc_html = "<ol class='toc'>" + "".join(f"<li>{escape(x)}</li>" for x in TOC) + "</ol><div class='callout'><b>Catatan:</b> Nama menu pada panduan mengikuti label yang tampil di aplikasi. Tampilan dapat sedikit berbeda menurut ukuran layar dan perubahan versi.</div>"
    parts.append("<article class='page'><div class='head'>SI-DISIPLIN &nbsp; | &nbsp; Manual Book Aplikasi</div><div class='kicker'>PANDUAN APLIKASI</div><h1>Daftar Isi</h1>"+toc_html+"<div class='foot'><span>© 2026 SI-DISIPLIN</span><span>1</span></div></article>")
    intro = """<h2>Tujuan dokumen</h2><p>Dokumen ini menjelaskan fitur SI-DISIPLIN dan langkah penggunaannya. Gunakan sebagai panduan awal; hak akses mengikuti peran akun yang sedang masuk.</p>"""
    parts.append("<article class='page'><div class='head'>SI-DISIPLIN &nbsp; | &nbsp; Manual Book Aplikasi</div><div class='kicker'>PENGENALAN APLIKASI</div><h1>Gambaran Umum</h1>"+intro+"".join(html_section(a,b) for a,b in PAGES[0]["sections"])+"<div class='foot'><span>© 2026 SI-DISIPLIN</span><span>2</span></div></article>")
    for idx, data in enumerate(PAGES[1:], start=3):
        body = [f"<div class='kicker'>MANUAL BOOK &nbsp; / &nbsp; SI-DISIPLIN</div><h1>{escape(data['title'])}</h1>"]
        if data.get("diagram"):
            body.append(diagram_html())
        if data.get("mockups"):
            body.append("<p>Menu dan ringkasan disesuaikan dengan peran pengguna. Pada ponsel, navigasi dapat dibuka melalui tombol menu.</p>")
            body.append("<h2>Ilustrasi dashboard Guru BK</h2>"+dashboard_mock("Guru BK")+"<h2>Ilustrasi dashboard Siswa</h2>"+dashboard_mock("Siswa"))
        if "steps" in data:
            for title, items in data["steps"]:
                body.append(html_steps(title, items))
        if "sections" in data:
            body.extend(html_section(title, text) for title, text in data["sections"])
        body.append(f"<div class='foot'><span>© 2026 SI-DISIPLIN</span><span>{idx}</span></div>")
        parts.append("<article class='page'><div class='head'>SI-DISIPLIN &nbsp; | &nbsp; Manual Book Aplikasi</div>"+"".join(body)+"</article>")
    parts.append("</body></html>")
    html = OUT / "manual_book_si_disiplin.html"
    source = "".join(parts)
    for damaged, corrected in [("\u00e2\u2020\u201c", "↓"), ("\u00e2\u20ac\u201d", "—"), ("\u00c2\u00b7", "·"), ("\u00c2\u00a9", "©")]:
        source = source.replace(damaged, corrected)
    html.write_text(source, encoding="utf-8")
    return html


def shade(cell, fill):
    props = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    props.append(shd)


def set_cell_text(cell, text, bold=False, color=INK):
    cell.text = ""
    p = cell.paragraphs[0]
    r = p.add_run(text)
    r.bold = bold
    r.font.size = Pt(9)
    r.font.color.rgb = RGBColor.from_string(color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def build_docx():
    doc = Document()
    sec = doc.sections[0]
    sec.top_margin = Inches(.75)
    sec.bottom_margin = Inches(.7)
    sec.left_margin = Inches(.82)
    sec.right_margin = Inches(.82)
    normal = doc.styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(10)
    normal.font.color.rgb = RGBColor.from_string(INK)
    normal.paragraph_format.space_after = Pt(5)
    for name, size in (("Heading 1", 20), ("Heading 2", 14), ("Heading 3", 11)):
        style = doc.styles[name]
        style.font.name = "Georgia"
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = RGBColor.from_string(GREEN)
    header = sec.header.paragraphs[0]
    header.text = "SI-DISIPLIN  |  Manual Book Aplikasi"
    header.runs[0].font.size = Pt(8)
    header.runs[0].font.color.rgb = RGBColor.from_string(MUTED)
    footer = sec.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    footer.add_run("© 2026 SI-DISIPLIN  ·  ").font.size = Pt(8)
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), "PAGE")
    footer._p.append(fld)
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(100)
    r = p.add_run("SI-DISIPLIN")
    r.font.name = "Georgia"; r.font.size = Pt(32); r.bold = True; r.font.color.rgb = RGBColor.from_string(GREEN)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p = doc.add_paragraph("Sistem Digital Monitoring Kedisiplinan Siswa")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.runs[0].font.name = "Georgia"; p.runs[0].font.size = Pt(16); p.runs[0].font.color.rgb = RGBColor.from_string(COPPER)
    p = doc.add_paragraph("MANUAL BOOK APLIKASI  ·  PANDUAN FITUR DAN ALUR PENGGUNAAN")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(30)
    p.runs[0].font.size = Pt(9); p.runs[0].font.bold = True; p.runs[0].font.color.rgb = RGBColor.from_string(MUTED)
    p = doc.add_paragraph("Panduan penggunaan untuk Guru BK dan Siswa\nEdisi November 2026")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(100)
    doc.add_page_break()
    doc.add_heading("Daftar Isi", 0)
    for item in TOC:
        doc.add_paragraph(item, style="List Number")
    doc.add_page_break()
    doc.add_heading("Gambaran Umum", 0)
    doc.add_heading("Tujuan dokumen", 2)
    doc.add_paragraph("Dokumen ini menjelaskan fitur SI-DISIPLIN dan langkah penggunaannya. Gunakan sebagai panduan awal; hak akses mengikuti peran akun yang sedang masuk.")
    for title, content in PAGES[0]["sections"]:
        doc.add_heading(title, 2)
        if isinstance(content, list):
            for item in content: doc.add_paragraph(item, style="List Bullet")
        else: doc.add_paragraph(content)
    for data in PAGES[1:]:
        doc.add_page_break()
        doc.add_heading(data["title"], 0)
        if data.get("diagram"):
            t = doc.add_table(rows=0, cols=1); t.alignment = WD_TABLE_ALIGNMENT.CENTER
            for text, fill in [("BUKA SI-DISIPLIN", SAGE), ("↓  Masuk dengan username dan password", "F5EAD9"), ("PILIHAN PERAN", SAGE), ("Guru BK: kelola siswa, konten, asesmen, dan pantau laporan", "F5EAD9"), ("Siswa: pelajari materi, isi kegiatan, dan lihat progres", "E5EDE6"), ("Aktivitas tersimpan untuk pemantauan", SAGE)]:
                row = t.add_row(); set_cell_text(row.cells[0], text, bold=True, color=GREEN); shade(row.cells[0], fill)
            for title, content in data["sections"]:
                doc.add_heading(title, 2)
                if isinstance(content, list):
                    for item in content: doc.add_paragraph(item, style="List Bullet")
                else: doc.add_paragraph(content)
        if data.get("mockups"):
            doc.add_paragraph("Kerangka navigasi dan ringkasan dashboard sesuai peran pengguna:")
            t = doc.add_table(rows=1, cols=2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
            for j, role in enumerate(("Dashboard Guru BK", "Dashboard Siswa")):
                cell=t.rows[0].cells[j]; shade(cell,SAGE); set_cell_text(cell,role,bold=True,color=GREEN)
            row=t.add_row()
            set_cell_text(row.cells[0],"Dashboard | Data Siswa | Materi | Self-Assessment\n\nJumlah kelas\nJumlah siswa\nAktivitas disiplin\nPerkembangan disiplin")
            set_cell_text(row.cells[1],"Dashboard | Materi | Target | Jurnal\n\nAktivitas belajar\nTarget tercapai\nSelf-assessment\nProgres disiplin")
            for title, content in data["sections"]:
                doc.add_heading(title, 2); doc.add_paragraph(content)
        if "steps" in data:
            for title, items in data["steps"]:
                doc.add_heading(title, 2)
                for item in items: doc.add_paragraph(item, style="List Number")
        if "sections" in data and not data.get("diagram") and not data.get("mockups"):
            for title, content in data["sections"]:
                doc.add_heading(title, 2)
                if isinstance(content, list):
                    for item in content: doc.add_paragraph(item, style="List Bullet")
                else: doc.add_paragraph(content)
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    r = p.add_run("SI-DISIPLIN — Satu kebiasaan baik, satu langkah kemajuan.")
    r.bold = True; r.font.color.rgb = RGBColor.from_string(GREEN)
    doc.save(OUT / "manual_book_si_disiplin.docx")


html = build_html()
edge = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
pdf = OUT / "manual_book_si_disiplin.pdf"
subprocess.run([str(edge), "--headless", "--disable-gpu", "--no-first-run", "--no-pdf-header-footer", f"--print-to-pdf={pdf}", html.as_uri()], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
build_docx()
check = fitz.open(pdf)
if len(check) < 10:
    raise RuntimeError(f"PDF only contains {len(check)} pages; expected a full manual.")
print(f"Created {pdf} ({len(check)} pages) and {OUT / 'manual_book_si_disiplin.docx'}")
