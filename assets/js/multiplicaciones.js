// assets/js/multiplicaciones.js

document.addEventListener("DOMContentLoaded", () => {

    /* ===== AUDIO DEL JUEGO ===== */
    const audioJuego = document.getElementById("audioJuego");
    if (audioJuego) {
        audioJuego.volume = 0.35; // volumen bajito
        audioJuego.play().catch(() => {
            // Si el navegador bloquea el autoplay, lo ignoramos (no mostramos nada).
        });
    }

    const textoMultiplicacion = document.getElementById("texto-multiplicacion");
    const barriles = Array.from(document.querySelectorAll(".barril"));
    const slots = Array.from(document.querySelectorAll(".slot"));
    const barraTiempo = document.getElementById("barra-tiempo");

    // Modal
    const modalFin = document.getElementById("modalFin");
    const modalTitulo = document.getElementById("modalTitulo");
    const modalMensaje = document.getElementById("modalMensaje");
    const btnReintentar = document.getElementById("btnReintentar");
    const btnVolverMenu = document.getElementById("btnVolverMenu");

    const TOTAL_EJERCICIOS = 4;

    // Tiempo (en segundos)
    const TIEMPO_INICIAL = 15;      // tiempo total para completar los 4
    const BONUS_POR_ACIERTO = 5;    // tiempo extra por cada acierto
    let tiempoRestante = TIEMPO_INICIAL;
    let temporizador = null;

    let ejercicioActual = 1;
    let resultadoActual = null;
    let indiceSlotActual = 0;
    let juegoTerminado = false;

    // ==========================
    // INICIO DEL JUEGO
    // ==========================

    inicializarJuego();

    function inicializarJuego() {
        ejercicioActual = 1;
        indiceSlotActual = 0;
        juegoTerminado = false;

        // Ocultar modal si estaba abierto
        modalFin.classList.remove("visible");

        // Limpiar slots
        slots.forEach(slot => {
            slot.innerHTML = "";
            slot.classList.remove("slot-lleno", "slot-activo", "slot-error");
        });

        marcarSlotActivo();
        prepararEventosSlots();
        generarNuevaMultiplicacion();
        prepararBarrilesDrag();

        // Tiempo
        tiempoRestante = TIEMPO_INICIAL;
        actualizarBarraTiempo();
        iniciarTemporizador();
    }

    // ==========================
    // GENERAR MULTIPLICACIONES
    // ==========================

    function generarNuevaMultiplicacion() {
        const { a, b } = generarFactoresPorDificultad(ejercicioActual);
        resultadoActual = a * b;
        textoMultiplicacion.textContent = `${a} × ${b}`;

        const respuestas = generarRespuestas(resultadoActual, barriles.length);

        barriles.forEach((barril, i) => {
            const numero = respuestas[i];
            const spanNumero = barril.querySelector(".barril-numero");
            spanNumero.textContent = numero;
            barril.dataset.valor = numero;
        });
    }

    function generarFactoresPorDificultad(ejercicio) {
        let minA, maxA, minB, maxB;

        switch (ejercicio) {
            case 1: // fácil
                minA = 1; maxA = 5;
                minB = 1; maxB = 5;
                break;
            case 2:
                minA = 2; maxA = 8;
                minB = 2; maxB = 8;
                break;
            case 3:
                minA = 3; maxA = 9;
                minB = 3; maxB = 9;
                break;
            case 4: // más difícil
            default:
                minA = 5; maxA = 10;
                minB = 5; maxB = 10;
                break;
        }

        const a = numeroAleatorio(minA, maxA);
        const b = numeroAleatorio(minB, maxB);

        return { a, b };
    }

    function generarRespuestas(correcta, cantidad) {
        const respuestas = [];
        const usado = new Set();
        usado.add(correcta);

        // índice aleatorio donde irá la correcta
        const indiceCorrecto = numeroAleatorio(0, cantidad - 1);

        for (let i = 0; i < cantidad; i++) {
            if (i === indiceCorrecto) {
                respuestas.push(correcta);
            } else {
                let candidata;
                do {
                    const delta = numeroAleatorio(-10, 10);
                    candidata = correcta + delta;
                    if (candidata < 1) candidata = 1;
                } while (usado.has(candidata));

                usado.add(candidata);
                respuestas.push(candidata);
            }
        }

        return respuestas;
    }

    function numeroAleatorio(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // ==========================
    // DRAG & DROP EN BARRILES
    // ==========================

    function prepararBarrilesDrag() {
        barriles.forEach(barril => {
            barril.setAttribute("draggable", "true");

            barril.addEventListener("dragstart", e => {
                if (juegoTerminado) {
                    e.preventDefault();
                    return;
                }
                const valor = barril.dataset.valor;
                e.dataTransfer.setData("text/plain", valor);
                barril.classList.add("barril-arrastrando");
            });

            barril.addEventListener("dragend", () => {
                barril.classList.remove("barril-arrastrando");
            });
        });
    }

    // ==========================
    // SLOTS: RECIBIR EL DROP
    // ==========================

    function prepararEventosSlots() {
        slots.forEach((slot, index) => {

            slot.addEventListener("dragover", e => {
                e.preventDefault();
            });

            slot.addEventListener("drop", e => {
                e.preventDefault();
                if (juegoTerminado) return;

                // Solo aceptamos el slot actual
                if (index !== indiceSlotActual) {
                    marcarErrorTemporal(slot);
                    return;
                }

                const data = e.dataTransfer.getData("text/plain");
                const valor = parseInt(data, 10);
                if (Number.isNaN(valor)) return;

                if (valor === resultadoActual) {
                    // Correcto
                    llenarSlotConBarril(slot, valor);
                    aplicarBonusTiempo();
                    avanzarEjercicio();
                } else {
                    // Incorrecto
                    marcarErrorTemporal(slot);
                }
            });
        });
    }

    function llenarSlotConBarril(slot, valor) {
        slot.classList.remove("slot-activo");
        slot.classList.add("slot-lleno");
        slot.innerHTML = "";

        const img = document.createElement("img");
        img.src = "../assets/img/multiplicaciones/barril.png";
        img.alt = "Barril colocado";
        img.classList.add("slot-barril-img");

        const etiqueta = document.createElement("span");
        etiqueta.textContent = valor;
        etiqueta.classList.add("slot-barril-numero");

        slot.appendChild(img);
        slot.appendChild(etiqueta);
    }

    function avanzarEjercicio() {
        indiceSlotActual++;

        if (indiceSlotActual >= TOTAL_EJERCICIOS) {
            mostrarMensajeFinal();
        } else {
            ejercicioActual++;
            marcarSlotActivo();
            generarNuevaMultiplicacion();
        }
    }

    function marcarSlotActivo() {
        slots.forEach((slot, i) => {
            slot.classList.toggle("slot-activo", i === indiceSlotActual);
        });
    }

    function marcarErrorTemporal(slot) {
        slot.classList.add("slot-error");
        setTimeout(() => {
            slot.classList.remove("slot-error");
        }, 300);
    }

    // ==========================
    // TIEMPO
    // ==========================

    function iniciarTemporizador() {
        if (temporizador) clearInterval(temporizador);

        temporizador = setInterval(() => {
            if (juegoTerminado) {
                clearInterval(temporizador);
                return;
            }

            tiempoRestante -= 0.1; // baja de a 0.1s

            if (tiempoRestante <= 0) {
                tiempoRestante = 0;
                actualizarBarraTiempo();
                clearInterval(temporizador);
                finalizarPorTiempo();
            } else {
                actualizarBarraTiempo();
            }
        }, 100);
    }

    function detenerTemporizador() {
        if (temporizador) {
            clearInterval(temporizador);
            temporizador = null;
        }
    }

    function actualizarBarraTiempo() {
        const porcentaje = (tiempoRestante / TIEMPO_INICIAL) * 100;
        barraTiempo.style.width = `${porcentaje}%`;

        const ratio = tiempoRestante / TIEMPO_INICIAL;
        if (ratio > 0.6) {
            barraTiempo.style.backgroundColor = "#22c55e"; // verde
        } else if (ratio > 0.3) {
            barraTiempo.style.backgroundColor = "#eab308"; // amarillo
        } else {
            barraTiempo.style.backgroundColor = "#ef4444"; // rojo
        }
    }

    function aplicarBonusTiempo() {
        tiempoRestante = Math.min(
            tiempoRestante + BONUS_POR_ACIERTO,
            TIEMPO_INICIAL
        );
        actualizarBarraTiempo();
    }

    function finalizarPorTiempo() {
        juegoTerminado = true;
        detenerTemporizador();
        mostrarModalFin("tiempo");
    }

    // ==========================
    // FINAL DE JUEGO POR ÉXITO
    // ==========================

    function mostrarMensajeFinal() {
        juegoTerminado = true;
        detenerTemporizador();
        mostrarModalFin("exito");
    }

    // ==========================
    // MODAL
    // ==========================

    function mostrarModalFin(tipo) {
        if (tipo === "tiempo") {
            modalTitulo.textContent = "¡Se acabó el tiempo!";
            modalMensaje.textContent = "El combustible no fue suficiente... ¿Quieres intentarlo de nuevo?";
        } else {
            modalTitulo.textContent = "¡Buen trabajo!";
            modalMensaje.textContent = "Completaste todas las multiplicaciones a tiempo. ¡Excelente!";
        }

        modalFin.classList.add("visible");
    }

    btnReintentar.addEventListener("click", () => {
        inicializarJuego();
    });

    btnVolverMenu.addEventListener("click", () => {
        window.location.href = '../menu_profesor.html';
    });

});
