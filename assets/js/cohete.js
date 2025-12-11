document.addEventListener("DOMContentLoaded", () => {

    /* ===== AUDIO DEL JUEGO ===== */
    const audioJuego = document.getElementById("audioJuego");
    if (audioJuego) {
        audioJuego.volume = 0.35; // volumen bajo elegante
        audioJuego.play().catch(() => {
            // Si el navegador bloquea autoplay, lo ignoramos
        });
    }

    const capaJuego = document.querySelector(".capa-juego");
    const coheteContenedor = document.querySelector(".cohete-contenedor");
    const coheteImg = document.querySelector(".cohete-img");
    const colCohete = document.querySelector(".columna-cohete");
    const carriles = Array.from(document.querySelectorAll(".carril"));

    const parteAntesEl = document.getElementById("parteAntes");
    const parteDespuesEl = document.getElementById("parteDespues");
    const huecoConectorEl = document.querySelector(".texto-conector-vacio");
    const burbujaOracion = document.querySelector(".burbuja-oracion");

    const corazones = Array.from(document.querySelectorAll(".corazon"));
    const puntosEl = document.getElementById("puntosValor");

    const modalGameOver = document.getElementById("modalGameOver");
    const tituloGameOver = document.getElementById("tituloGameOver");
    const textoGameOver = document.getElementById("textoGameOver");
    const btnReintentar = document.getElementById("btnReintentar");
    const btnMenu = document.getElementById("btnMenu");

    const NUM_CARRILES = carriles.length;

    // ---------------------
    //  BANCO DE ORACIONES
    // ---------------------

    const RONDAS = [
        {
            conector: "además",
            frases: [
                { antes: "La nave tiene mucha energía,", despues: "cuenta con propulsores." },
                { antes: "Choppi lleva un buen traje,", despues: "de un intercomunicador." }
            ]
        },
        {
            conector: "pero",
            frases: [
                { antes: "MIAU intentó activar los motores", despues: "estaban dañados." },
                { antes: "Choppi se sujetó fuerte", despues: "se cayó por la turbulencia." },
                { antes: "MIAU encendió las luces", despues: "estas no funcionaban." }
            ]
        },
        {
            conector: "porque",
            frases: [
                { antes: "Choppi ajustó su casco", despues: "le faltaba oxígeno." },
                { antes: "MIAU activó la alarma", despues: "detectó un asteroide cerca." }
            ]
        },
        {
            conector: "y",
            frases: [
                { antes: "Choppi flotó", despues: "voló rápido por todo el espacio sideral." },
                { antes: "MIAU detectó", despues: "destruyó el gran asteroide." },
                { antes: "Choppi activó la mina", despues: "el láser para destruir la roca." }
            ]
        }
    ];

    const TODOS_CONECTORES = ["y", "porque", "pero", "además"];

    // ---------------------
    //   ESTADO DEL JUEGO
    // ---------------------

    let conectorCorrecto = null;
    let bloqueadoPorAcierto = false;

    const asteroides = [];
    const lasers = [];

    const VELOCIDAD_ASTEROIDE = 4;
    const VELOCIDAD_LASER = 14;
    const INTERVALO_SPAWN_MS = 1500;

    let carrilCohete = 0;
    let puedeDisparar = true;
    const COOLDOWN_DISPARO_MS = 350;

    let ultimoSpawn = 0;
    let lastTime = 0;

    let vidas = 3;
    let aciertos = 0;
    const OBJETIVO_ACIERTOS = 8;
    let juegoTerminado = false;

    actualizarVidas();
    actualizarPuntos();

    nuevaRonda();
    colocarCoheteEnCarril(carrilCohete);

    window.addEventListener("resize", () => {
        colocarCoheteEnCarril(carrilCohete);
    });

    document.addEventListener("keydown", (e) => {
        if (juegoTerminado) return;

        if (e.code === "ArrowUp") {
            if (carrilCohete > 0) {
                carrilCohete--;
                colocarCoheteEnCarril(carrilCohete);
            }
        } else if (e.code === "ArrowDown") {
            if (carrilCohete < NUM_CARRILES - 1) {
                carrilCohete++;
                colocarCoheteEnCarril(carrilCohete);
            }
        } else if (e.code === "Space") {
            e.preventDefault();
            dispararLaser();
        }
    });

    btnReintentar.addEventListener("click", () => reiniciarJuego());
    btnMenu.addEventListener("click", () => window.location.href = "../menu_profesor.html");

    requestAnimationFrame(loopAnimacion);

    // ---------------------
    //   VIDAS + PUNTOS
    // ---------------------

    function actualizarVidas() {
        corazones.forEach((c, index) => {
            if (index < vidas) {
                c.classList.add("corazon-activo");
                c.classList.remove("corazon-perdido");
            } else {
                c.classList.remove("corazon-activo");
                c.classList.add("corazon-perdido");
            }
        });
    }

    function actualizarPuntos() {
        puntosEl.textContent = aciertos;
    }

    // ---------------------
    //  ANIMACIÓN ORACIÓN
    // ---------------------

    function animarBurbuja() {
        burbujaOracion.classList.remove("anim-entrada");
        void burbujaOracion.offsetWidth;
        burbujaOracion.classList.add("anim-entrada");
    }

    // ---------------------
    //    NUEVA RONDA
    // ---------------------

    function nuevaRonda() {
        const grupo = RONDAS[Math.floor(Math.random() * RONDAS.length)];
        const frase = grupo.frases[Math.floor(Math.random() * grupo.frases.length)];

        conectorCorrecto = grupo.conector;
        bloqueadoPorAcierto = false;

        parteAntesEl.textContent = frase.antes;
        parteDespuesEl.textContent = frase.despues;

        huecoConectorEl.textContent = "___";
        huecoConectorEl.style.backgroundColor = "#ffffff";
        huecoConectorEl.style.color = "#a3372f";

        asteroides.forEach(a => a.el.remove());
        asteroides.length = 0;

        animarBurbuja();
    }

    function elegirConectorParaMeteorito() {
        const opciones = [];
        opciones.push(null, null);
        opciones.push("CORRECTO");
        TODOS_CONECTORES.forEach(c => {
            if (c !== conectorCorrecto) opciones.push(c);
        });

        const elegido = opciones[Math.floor(Math.random() * opciones.length)];
        if (elegido === "CORRECTO") return conectorCorrecto;
        return elegido;
    }

    // ---------------------
    //  POSICIONAMIENTO
    // ---------------------

    function colocarCoheteEnCarril(idx) {
        const rectCarril = carriles[idx].getBoundingClientRect();
        const rectCol = colCohete.getBoundingClientRect();

        const centroY = rectCarril.top + rectCarril.height / 2;
        const alturaCohete = coheteContenedor.offsetHeight || 1;

        const topPx = (centroY - rectCol.top) - (alturaCohete / 2);
        coheteContenedor.style.top = `${topPx}px`;
    }

    // ---------------------
    //     LOOP
    // ---------------------

    function loopAnimacion(timestamp) {
        if (juegoTerminado) return;

        if (!lastTime) lastTime = timestamp;
        lastTime = timestamp;

        if (timestamp - ultimoSpawn > INTERVALO_SPAWN_MS) {
            crearAsteroide();
            ultimoSpawn = timestamp;
        }

        actualizarAsteroides();
        actualizarLasers();
        detectarColisiones();
        limpiarElementosFuera();

        requestAnimationFrame(loopAnimacion);
    }

    // ---------------------
    //    ASTEROIDES
    // ---------------------

    function crearAsteroide() {
        const indice = Math.floor(Math.random() * carriles.length);
        const rectCarril = carriles[indice].getBoundingClientRect();

        const centroY = rectCarril.top + rectCarril.height / 2;

        const textoConector = elegirConectorParaMeteorito();

        const cont = document.createElement("div");
        cont.classList.add("asteroide");

        const img = document.createElement("img");
        img.src = "../assets/img/cohete/asteroide.gif";
        img.classList.add("asteroide-img");
        cont.appendChild(img);

        if (textoConector) {
            const span = document.createElement("span");
            span.classList.add("asteroide-text");
            span.textContent = textoConector;
            cont.appendChild(span);
        }

        const ancho = 460;
        const alto = 260;
        const xInicial = window.innerWidth + ancho;

        cont.style.left = xInicial + "px";
        cont.style.top = (centroY - alto / 2) + "px";

        capaJuego.appendChild(cont);

        asteroides.push({
            el: cont,
            x: xInicial,
            y: centroY - alto / 2,
            velocidadX: -VELOCIDAD_ASTEROIDE,
            texto: textoConector,
            esCorrecto: textoConector === conectorCorrecto
        });
    }

    function actualizarAsteroides() {
        asteroides.forEach(a => {
            a.x += a.velocidadX;
            a.el.style.left = a.x + "px";
        });
    }

    // ---------------------
    //       LÁSER
    // ---------------------

    function dispararLaser() {
        if (!puedeDisparar) return;
        puedeDisparar = false;
        setTimeout(() => puedeDisparar = true, COOLDOWN_DISPARO_MS);

        const rect = coheteImg.getBoundingClientRect();
        const xInicial = rect.right - 10;
        const yInicial = rect.top + rect.height / 2 - 10;

        const img = document.createElement("img");
        img.src = "../assets/img/cohete/laser.png";
        img.classList.add("laser");
        img.style.left = xInicial + "px";
        img.style.top = yInicial + "px";

        capaJuego.appendChild(img);

        lasers.push({
            el: img,
            x: xInicial,
            y: yInicial,
            velocidadX: VELOCIDAD_LASER
        });
    }

    function actualizarLasers() {
        lasers.forEach(l => {
            l.x += l.velocidadX;
            l.el.style.left = l.x + "px";
        });
    }

    // ---------------------
    //    COLISIONES
    // ---------------------

    function detectarColisiones() {
        for (let i = lasers.length - 1; i >= 0; i--) {
            const laser = lasers[i];
            const rectLaser = laser.el.getBoundingClientRect();

            for (let j = asteroides.length - 1; j >= 0; j--) {
                const ast = asteroides[j];
                const rectAst = ast.el.getBoundingClientRect();

                if (rectsSeSolapan(rectLaser, rectAst)) {

                    crearExplosion(
                        rectAst.left + rectAst.width / 2,
                        rectAst.top + rectAst.height / 2
                    );

                    laser.el.remove();
                    lasers.splice(i, 1);

                    ast.el.remove();
                    const obj = asteroides.splice(j, 1)[0];

                    if (!bloqueadoPorAcierto) {
                        if (obj.esCorrecto) manejarAcierto(obj.texto);
                        else manejarFallo();
                    }

                    break;
                }
            }
        }
    }

    function rectsSeSolapan(r1, r2) {
        return !(
            r1.right < r2.left ||
            r1.left > r2.right ||
            r1.bottom < r2.top ||
            r1.top > r2.bottom
        );
    }

    function manejarAcierto(texto) {
        if (!texto) return;

        bloqueadoPorAcierto = true;

        huecoConectorEl.textContent = texto;

        aciertos++;
        actualizarPuntos();

        if (aciertos >= OBJETIVO_ACIERTOS) {
            setTimeout(() => gameOver(true), 700);
        } else {
            setTimeout(() => nuevaRonda(), 900);
        }
    }

    function manejarFallo() {
        if (juegoTerminado) return;

        huecoConectorEl.style.backgroundColor = "#ff6b6b";
        huecoConectorEl.style.color = "#ffffff";

        setTimeout(() => {
            huecoConectorEl.style.backgroundColor = "#ffffff";
            huecoConectorEl.style.color = "#a3372f";
        }, 250);

        vidas = Math.max(0, vidas - 1);

        const corazonPerdido = corazones[vidas];
        if (corazonPerdido) {
            corazonPerdido.classList.add("corazon-hit");
            setTimeout(() => corazonPerdido.classList.remove("corazon-hit"), 250);
        }

        actualizarVidas();

        if (vidas <= 0) {
            setTimeout(() => gameOver(false), 400);
        }
    }

    function crearExplosion(x, y) {
        const img = document.createElement("img");
        img.src = "../assets/img/cohete/explosion.gif";
        img.classList.add("explosion");

        const ancho = 650;
        const alto = 170;

        img.style.left = `${x - ancho / 2}px`;
        img.style.top = `${y - alto / 2}px`;

        capaJuego.appendChild(img);

        setTimeout(() => img.remove(), 450);
    }

    // ---------------------
    //     FIN DEL JUEGO
    // ---------------------

    function gameOver(gano) {
        juegoTerminado = true;

        asteroides.forEach(a => a.el.remove());
        asteroides.length = 0;
        lasers.forEach(l => l.el.remove());
        lasers.length = 0;

        if (gano) {
            tituloGameOver.textContent = "¡Misión cumplida!";
            textoGameOver.textContent = "Completaste todas las oraciones correctamente.";
        } else {
            tituloGameOver.textContent = "¡Ups, sin energía!";
            textoGameOver.textContent = "Perdiste tus 3 vidas. Inténtalo de nuevo.";
        }

        modalGameOver.classList.remove("oculto");
    }

    function reiniciarJuego() {
        vidas = 3;
        aciertos = 0;
        juegoTerminado = false;
        ultimoSpawn = 0;

        actualizarVidas();
        actualizarPuntos();

        modalGameOver.classList.add("oculto");

        asteroides.forEach(a => a.el.remove());
        asteroides.length = 0;
        lasers.forEach(l => l.el.remove());
        lasers.length = 0;

        nuevaRonda();
        requestAnimationFrame(loopAnimacion);
    }

    // ---------------------
    //    LIMPIEZA
    // ---------------------

    function limpiarElementosFuera() {
        for (let i = asteroides.length; i-- > 0;) {
            if (asteroides[i].x < -500) {
                asteroides[i].el.remove();
                asteroides.splice(i, 1);
            }
        }

        for (let i = lasers.length; i-- > 0;) {
            if (lasers[i].x > window.innerWidth + 300) {
                lasers[i].el.remove();
                lasers.splice(i, 1);
            }
        }
    }

});
