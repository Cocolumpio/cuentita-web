// Cuentita · a donde llegan los enlaces de los correos (confirmar cuenta y cambiar contraseña).
// Supabase manda los datos después del «#», que el navegador nunca envía a ningún servidor.
(() => {
  "use strict";
  const API = "https://pvzpfineygypzyhzldjs.supabase.co/auth/v1/";
  const LLAVE = "sb_publishable_-mIuKSOzeu4wNl2S-I3yUg_-r-dESd-"; // pública por diseño: no abre nada sin sesión
  const $ = (id) => document.getElementById(id);
  const muestra = (cual) => {
    for (const s of document.querySelectorAll("section")) s.hidden = s.id !== cual;
  };

  const datos = new URLSearchParams(location.hash.slice(1));
  const consulta = new URLSearchParams(location.search);
  // Lo primero: quitar la sesión de la barra y del historial.
  history.replaceState(null, "", location.pathname);

  const token = datos.get("access_token");
  const tipo = datos.get("type");

  const pide = (ruta, metodo, cuerpo) => fetch(API + ruta, {
    method: metodo,
    headers: { apikey: LLAVE, Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    credentials: "omit",
    cache: "no-store",
  });

  if (datos.has("error") || consulta.has("error")) return muestra("vencido");
  if (!token) return muestra(datos.has("message") ? "confirmado" : "nada");
  if (tipo !== "recovery") {
    muestra("confirmado");
    pide("logout?scope=local", "POST").catch(() => {}); // esta página no necesita sesión
    return;
  }

  muestra("nueva");
  const aviso = $("aviso"), boton = $("guardar");
  $("forma").addEventListener("submit", async (e) => {
    e.preventDefault();
    aviso.textContent = "";
    const nueva = $("una").value;
    if (nueva.length < 8 || !/[A-Za-z]/.test(nueva) || !/[0-9]/.test(nueva)) {
      aviso.textContent = "Usa al menos 8 caracteres, con letras y números.";
      return;
    }
    if (nueva !== $("otra").value) { aviso.textContent = "Las dos contraseñas no son iguales."; return; }
    boton.disabled = true;
    try {
      const r = await pide("user", "PUT", { password: nueva });
      if (r.ok) {
        $("forma").reset();
        await pide("logout?scope=global", "POST").catch(() => {});
        return muestra("cambiada");
      }
      const j = await r.json().catch(() => ({}));
      if (j.error_code === "same_password") aviso.textContent = "Esa ya es tu contraseña. Escribe una distinta.";
      else if (j.error_code === "weak_password") aviso.textContent = "Esa contraseña es muy débil. Prueba con otra más larga.";
      else if (r.status === 401 || r.status === 403) return muestra("vencido");
      else aviso.textContent = "No se pudo cambiar. Espera un momento y vuelve a intentar.";
    } catch {
      aviso.textContent = "Sin conexión. Revisa tu internet y vuelve a intentar.";
    } finally {
      boton.disabled = false;
    }
  });
})();
