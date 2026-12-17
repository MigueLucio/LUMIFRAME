"use strict";

const { imagenes, descripciones, destinos } = configuracionLumiframe;

for (const enlace of document.querySelectorAll("[data-destino]")) {
  const destino = destinos[enlace.dataset.destino]?.trim();
  if (destino) {
    enlace.setAttribute("href", destino);
    enlace.removeAttribute("role");
    enlace.removeAttribute("aria-disabled");
  }
}

const navegacion = document.querySelector(".site-nav");
const botonMenu = navegacion.querySelector(".menu-toggle");
const menu = navegacion.querySelector(".site-nav__links");
const menuMovil = window.matchMedia("(max-width: 56rem)");

function mostrarMenu(abierto) {
  botonMenu.setAttribute("aria-expanded", String(abierto));
  menu.classList.toggle("is-open", abierto);
}

navegacion.classList.add("is-enhanced");
botonMenu.hidden = false;

const cabeceraPortada = navegacion.closest(".site-header--over-hero");
if (cabeceraPortada) {
  const ajustarAltura = () => {
    document.documentElement.style.setProperty("--home-nav-height", `${cabeceraPortada.offsetHeight}px`);
  };
  const actualizarFondo = () => cabeceraPortada.classList.toggle("is-over-photo", window.scrollY <= 16);

  ajustarAltura();
  cabeceraPortada.classList.add("is-overlay");
  actualizarFondo();
  new ResizeObserver(ajustarAltura).observe(cabeceraPortada);
  window.addEventListener("scroll", actualizarFondo, { passive: true });
  window.addEventListener("pageshow", actualizarFondo);
}

botonMenu.addEventListener("click", () => {
  const abierto = !menu.classList.contains("is-open");
  mostrarMenu(abierto);
  if (abierto) botonMenu.focus({ preventScroll: true });
});
menuMovil.addEventListener("change", () => mostrarMenu(false));

navegacion.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && menu.classList.contains("is-open")) {
    mostrarMenu(false);
    botonMenu.focus();
  }
});

document.addEventListener("click", (evento) => {
  if (menu.classList.contains("is-open") && !navegacion.contains(evento.target)) {
    mostrarMenu(false);
  }
});

const formularioContacto = document.querySelector(".contact-form");
if (formularioContacto) {
  const correoLumiframe = document.querySelector("#correo-lumiframe");
  const mensaje = formularioContacto.elements.namedItem("mensaje");
  const servicio = formularioContacto.elements.namedItem("servicio");
  const servicioSolicitado = new URLSearchParams(window.location.search).get("servicio");
  if ([...servicio.options].some((opcion) => opcion.value === servicioSolicitado)) {
    servicio.value = servicioSolicitado;
  }

  mensaje.addEventListener("input", () => mensaje.setCustomValidity(""));
  formularioContacto.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const texto = mensaje.value.trim();
    if (!texto) {
      mensaje.setCustomValidity("Escribe un mensaje.");
      mensaje.reportValidity();
      return;
    }

    const datos = new FormData(formularioContacto);
    const asunto = encodeURIComponent("Consulta desde Lumiframe");
    const lineas = [
      `Nombre: ${datos.get("nombre").trim()}`,
      `Correo: ${datos.get("correo").trim()}`,
    ];
    if (servicio.value) lineas.push("Servicio: " + servicio.selectedOptions[0].textContent.trim());
    lineas.push("", texto.replace(/\r?\n/g, "\r\n"));
    const cuerpo = encodeURIComponent(lineas.join("\r\n"));

    window.location.href = `${correoLumiframe.href}?subject=${asunto}&body=${cuerpo}`;
  });

  formularioContacto.querySelector("[type=submit]").disabled = false;
}

