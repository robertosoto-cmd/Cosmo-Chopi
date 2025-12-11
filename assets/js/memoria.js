// assets/js/memoria.js

document.addEventListener("DOMContentLoaded", () => {

    /* ===== AUDIO DEL JUEGO ===== */
    const audioJuego = document.getElementById("audioJuego");
    if (audioJuego) {
        audioJuego.volume = 0.35; // volumen agradable
        audioJuego.play().catch(() => {
            // Si el navegador bloquea autoplay, simplemente no suena.
        });
    }

    const tablero = document.getElementById("memoria-tablero");
    const barra = document.getElementById("barra-tiempo");

    const mensajeFinal = document.getElementById("memoria-mensaje-final");
    const tiempoAgotado = document.getElementById("memoria-tiempo-final");

    const finalIntentosSpan = document.getElementById("mem-final-intentos");
    const jugarOtraBtn = document.getElementById("mem-boton-jugar-otra");
    const reintentarJuegoBtn = document.getElementById("mem-boton-reintentar-juego");

    /* ==================== CONFIGURACIÓN ==================== */

    const cartasBase = [
        { id: "par1", imagen: "../assets/img/memoria/par1/frente.png" },
        { id: "par2", imagen: "../assets/img/memoria/par2/frente.png" },
        { id: "par3", imagen: "../assets/img/memoria/par3/frente.png" },
        { id: "par4", imagen: "../assets/img/memoria/par4/frente.png" },
        { id: "par5", imagen: "../assets/img/memoria/par5/frente.png" },
        { id: "par6", imagen: "../assets/img/memoria/par6/frente.png" },
        { id: "par7", imagen: "../assets/img/memoria/par7/frente.png" },
        { id: "par8", imagen: "../assets/img/memoria/par8/frente.png" }
    ];

    const FASES = {
        1: { parejas: 3, columnas: 3, tiempo: 15 },
        2: { parejas: 5, columnas: 5, tiempo: 30 },
        3: { parejas: 6, columnas: 6, tiempo: 60 }
    };

    let faseActual = 1;
    const FASE_MAX = 3;

    let baraja = [];
    let primera = null;
    let segunda = null;
    let bloquear = false;
    let intentos = 0;
    let aciertos = 0;
    let parejasObjetivo = 0;

    /* === TIEMPO === */
    let tiempoRestante = 0;
    let tiempoTotal = 0;
    let intervaloTiempo = null;

    /* ==================== INICIAR ==================== */

    function inicializarJuego() {
        const { parejas, columnas, tiempo } = FASES[faseActual];

        parejasObjetivo = parejas;
        tablero.style.gridTemplateColumns = `repeat(${columnas}, 1fr)`;

        intentos = 0;
        aciertos = 0;
        primera = null;
        segunda = null;
        bloquear = false;

        mensajeFinal.classList.add("memoria-mensaje-oculto");
        mensajeFinal.classList.remove("memoria-mensaje-visible");

        tiempoAgotado.classList.add("memoria-mensaje-oculto");
        tiempoAgotado.classList.remove("memoria-mensaje-visible");

        /* === Tiempo === */
        tiempoTotal = tiempo;
        tiempoRestante = tiempo;
        barra.style.width = "100%";
        barra.style.background = "#37ff44";

        if (intervaloTiempo) clearInterval(intervaloTiempo);
        iniciarTiempo();

        construirBaraja(parejas);
        renderTablero();
    }

    function iniciarTiempo() {
        intervaloTiempo = setInterval(() => {
            tiempoRestante -= 0.1;
            actualizarBarraTiempo();

            if (tiempoRestante <= 0) {
                tiempoRestante = 0;
                actualizarBarraTiempo();
                clearInterval(intervaloTiempo);
                mostrarTiempoAgotado();
            }
        }, 100);
    }

    function actualizarBarraTiempo() {
        const porcentaje = (tiempoRestante / tiempoTotal) * 100;
        barra.style.width = porcentaje + "%";

        if (porcentaje > 50) barra.style.background = "#37ff44";
        else if (porcentaje > 20) barra.style.background = "#ffe22b";
        else barra.style.background = "#ff3b3b";
    }

    function sumarTiempoExtra() {
        tiempoRestante += 2.5;
        if (tiempoRestante > tiempoTotal) tiempoRestante = tiempoTotal;
    }

    /* ==================== BARAJA ==================== */

    function construirBaraja(parejas) {
        const base = [...cartasBase];
        barajar(base);
        const arr = base.slice(0, parejas);
        baraja = [];

        arr.forEach(c => {
            baraja.push({ idPareja: c.id, imagen: c.imagen });
            baraja.push({ idPareja: c.id, imagen: c.imagen });
        });

        barajar(baraja);
    }

    function barajar(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }

    function renderTablero() {
        tablero.innerHTML = "";

        baraja.forEach(info => {
            const carta = document.createElement("div");
            carta.classList.add("mem-card");
            carta.dataset.pareja = info.idPareja;

            carta.innerHTML = `
                <div class="mem-card-inner">
                    <div class="mem-card-back">?</div>
                    <div class="mem-card-front">
                        <img src="${info.imagen}">
                    </div>
                </div>
            `;

            carta.addEventListener("click", () => seleccionarCarta(carta));
            tablero.appendChild(carta);
        });
    }

    /* ==================== LÓGICA ==================== */

    function seleccionarCarta(div) {
        if (bloquear) return;
        if (div.classList.contains("flipped")) return;

        div.classList.add("flipped");

        if (!primera) {
            primera = div;
            return;
        }

        segunda = div;
        bloquear = true;
        intentos++;

        comprobar();
    }

    function comprobar() {
        if (primera.dataset.pareja === segunda.dataset.pareja) {

            primera.classList.add("match");
            segunda.classList.add("match");
            aciertos++;

            sumarTiempoExtra();
            resetSel();

            if (aciertos === parejasObjetivo) pasarFase();

        } else {
            setTimeout(() => {
                primera.classList.remove("flipped");
                segunda.classList.remove("flipped");
                resetSel();
            }, 850);
        }
    }

    function resetSel() {
        primera = null;
        segunda = null;
        bloquear = false;
    }

    /* ==================== PASAR FASE ==================== */

    function pasarFase() {
        clearInterval(intervaloTiempo);

        if (faseActual < FASE_MAX) {
            faseActual++;
            setTimeout(() => inicializarJuego(), 600);
        } else {
            finalIntentosSpan.textContent = intentos;
            mensajeFinal.classList.add("memoria-mensaje-visible");
        }
    }

    /* ==================== TIEMPO AGOTADO ==================== */

    function mostrarTiempoAgotado() {
        tiempoAgotado.classList.add("memoria-mensaje-visible");
    }

    /* ==================== BOTONES ==================== */

    jugarOtraBtn.addEventListener("click", () => {
        faseActual = 1;

        mensajeFinal.classList.add("memoria-mensaje-oculto");
        mensajeFinal.classList.remove("memoria-mensaje-visible");

        tiempoAgotado.classList.add("memoria-mensaje-oculto");
        tiempoAgotado.classList.remove("memoria-mensaje-visible");

        inicializarJuego();
    });

    reintentarJuegoBtn.addEventListener("click", () => {
        faseActual = 1;

        tiempoAgotado.classList.add("memoria-mensaje-oculto");
        tiempoAgotado.classList.remove("memoria-mensaje-visible");

        mensajeFinal.classList.add("memoria-mensaje-oculto");
        mensajeFinal.classList.remove("memoria-mensaje-visible");

        inicializarJuego();
    });

    /* ==================== INICIAR ==================== */

    inicializarJuego();
});
