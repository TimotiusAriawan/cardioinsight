import Script from "next/script";
import { Assessment } from "./assessment";

export default function Home() {
  return (
    <>
      <a className="skip" href="#predict">Lewati ke assessment</a>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand" href="#home"><span className="brand-mark" aria-hidden="true">♥</span>CardioInsight<span className="brand-dot">.</span></a>
          <nav aria-label="Navigasi utama">
            <a href="#home">Beranda</a><a href="#predict">Assessment</a><a href="#about">Tentang AI</a><a href="#meet">Meet PIP</a>
          </nav>
          <a className="button button-small header-cta" href="#predict">Mulai cek</a>
        </div>
      </header>
      <main>
        <section className="shell hero" id="home" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="kicker"><span className="pulse-mark" aria-hidden="true"></span> Eksplorasi AI kardiovaskular</p>
            <h1 id="hero-title"><span className="word">Kenali</span> <span className="word coral">jantung</span> <span className="word last-line">lebih dekat<span className="coral">.</span></span></h1>
            <p className="hero-description">Jelajahi data kardiovaskular dan cara membacanya bersama PIP, teman kecilmu di CardioInsight.</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#predict">Mulai assessment</a>
              <a className="text-link" href="#meet">Kenalan dengan PIP</a>
            </div>
          </div>
          <figure className="hero-art">
            <div className="hero-disc" aria-hidden="true"></div>
            <span className="sticker sticker-pulse float" aria-hidden="true"><i className="pulse-mark"></i></span>
            <span className="sticker sticker-plus float" aria-hidden="true">✚</span>
            <span className="sticker sticker-star float" aria-hidden="true">✦</span>
            <span className="hero-spark float" aria-hidden="true">✧</span>
            <canvas id="pip-hero" width="560" height="560" role="img" aria-label="PIP, jantung anatomis kartun dengan sarung tangan krem dan sepatu teal, berjalan masuk lalu melambaikan tangan."></canvas>
            <figcaption><strong>PIP</strong><span>The Heart Companion</span></figcaption>
          </figure>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            <span>♥ &nbsp; 12 INPUT PROFIL &nbsp; ✦ &nbsp; EKSPLORASI MODEL &nbsp; ✦ &nbsp; KENALI FAKTOR &nbsp; ✦ &nbsp; BELAJAR BERSAMA PIP &nbsp; ✦ &nbsp;</span>
            <span>♥ &nbsp; 12 INPUT PROFIL &nbsp; ✦ &nbsp; EKSPLORASI MODEL &nbsp; ✦ &nbsp; KENALI FAKTOR &nbsp; ✦ &nbsp; BELAJAR BERSAMA PIP &nbsp; ✦ &nbsp;</span>
          </div>
        </div>

        <section className="shell section assessment" id="predict" aria-labelledby="predict-title">
          <div className="section-intro">
            <div><p className="kicker">Assessment</p><h2 id="predict-title">Kenali profil kesehatan<span className="coral">.</span></h2></div>
            <p>Isi nama panggilan, pengukuran, dan kebiasaan untuk melihat hasil model. Nama panggilan hanya ditampilkan di halaman ini.</p>
          </div>
          <div className="assessment-grid">
            <aside className="profile-aside reveal">
              <span className="profile-icon" aria-hidden="true"><span className="pulse-mark"></span></span>
              <h3>Satu profil, tiga langkah.</h3>
              <p>Isi profil, masukkan hasil pengukuran, lalu jawab pertanyaan tentang kebiasaan.</p>
              <button className="button button-small button-light" type="button" id="load-example" disabled>Muat profil contoh</button>
              <p id="example-status" className="example-status" role="status"></p>
            </aside>
            <div className="assessment-panel">
              <form id="assessment-form" noValidate autoComplete="off">
                <div className="form-header">
                  <div><strong>Profil kardiovaskular</strong><p id="form-progress-text">Tahap 1 dari 3</p></div>
                  <progress id="form-progress" aria-label="Kemajuan assessment" max="3" value="1"></progress>
                </div>
                <div id="assessment-steps"></div>
                <p className="form-error" id="form-error" role="alert" hidden></p>
                <div className="form-actions">
                  <button className="button button-light" type="button" id="back-step" hidden>Kembali</button>
                  <button className="button button-primary" type="submit" id="next-step" disabled>Lanjut</button>
                </div>
              </form>
              <section id="lab" className="lab" hidden aria-labelledby="lab-title">
                <div className="lab-drawing" aria-hidden="true">
                  <span className="lab-gear gear-one">⚙</span><span className="lab-gear gear-two">⚙</span>
                  <span className="lab-wire wire-left"></span><span className="lab-wire wire-right"></span>
                  <div className="lab-device device-left"><i></i><b></b><b></b></div>
                  <div className="lab-monitor"><div className="lab-screen"><span>♥</span><i className="pulse-mark"></i><b></b></div><div className="lab-lights"><i></i><i></i><i></i></div></div>
                  <div className="lab-device device-right"><i></i><b></b><b></b></div>
                </div>
                <h3 id="lab-title" tabIndex={-1}>PIP&apos;s AI Lab</h3>
                <p role="status">Sedang menganalisis profil?</p>
                <progress className="lab-progress" id="lab-progress" aria-label="Menunggu hasil model"></progress>
              </section>
              <section id="results" className="results" hidden aria-labelledby="results-title">
                <p className="kicker">Ringkasan kesehatan jantung</p>
                <h3 id="results-title" tabIndex={-1}>Hasil prediksi</h3>
                <div className="score-card">
                  <p>Perkiraan model untuk penyakit jantung dan pembuluh darah</p>
                  <strong data-testid="probability"></strong>
                  <p data-testid="class"></p>
                </div>
                <p className="results-copy">Persentase ini adalah skor model berdasarkan pola data. Hasil ini tidak menentukan diagnosis atau peluang terkena penyakit di masa depan.</p>
                <a className="text-link" href="#panduan-kelas">Pahami hasil dan langkah berikutnya</a>
                <div className="form-actions result-actions">
                  <button className="button button-light" type="button" id="edit-profile">Ubah profil</button>
                  <button className="button button-small" type="button" id="reset-profile">Mulai ulang</button>
                </div>
              </section>
            </div>
          </div>
        </section>

        <section className="shell section health-guide" id="panduan" aria-labelledby="guide-title">
          <p className="kicker">Panduan kesehatan</p>
          <h2 id="guide-title">Ingin tahu lebih lanjut?</h2>
          <div className="health-grid">
            <article><h3>Apa itu CVD?</h3><p>CVD adalah kelompok penyakit jantung dan pembuluh darah, termasuk penyakit jantung koroner dan stroke.</p><a className="text-link" href="https://www.who.int/health-topics/cardiovascular-diseases">Baca panduan WHO</a></article>
            <article><h3>Cara membaca tekanan darah</h3><p>Misalnya 120/80 mmHg. Angka atas (sistolik) mengukur tekanan saat jantung berdetak. Angka bawah (diastolik) mengukur tekanan di antara detak. mmHg adalah satuan tekanan.</p><a className="text-link" href="https://www.nhlbi.nih.gov/health/coronary-heart-disease/diagnosis">Penjelasan dari NIH</a></article>
            <article><h3>Kolesterol dan gula darah</h3><p>Kolesterol adalah zat berlemak dalam darah. Glukosa adalah gula dalam darah. Untuk memilih kategori, ikuti keterangan pada hasil pemeriksaan.</p></article>
            <article id="panduan-kelas"><h3>Arti kelas 0 dan 1</h3><p><strong>Kelas 0:</strong> Skor di bawah ambang model. Pemeriksaan rutin tetap berguna.</p><p><strong>Kelas 1:</strong> Skor mencapai ambang model. Jika memakai hasil pengukuran sendiri, diskusikan dengan tenaga kesehatan.</p><p>Model hanya punya dua kelas. Angkanya bukan tingkat keparahan. Aktivitas fisik yang sesuai, pola makan seimbang, dan menghindari rokok membantu menjaga kesehatan jantung.</p></article>
          </div>
        </section>

        <section className="about-band" id="about" aria-labelledby="about-title">
          <div className="shell section">
            <div className="section-intro">
              <div><p className="kicker">Tentang AI</p><h2 id="about-title">Dari data ke penjelasan<span className="coral">.</span></h2></div>
              <p>CardioInsight menganalisis 11 indikator profil dengan model CatBoost untuk mengenali pola yang berkaitan dengan penyakit kardiovaskular.</p>
            </div>
            <div className="bento">
              <article className="tile tile-wide reveal">
                <div><h3>Input ke model</h3><p>Profil, indikator, dan kebiasaan merupakan tiga kelompok informasi yang digunakan dalam eksperimen.</p></div>
                <div className="mini-monitor" aria-hidden="true"><span className="pulse-mark"></span><i></i><i></i><i></i></div>
              </article>
              <article className="tile tile-gold reveal"><strong className="metric"><span className="metric-value" data-value="11">11</span></strong><h3>Input sumber</h3><p>Indikator kesehatan yang dianalisis oleh model.</p></article>
              <article className="tile tile-coral reveal"><strong className="metric"><span className="metric-value" data-value="14001">14.001</span></strong><h3>Catatan uji</h3><p>Data yang dipisahkan untuk evaluasi studi.</p></article>
              <article className="tile tile-teal reveal"><strong className="metric"><span className="metric-value" data-value="72.54">72,54</span>%</strong><h3>Akurasi uji studi</h3><p>Angka yang dilaporkan pada data sumber terpisah.</p></article>
              <article className="tile tile-paper reveal"><h3>Baca konteks</h3><p>Evaluasi memakai data dari sumber yang sama dengan pelatihan. Model belum divalidasi untuk penggunaan klinis.</p><a className="text-link" href="https://www.kaggle.com/datasets/sulianova/cardiovascular-disease-dataset">Lihat dataset sumber</a></article>
            </div>
          </div>
        </section>

        <section className="shell section meet" id="meet" aria-labelledby="meet-title">
          <div className="meet-view reveal">
            <div className="viewer-stage"><canvas id="pip-vinyl" width="440" height="440" role="img" aria-label="Figur vinil PIP yang dapat dilihat dari delapan sudut."></canvas></div>
            <label htmlFor="toy-angle">Sudut figur</label>
            <input type="range" id="toy-angle" min="0" max="315" step="45" defaultValue="0" />
            <button type="button" id="toy-spin" className="button button-small button-light" aria-pressed="true">Jeda putaran</button>
          </div>
          <div className="meet-copy"><p className="kicker">The Heart Companion</p><h2 id="meet-title">Meet PIP<span className="coral">.</span></h2><p>Ramah dan selalu ingin tahu, PIP menemanimu menelusuri data kardiovaskular, satu langkah pada satu waktu.</p><a className="button button-primary" href="#predict">Jelajahi bersama PIP</a></div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell footer-inner">
          <a className="brand" href="#home"><span className="brand-mark" aria-hidden="true">♥</span>CardioInsight<span className="brand-dot">.</span></a>
          <button className="button button-small button-light" type="button" id="motion-switch" aria-pressed="false">Jeda animasi</button>
          <a href="#home" className="text-link">Kembali ke atas</a>
        </div>
      </footer>
      <Assessment />
      <Script src="/pip.js" strategy="afterInteractive" />
    </>
  );
}
