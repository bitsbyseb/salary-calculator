# 📅 Control de Turnos y Quincenas

Una aplicación web ligera, rápida y **Mobile-First** diseñada para llevar el registro diario de jornadas laborales (días completos y medios días) y calcular automáticamente el pago correspondiente por quincena.

> **Nota:** Esta aplicación funciona 100% en el navegador utilizando `localStorage`, por lo que no requiere backend, bases de datos externas ni conexión a internet una vez cargada.

---

## ✨ Características Principales

* **Calendario Interactivo:** Toca cualquier día del mes para marcar rápidamente si trabajaste un **Día Completo**, **Medio Día** o dejarlo libre.
* **Cálculo Automático por Quincena:**
  * **1ª Quincena:** Suma automáticamente los turnos registrados del **1 al 15** de cada mes.
  * **2ª Quincena:** Suma automáticamente los turnos desde el **16 hasta el último día del mes** (adaptándose a meses de 28, 29, 30 o 31 días).
* **Tarifa Diaria Configurable:** Permite ajustar el valor del pago por día completo (calculando automáticamente el 50% para los medios días) formateado en pesos colombianos (COP).
* **Copias de Seguridad (JSON):** Funciones integradas para exportar todo el historial a un archivo `.json` e importarlo fácilmente en caso de cambiar de dispositivo o limpiar la caché del navegador.
* **Modo Claro y Modo Oscuro:** Adaptable automáticamente a la configuración del teléfono o mediante cambio manual.

---

## 🛠️ Tecnologías Utilizadas

* **HTML5** semántico
* **CSS3** (Variables CSS, Flexbox, CSS Grid y diseño responsivo)
* **JavaScript Vanilla (ES6+)** sin dependencias ni frameworks externos
* **Web Storage API (`localStorage`)** para persistencia local de datos

---

## 🚀 Uso y Despliegue

Este proyecto es completamente estático y está pensado para alojarse gratuitamente en **GitHub Pages**:

1. Clona o descarga este repositorio.
2. Si deseas probarlo localmente, simplemente abre el archivo `index.html` en tu navegador.
3. Para usarlo en tu teléfono, publícalo en GitHub Pages desde `Settings > Pages` y guárdalo en los marcadores o en la pantalla de inicio de tu navegador móvil.

---

## 🔒 Privacidad de los Datos

Todos los registros financieros y de asistencia se almacenan exclusivamente en el almacenamiento local (`localStorage`) de tu propio dispositivo. Ningún dato se envía a servidores externos.
