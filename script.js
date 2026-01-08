// Link Apps Script terbaru Anda
const scriptURL = 'https://script.google.com/macros/s/AKfycbxb73BZDgj9lTBT3IiyLnKy2bWHS0V7koqUsTYi69N3Pk0RNNGYlFHoWlQVmGsXU969/exec';

// Koordinat Rumah Quran (Batam)
const LAT_RUMAH_QURAN = 1.123164243865441; 
const LON_RUMAH_QURAN = 104.09328995153068;

// --- 1. NAVIGASI TAMPILAN ---
function showRegister() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
    document.getElementById('form-title').innerText = "Daftar Guru";
}

function showLogin() {
    document.getElementById('login-form').style.display = 'block';
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('form-title').innerText = "Login Guru";
}

// --- 2. LOGIKA PENDAFTARAN ---
document.getElementById('register-form').addEventListener('submit', e => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const nama = document.getElementById('reg-nama').value;
    const pass = document.getElementById('reg-pass').value;

    if (pass !== document.getElementById('reg-confirm-pass').value) {
        alert("Password tidak cocok!"); return;
    }

    btn.innerText = "Mengecek Database...";
    btn.disabled = true;

    fetch(scriptURL, { 
        method: 'POST', 
        body: JSON.stringify({
            action: 'register',
            nama: nama,
            program: document.getElementById('reg-program').value,
            password: pass
        }) 
    })
    .then(res => res.text())
    .then(response => {
        btn.disabled = false;
        btn.innerText = "Daftar Sekarang";
        if (response === "Terdaftar") {
            alert("⚠️ Nama '" + nama + "' sudah terdaftar!");
        } else if (response === "Berhasil") {
            alert("✅ Pendaftaran Berhasil! Silakan masuk.");
            showLogin();
        }
    })
    .catch(err => {
        btn.disabled = false;
        alert("Gagal terhubung ke server.");
    });
});

// --- 3. LOGIKA LOGIN ---
// --- 3. LOGIKA LOGIN (DENGAN FITUR SIMPAN OTOMATIS) ---
document.getElementById('login-form').addEventListener('submit', e => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const nama = document.getElementById('login-nama').value;
    const pass = document.getElementById('login-pass').value;

    btn.innerText = "Mengecek...";
    btn.disabled = true;

    fetch(scriptURL, { 
        method: 'POST', 
        body: JSON.stringify({ action: 'login', nama: nama, password: pass }) 
    })
    .then(res => res.text())
    .then(response => {
        btn.innerText = "Masuk";
        btn.disabled = false;
        
        if (response === "Success") {
            // SIMPAN KE MEMORI HP
            localStorage.setItem('guru_nama', nama);
            localStorage.setItem('guru_pass', pass);

            // Masuk ke halaman absen
            document.querySelector('.container').style.display = 'none'; 
            document.getElementById('absensi-page').style.display = 'block';
            document.getElementById('nama-absen').value = nama;
            cekLokasiGuru(); 
        } else {
            alert("Nama atau Password salah!");
        }
    });
});

