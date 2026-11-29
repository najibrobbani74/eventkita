function switchTab(tab) {
  const isLogin = tab === "login";
  $$(".auth-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $("#form-login").classList.toggle("hidden", !isLogin);
  $("#form-register").classList.toggle("hidden", isLogin);
  $("#auth-title").textContent = isLogin ? "Selamat datang kembali" : "Buat akun baru";
  $("#auth-subtitle").textContent = isLogin
    ? "Masuk untuk melanjutkan ke event favoritmu."
    : "Cukup satu akun untuk semua event kampus.";
}

function afterLogin(session) {
  const next = new URLSearchParams(location.search).get("next");
  if (next) {
    window.location.href = next;
    return;
  }
  window.location.href = session.role === "mahasiswa" ? "index.html" : "organizer.html";
}

document.addEventListener("DOMContentLoaded", () => {
  if (location.hash === "#daftar") switchTab("register");

  $$(".auth-tabs button").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  $("#form-login").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("#login-submit");
    button.disabled = true;
    button.textContent = "Memproses...";
    try {
      const result = await API.login({
        email: $("#login-email").value.trim(),
        password: $("#login-password").value,
        role: $("#login-role").value,
      });
      setSession(result.data);
      toast(`Halo, ${result.data.user.name.split(" ")[0]}!`);
      setTimeout(() => afterLogin(result.data), 400);
    } catch (error) {
      toast(error.message, "error");
      button.disabled = false;
      button.textContent = "Masuk";
    }
  });

  $("#form-register").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = $("#register-submit");
    button.disabled = true;
    button.textContent = "Membuat akun...";
    try {
      const result = await API.createAttendee({
        name: $("#reg-name").value.trim(),
        nim: $("#reg-nim").value.trim(),
        email: $("#reg-email").value.trim(),
        faculty: $("#reg-faculty").value,
        password: $("#reg-password").value,
      });
      setSession({ user: result.data.user, role: "mahasiswa", token: null });
      toast("Akun berhasil dibuat.");
      setTimeout(() => afterLogin({ role: "mahasiswa" }), 500);
    } catch (error) {
      toast(error.message, "error");
      button.disabled = false;
      button.textContent = "Buat Akun";
    }
  });
});
