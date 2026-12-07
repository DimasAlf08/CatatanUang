// Jika sudah login, langsung arahkan ke dashboard
if (localStorage.getItem("isLoggedIn") === "true") {
  window.location.href = "index.html";
}

function ambilDaftarAkun() {
  const data = localStorage.getItem("akunPengguna");
  if (data) {
    try {
      return JSON.parse(data);
    } catch (e) {
      return null;
    }
  }
  return null;
}

function simpanAkun(username, password) {
  const akun = { username: username.toLowerCase().trim(), password };
  localStorage.setItem("akunPengguna", JSON.stringify(akun));
  localStorage.setItem("userPassword", password);
}

function sembunyikanPesan(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove("show");
  }
}

function tampilkanPesanAuth(id, pesan) {
  const el = document.getElementById(id);
  if (el) {
    if (pesan) el.textContent = pesan;
    el.classList.add("show");
  }
}

const ID_BOX = {
  login: "box-login",
  register: "box-register",
  "ubah-password": "box-ubah-password",
};

function siapkanIsiBox(jenis) {
  if (jenis === "register") {
    ["reg-username", "reg-password", "reg-konfirmasi"].forEach((id) => (document.getElementById(id).value = ""));
    perbaruiMeterPassword();
  } else if (jenis === "ubah-password") {
    ["ubah-username", "ubah-pass-lama", "ubah-pass-baru", "ubah-pass-konfirmasi"].forEach(
      (id) => (document.getElementById(id).value = "")
    );
  }
}

function fokusBox(jenis) {
  const target = { login: "login-username", register: "reg-username", "ubah-password": "ubah-username" }[jenis];
  const el = document.getElementById(target);
  if (el) el.focus({ preventScroll: true });
}

let sedangFlip = false;

function bukaBox(jenis, tanpaAnimasi = false) {
  if (sedangFlip) return;
  const pesanList = ["reg-error", "reg-sukses", "login-error", "ubah-error", "ubah-sukses"];
  pesanList.forEach(sembunyikanPesan);

  const boxBaru = document.getElementById(ID_BOX[jenis]);
  const boxLama = Object.values(ID_BOX)
    .map((id) => document.getElementById(id))
    .find((el) => el && el.style.display !== "none" && el !== boxBaru);

  siapkanIsiBox(jenis);

  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (tanpaAnimasi || !boxLama || kurangiGerak) {
    Object.values(ID_BOX).forEach((id) => {
      document.getElementById(id).style.display = id === ID_BOX[jenis] ? "block" : "none";
    });
    fokusBox(jenis);
    return;
  }

  // Flip 3D: box lama berputar keluar, box baru berputar masuk
  sedangFlip = true;
  const arahMundur = jenis === "login";
  boxLama.classList.add(arahMundur ? "flip-out-back" : "flip-out");
  setTimeout(() => {
    boxLama.style.display = "none";
    boxLama.classList.remove("flip-out", "flip-out-back");
    boxBaru.style.display = "block";
    boxBaru.classList.add(arahMundur ? "flip-in-back" : "flip-in");
    setTimeout(() => {
      boxBaru.classList.remove("flip-in", "flip-in-back");
      sedangFlip = false;
      fokusBox(jenis);
    }, 480);
  }, 280);
}

function pergiKeDashboard() {
  try {
    sessionStorage.setItem("arahTransisi", "masuk");
  } catch (e) {}
  const shell = document.getElementById("auth-shell");
  if (shell) shell.classList.add("auth-leaving");
  setTimeout(() => {
    window.location.href = "index.html";
  }, 520);
}

function perbaruiMeterPassword() {
  const meter = document.getElementById("reg-meter");
  const input = document.getElementById("reg-password");
  if (!meter || !input) return;
  const v = input.value;
  let skor = 0;
  if (v.length >= 4) skor++;
  if (v.length >= 8) skor++;
  if (/[0-9]/.test(v) && /[a-zA-Z]/.test(v) && v.length >= 6) skor++;
  meter.dataset.skor = v ? String(Math.max(skor, 1)) : "0";
}

const IKON_MATA =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
const IKON_MATA_TUTUP =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22"></path></svg>';

function initTogglePassword() {
  document.querySelectorAll(".toggle-pass").forEach((btn) => {
    btn.innerHTML = IKON_MATA;
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      const tampil = input.type === "password";
      input.type = tampil ? "text" : "password";
      btn.innerHTML = tampil ? IKON_MATA_TUTUP : IKON_MATA;
      btn.setAttribute("aria-label", tampil ? "Sembunyikan password" : "Tampilkan password");
    });
  });
  const reg = document.getElementById("reg-password");
  if (reg) reg.addEventListener("input", perbaruiMeterPassword);
}