// --- 4. GEOLOCATION & BYPASS LOGIKA ---
function hitungJarak(lat1, lon1, lat2, lon2) {
    const R = 6371000; 
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function cekLokasiGuru() {
    const statusElt = document.getElementById('status-lokasi');
    const btnAbsen = document.getElementById('btn-absen');
    const ket = document.getElementById('keterangan').value; // Ambil nilai dropdown Keterangan

    // FITUR BYPASS: Jika Izin atau Sakit, abaikan GPS
    if (ket === "Izin" || ket === "Sakit") {
        statusElt.innerText = "✅ Status " + ket + ": Lokasi dilewati.";
        statusElt.style.color = "#2196F3";
        btnAbsen.disabled = false;
        return; 
    }

    if (!navigator.geolocation) {
        statusElt.innerText = "GPS tidak didukung.";
        return;
    }

    navigator.geolocation.getCurrentPosition((position) => {
        const jarak = hitungJarak(position.coords.latitude, position.coords.longitude, LAT_RUMAH_QURAN, LON_RUMAH_QURAN);
        if (jarak <= 50) {
            statusElt.innerText = "✅ Anda di lokasi (" + Math.round(jarak) + "m)";
            statusElt.style.color = "green";
            btnAbsen.disabled = false;
        } else {
            statusElt.innerText = "❌ Terlalu jauh: " + Math.round(jarak) + "m (Max 50m)";
            statusElt.style.color = "red";
            btnAbsen.disabled = true;
        }
    }, (err) => {
        statusElt.innerText = "❌ GPS tidak aktif/diizinkan.";
        statusElt.style.color = "red";
    });
}

// Jalankan cek lokasi setiap kali dropdown keterangan berubah
document.getElementById('keterangan').addEventListener('change', cekLokasiGuru);

// --- 5. LOGIKA KIRIM ABSEN (ANTI-DOUBLE) ---
document.getElementById('absensi-form').addEventListener('submit', e => {
    e.preventDefault();
    const btn = document.getElementById('btn-absen');
    const isGanti = document.getElementById('cek-pengganti').checked;
    
    // Simpan nilai keterangan sebelum form di-reset/reload
    const statusTerpilih = document.getElementById('keterangan').value;
    const namaGuru = document.getElementById('nama-absen').value;

    btn.innerText = "Memproses...";
    btn.disabled = true;

    const payload = {
        action: 'absen',
        nama: namaGuru,
        keterangan: statusTerpilih,
        program_pengganti: isGanti ? document.getElementById('program-pengganti').value : ""
    };

    fetch(scriptURL, { 
        method: 'POST', 
        body: JSON.stringify(payload) 
    })
    .then(res => res.text())
    .then(jawaban => {
        if (jawaban.trim() === "Double") {
            alert("⚠️ MAAF! Anda sudah absen hari ini. Gunakan fitur 'Ganti Guru' jika ingin absen lagi.");
            btn.innerText = "Kirim Absen";
            btn.disabled = false;
        } else {
            alert("✅ Absensi Berhasil Disimpan!");

            // --- FITUR NOTIFIKASI WHATSAPP (CARA 1) ---
            if (statusTerpilih === "Izin" || statusTerpilih === "Sakit") {
                const nomorAdmin = "6282374667514"; // Pastikan sudah benar
                
                // Menyusun pesan yang rapi dengan format WhatsApp (bold menggunakan *)
                let pesan = `*NOTIFIKASI ABSENSI RUMAH QURAN*\n\n`;
                pesan += `Assalamu'alaikum Admin,\n`;
                pesan += `Saya menginformasikan bahwa hari ini:\n\n`;
                pesan += `Nama: *${namaGuru}*\n`;
                pesan += `Status: *${statusTerpilih}*\n\n`;
                pesan += `Mohon maklum dan terima kasih.`;

                const urlWA = `https://wa.me/${nomorAdmin}?text=${encodeURIComponent(pesan)}`;
                
                // Membuka WhatsApp di tab baru
                window.open(urlWA, '_blank');
            }
            // ------------------------------------------

            location.reload();
        }
    })
    .catch(err => {
        alert("Koneksi gagal: " + err);
        btn.disabled = false;
    });
});



function toggleProgram() {
    const cek = document.getElementById('cek-pengganti');
    document.getElementById('form-program-tambahan').style.display = cek.checked ? 'block' : 'none';
}

function togglePassword(...ids) {
    ids.forEach(id => {
        const input = document.getElementById(id);
        if (input) input.type = (input.type === "password") ? "text" : "password";
    });
}

function lupaPassword() {
    const nama = document.getElementById('login-nama').value;
    const nomorAdmin = "6282374667514"; 
    let pesan = "Assalamu'alaikum Admin, saya ingin menanyakan password saya. Nama: " + (nama || "...");
    window.open(`https://wa.me/${nomorAdmin}?text=${encodeURIComponent(pesan)}`, '_blank');
}

// --- FUNGSI AUTO-FILL SAAT APLIKASI DIBUKA ---
window.onload = function() {
    const savedNama = localStorage.getItem('guru_nama');
    const savedPass = localStorage.getItem('guru_pass');

    if (savedNama && savedPass) {
        // Isi form login secara otomatis
        document.getElementById('login-nama').value = savedNama;
        document.getElementById('login-pass').value = savedPass;
        
        // Opsional: Jika ingin langsung login otomatis tanpa klik tombol, 
        // Anda bisa memanggil fungsi submit di sini. 
        // Tapi membiarkan mereka klik "Masuk" lebih aman.
    }
};

function logout() {
    if (confirm("Apakah Anda ingin keluar dan menghapus sandi tersimpan?")) {
        localStorage.removeItem('guru_nama');
        localStorage.removeItem('guru_pass');
        location.reload(); // Refresh aplikasi ke halaman login
    }
}