for (const comparador of document.querySelectorAll(".comparison")) {
  const control = comparador.querySelector(".comparison__input");

  function actualizarComparador() {
    const antes = control.valueAsNumber;
    comparador.style.setProperty("--reveal", `${antes}%`);
    // Compensa el espacio que reserva el control nativo en ambos extremos.
    comparador.style.setProperty("--edge-weight", 0.5 - antes / 100);
    comparador.dataset.limit = antes === 0 ? "min" : antes === 100 ? "max" : "";
    control.setAttribute("aria-valuetext", `${antes} % antes, ${100 - antes} % después`);
  }

  control.addEventListener("input", actualizarComparador);
  actualizarComparador();
}

for (const imagen of document.querySelectorAll("[data-imagen]")) {
  const nombre = imagen.dataset.imagen;
  const fuente = imagenes[nombre];
  const ruta = (typeof fuente === "string" ? fuente : fuente?.src)?.trim();
  const botonFoto = imagen.closest(".gallery__item");

  if (botonFoto) {
    const descripcion = descripciones[nombre]?.trim();
    if (descripcion) {
      imagen.alt = descripcion;
      botonFoto.setAttribute("aria-label", `Ampliar foto: ${descripcion}`);
    } else if (!imagen.alt) {
      imagen.alt = `Fotografía ${nombre.replace("imagenGaleria", "")} de la galería`;
    }
  }

  if (ruta) {
    imagen.addEventListener("load", () => {
      imagen.hidden = false;
      if (botonFoto) botonFoto.disabled = false;
    });
    if (fuente?.srcset) {
      imagen.sizes = "100vw";
      imagen.srcset = fuente.srcset;
    }
    imagen.src = ruta;
  }
}

const columnasAudiovisual = document.querySelectorAll(".audiovisual-mosaic__column");
if (columnasAudiovisual.length) {
  const alturas = Array.from(columnasAudiovisual, () => 0);
  configuracionLumiframe.videosAudiovisuales.forEach(({ titulo, src, formato, portada }, indice) => {
    const caja = document.createElement("div");
    caja.className = "audiovisual-mosaic__video";
    caja.dataset.formato = formato;
    caja.style.order = indice;

    if (src) {
      const video = document.createElement("video");
      video.controls = true;
      video.preload = "none";
      video.playsInline = true;
      if (portada) video.poster = portada;
      video.src = src;
      video.setAttribute("aria-label", titulo);
      caja.append(video);
    } else {
      caja.textContent = titulo;
    }

    const columna = alturas.indexOf(Math.min(...alturas));
    columnasAudiovisual[columna].append(caja);
    // Estima la altura de cada caja en función del ancho común de las columnas.
    alturas[columna] += formato === "vertical" ? 16 / 9 : 9 / 16;
  });
}

const galeria = document.querySelector("[data-galeria]");
const visor = document.querySelector(".viewer");

if (galeria && visor) {
  const imagenAmpliada = visor.querySelector(".viewer__image");
  let botonFotoActivo;

  galeria.addEventListener("click", (evento) => {
    const botonFoto = evento.target.closest(".gallery__item");
    if (!botonFoto || botonFoto.disabled) return;

    const imagen = botonFoto.querySelector("img");
    botonFotoActivo = botonFoto;
    imagenAmpliada.alt = imagen.alt;
    imagenAmpliada.src = imagen.currentSrc || imagen.src;
    visor.showModal();

    const rutaAmpliada = imagenes[imagen.dataset.imagen]?.ampliada;
    if (rutaAmpliada) {
      const detalle = new Image();
      detalle.addEventListener("load", () => {
        if (visor.open && botonFotoActivo === botonFoto) imagenAmpliada.src = detalle.src;
      }, { once: true });
      detalle.src = rutaAmpliada;
    }
  });

  visor.addEventListener("click", (evento) => {
    if (evento.target === visor) visor.close();
  });

  visor.addEventListener("close", () => {
    if (visor.open) return;
    imagenAmpliada.removeAttribute("src");
    botonFotoActivo?.focus({ preventScroll: true });
    botonFotoActivo = undefined;
  });
}