function initTiltShowcase() {
  const stage = document.getElementById("showcase-stage");
  const tilt = document.getElementById("showcase-tilt");
  if (!stage || !tilt) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const area = document.querySelector(".auth-showcase") || stage;
  area.addEventListener("mousemove", (e) => {
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / r.width;
    const y = (e.clientY - (r.top + r.height / 2)) / r.height;
    tilt.style.setProperty("--ry", `${Math.max(-1, Math.min(1, x)) * 18}deg`);
    tilt.style.setProperty("--rx", `${Math.max(-1, Math.min(1, -y)) * 14}deg`);
  });
  area.addEventListener("mouseleave", () => {
    tilt.style.setProperty("--ry", "0deg");
    tilt.style.setProperty("--rx", "0deg");
  });
}

function prosesDaftar() {
  const username = document.getElementById("reg-username").value.trim();
  const password = document.getElementById("reg-password").value;
  const konfirmasi = document.getElementById("reg-konfirmasi").value;

  sembunyikanPesan("reg-error");
  sembunyikanPesan("reg-sukses");

  if (!username) {
    tampilkanPesanAuth("reg-error", "Username tidak boleh kosong.");
    return;
  }

  if (password.length < 4) {
    tampilkanPesanAuth("reg-error", "Password minimal 4 karakter.");
    return;
  }

  if (password !== konfirmasi) {
    tampilkanPesanAuth("reg-error", "Konfirmasi password tidak cocok.");
    return;
  }

  simpanAkun(username, password);
  tampilkanPesanAuth("reg-sukses", "Akun berhasil dibuat. Mengalihkan ke dashboard...");

  localStorage.setItem("isLoggedIn", "true");
  setTimeout(pergiKeDashboard, 700);
}

function prosesLogin() {
  const user = document.getElementById("login-username").value.toLowerCase().trim();
  const pass = document.getElementById("login-password").value;

  sembunyikanPesan("login-error");

  const akunTersimpan = ambilDaftarAkun();
  let loginBerhasil = false;

  if (akunTersimpan) {
    if (akunTersimpan.username === user && akunTersimpan.password === pass) {
      loginBerhasil = true;
    }
  } else {
    const defaultUser = "dimas";
    const defaultPass = localStorage.getItem("userPassword") || "alfianto";
    if (user === defaultUser && pass === defaultPass) {
      loginBerhasil = true;
    }
  }

  if (loginBerhasil) {
    localStorage.setItem("isLoggedIn", "true");
    pergiKeDashboard();
  } else {
    tampilkanPesanAuth("login-error", "Username atau password salah.");
    const box = document.getElementById("box-login");
    if (box) {
      box.classList.remove("shake");
      void box.offsetWidth;
      box.classList.add("shake");
    }
  }
}

function prosesUbahPassword() {
  const username = document.getElementById("ubah-username").value.toLowerCase().trim();
  const passLama = document.getElementById("ubah-pass-lama").value;
  const passBaru = document.getElementById("ubah-pass-baru").value;
  const passKonfirmasi = document.getElementById("ubah-pass-konfirmasi").value;

  sembunyikanPesan("ubah-error");
  sembunyikanPesan("ubah-sukses");

  const akunTersimpan = ambilDaftarAkun();
  const validUser = akunTersimpan ? akunTersimpan.username : "dimas";
  const validPass = akunTersimpan ? akunTersimpan.password : (localStorage.getItem("userPassword") || "alfianto");

  if (username !== validUser) {
    tampilkanPesanAuth("ubah-error", "Username tidak sesuai.");
    return;
  }

  if (passLama !== validPass) {
    tampilkanPesanAuth("ubah-error", "Password lama tidak sesuai.");
    return;
  }

  if (!passBaru || passBaru.length < 4) {
    tampilkanPesanAuth("ubah-error", "Password baru minimal 4 karakter.");
    return;
  }

  if (passBaru !== passKonfirmasi) {
    tampilkanPesanAuth("ubah-error", "Konfirmasi password baru tidak cocok.");
    return;
  }

  simpanAkun(username, passBaru);
  tampilkanPesanAuth("ubah-sukses", "Password berhasil diubah. Silakan masuk kembali.");

  setTimeout(() => {
    bukaBox("login");
    document.getElementById("login-username").value = username;
    document.getElementById("login-password").value = "";
    document.getElementById("login-password").focus();
  }, 1100);
}

document.addEventListener("DOMContentLoaded", () => {
  initTogglePassword();
  initTiltShowcase();
  bukaBox("login", true);
});
