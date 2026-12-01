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

function bukaBox(jenis) {
  const boxRegister = document.getElementById("box-register");
  const boxLogin = document.getElementById("box-login");
  const boxUbah = document.getElementById("box-ubah-password");

  const pesanList = ["reg-error", "reg-sukses", "login-error", "ubah-error", "ubah-sukses"];
  pesanList.forEach(sembunyikanPesan);

  boxRegister.style.display = jenis === "register" ? "block" : "none";
  boxLogin.style.display = jenis === "login" ? "block" : "none";
  boxUbah.style.display = jenis === "ubah-password" ? "block" : "none";

  if (jenis === "register") {
    document.getElementById("reg-username").value = "";
    document.getElementById("reg-password").value = "";
    document.getElementById("reg-konfirmasi").value = "";
    document.getElementById("reg-username").focus();
  } else if (jenis === "login") {
    document.getElementById("login-username").focus();
  } else if (jenis === "ubah-password") {
    document.getElementById("ubah-username").value = "";
    document.getElementById("ubah-pass-lama").value = "";
    document.getElementById("ubah-pass-baru").value = "";
    document.getElementById("ubah-pass-konfirmasi").value = "";
    document.getElementById("ubah-username").focus();
  }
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
  setTimeout(() => {
    window.location.href = "index.html";
  }, 900);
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
    window.location.href = "index.html";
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
  bukaBox("login");
});
