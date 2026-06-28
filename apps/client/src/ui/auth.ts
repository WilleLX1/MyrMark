import { api, ApiError } from "../api";
import { session, setToken } from "../session";

function clearApp(): HTMLElement {
  const app = document.getElementById("app")!;
  app.innerHTML = "";
  return app;
}

/** Visar inloggnings-/registreringsskärmen. Anropar onAuthed vid framgång. */
export function showAuth(onAuthed: () => void): void {
  const app = clearApp();
  let mode: "login" | "register" = "login";

  const overlay = document.createElement("div");
  overlay.className = "auth-overlay";
  app.appendChild(overlay);

  const render = () => {
    overlay.innerHTML = `
      <div class="auth-card">
        <h1>🐜 Myrmark</h1>
        <p class="tagline">Bygg din koloni. Erövra ytan. Överlev.</p>
        <div class="auth-tabs">
          <button data-mode="login" class="${mode === "login" ? "active" : ""}">Logga in</button>
          <button data-mode="register" class="${mode === "register" ? "active" : ""}">Skapa konto</button>
        </div>
        <div class="auth-error" style="display:none"></div>
        <form>
          ${
            mode === "register"
              ? `<div class="field"><label>Användarnamn</label><input name="username" autocomplete="username" /></div>
                 <div class="field"><label>E-post</label><input name="email" type="email" autocomplete="email" /></div>`
              : `<div class="field"><label>Användarnamn eller e-post</label><input name="identifier" autocomplete="username" /></div>`
          }
          <div class="field"><label>Lösenord</label><input name="password" type="password" autocomplete="${mode === "register" ? "new-password" : "current-password"}" /></div>
          <button type="submit" class="btn-primary">${mode === "login" ? "Logga in" : "Skapa koloni"}</button>
        </form>
      </div>`;

    overlay.querySelectorAll<HTMLButtonElement>(".auth-tabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mode as "login" | "register";
        render();
      });
    });

    const form = overlay.querySelector("form")!;
    const errorBox = overlay.querySelector<HTMLElement>(".auth-error")!;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const submit = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
      submit.disabled = true;
      errorBox.style.display = "none";
      try {
        const res =
          mode === "register"
            ? await api.register(
                String(data.get("username") ?? ""),
                String(data.get("email") ?? ""),
                String(data.get("password") ?? ""),
              )
            : await api.login(String(data.get("identifier") ?? ""), String(data.get("password") ?? ""));
        setToken(res.token);
        session.user = res.user;
        onAuthed();
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : "Något gick fel.";
        errorBox.textContent = msg;
        errorBox.style.display = "block";
        submit.disabled = false;
      }
    });
  };

  render();
}

/** Visar formuläret för att skapa en koloni. */
export function showCreateColony(onCreated: () => void): void {
  const app = clearApp();
  const overlay = document.createElement("div");
  overlay.className = "auth-overlay";
  overlay.innerHTML = `
    <div class="auth-card">
      <h1>Grunda din koloni</h1>
      <p class="tagline">Ge din nya myrkoloni ett namn. Drottningen väntar.</p>
      <div class="auth-error" style="display:none"></div>
      <form>
        <div class="field"><label>Koloninamn</label><input name="name" placeholder="t.ex. Ekstubben" /></div>
        <button type="submit" class="btn-primary">Grunda kolonin</button>
      </form>
    </div>`;
  app.appendChild(overlay);

  const form = overlay.querySelector("form")!;
  const errorBox = overlay.querySelector<HTMLElement>(".auth-error")!;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = String(new FormData(form).get("name") ?? "").trim();
    const submit = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
    submit.disabled = true;
    errorBox.style.display = "none";
    try {
      const state = await api.createColony(name);
      session.colony = state.colony;
      onCreated();
    } catch (err) {
      errorBox.textContent = err instanceof ApiError ? err.message : "Kunde inte skapa koloni.";
      errorBox.style.display = "block";
      submit.disabled = false;
    }
  });
}
