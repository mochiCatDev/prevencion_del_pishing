# PHISHING LAB
## Documento de especificación funcional y técnica

**Versión:** 1.0
**Estado:** Planificación y desarrollo inicial
**Nombre del sistema operativo ficticio:** NOVA OS
**Tipo de proyecto:** Aplicación web educativa e interactiva
**Tecnologías principales:** React, TypeScript, CSS y Node.js.

---

# 1. VISIÓN GENERAL DEL PROYECTO

## 1.1. Descripción

Phishing Lab es una aplicación web educativa que busca demostrar de manera práctica cómo funcionan los ataques de phishing, cuáles son sus consecuencias y cómo prevenirlos.

El proyecto consiste en recrear un entorno informático ficticio inspirado en un sistema operativo Linux, denominado provisionalmente NOVA OS.

Este entorno contará con un escritorio virtual, ventanas flotantes y aplicaciones simuladas que representarán herramientas informáticas habituales, como:

- Terminal.
- Navegador web.
- Correo electrónico.
- Plataforma bancaria.
- Configuración del sistema.
- Panel de control de la simulación.

La aplicación tendrá dos entornos independientes que representarán dos computadoras:

1. Computadora del atacante.
2. Computadora de la víctima.

Ambos entornos estarán conectados a un backend central que permitirá sincronizar acontecimientos en tiempo real.

## 1.2. Objetivo general

Desarrollar una aplicación web interactiva que permita comprender el funcionamiento de los ataques de phishing, identificar sus principales características y promover buenas prácticas de seguridad informática mediante una simulación práctica.

## 1.3. Objetivos específicos

- Recrear un escritorio virtual inspirado en Linux.
- Desarrollar un sistema de ventanas flotantes.
- Implementar aplicaciones ficticias e independientes.
- Conectar dos entornos informáticos mediante un servidor central.
- Simular el envío y recepción de correos electrónicos.
- Representar un escenario educativo de phishing.
- Mostrar las consecuencias de interactuar con contenido fraudulento.
- Incorporar actividades de participación y prevención.

# 2. CONCEPTO DE LA DEMOSTRACIÓN

La aplicación se utilizará durante una exposición escolar.

Participarán dos estudiantes:

### Atacante

Representará a una persona que intenta conseguir acceso a una cuenta bancaria mediante ingeniería social.

Tendrá acceso a:

- Escritorio NOVA OS.
- Terminal ficticia.
- Navegador.
- Correo electrónico.
- Panel de control de la simulación.

### Víctima

Representará a un usuario que utiliza normalmente su computadora.

Tendrá acceso a:

- Escritorio NOVA OS.
- Navegador.
- Correo electrónico.
- Banco ficticio.
- Configuración del sistema.

### Público

Los estudiantes observarán la demostración y participarán mediante preguntas sobre las decisiones de la víctima.

# 3. FLUJO GENERAL DE LA SIMULACIÓN

La demostración se desarrollará en las siguientes etapas:

**Etapa 1. Preparación**

El atacante utiliza su computadora y muestra una terminal ficticia.

**Etapa 2. Actividad normal**

La víctima abre su navegador, accede al banco ficticio y consulta su cuenta de prueba.

**Etapa 3. Ingeniería social**

El atacante prepara un mensaje electrónico ficticio que representa una alerta de seguridad bancaria.

**Etapa 4. Recepción**

El backend comunica la llegada del correo y este aparece en la bandeja de entrada de la víctima.

**Etapa 5. Interacción**

La víctima abre el mensaje y accede a una página de demostración que representa un intento de phishing.

**Etapa 6. Consecuencias**

El sistema muestra visualmente el riesgo de entregar información y representa un acceso no autorizado dentro de la simulación.

**Etapa 7. Transferencia ficticia**

Se muestra cómo podría verse una operación bancaria fraudulenta mediante cuentas de prueba.

**Etapa 8. Prevención**

Se explica qué señales permitían identificar el engaño y qué medidas habrían evitado el problema.

# 4. ALCANCE Y LIMITACIONES

## 4.1. Alcance funcional

El MVP comprenderá:

- Dos escritorios independientes.
- Aplicaciones ficticias.
- Sistema de ventanas flotantes.
- Navegador interno.
- Correo electrónico interno.
- Banco de demostración.
- Terminal simulada.
- Comunicación en tiempo real.
- Estado centralizado de la simulación.
- Alertas y notificaciones.
- Actividades educativas.

## 4.2. Limitaciones de seguridad

Phishing Lab es exclusivamente educativo.

Por lo tanto:

- No utilizará cuentas bancarias reales.
- No enviará correos mediante servicios externos.
- No recopilará contraseñas reales.
- No almacenará credenciales personales.
- No realizará transferencias financieras reales.
- No ejecutará comandos reales de intrusión.
- No accederá a sistemas externos.
- No reproducirá ataques contra servicios de terceros.

Los formularios de demostración utilizarán datos ficticios y estados simulados.

# 5. ARQUITECTURA GENERAL

Se utilizará una arquitectura cliente-servidor.

## 5.1. Componentes principales

**Frontend del atacante**

Interfaz web que representa la computadora del atacante.

**Frontend de la víctima**

Interfaz web que representa la computadora de la víctima.

**Backend central**

Gestionará los estados de la simulación, las sesiones y la comunicación entre los participantes.

**Base de datos**

Almacenará información necesaria para conservar el estado de la demostración y su historial.

## 5.2. Comunicación

Los dos clientes estarán conectados al mismo backend.

Se utilizará Socket.IO para la comunicación bidireccional en tiempo real.

Flujo:

1. Un participante realiza una acción.
2. El frontend envía un evento al backend.
3. El backend valida la acción.
4. El backend actualiza el estado.
5. Se emite un evento a los participantes correspondientes.
6. Los clientes actualizan sus interfaces.

El backend será la fuente de verdad del estado de la simulación.

# 6. TECNOLOGÍAS

| Tecnología       | Responsabilidad             |
|----------------- |---------------------------- |
| React            | Construcción de interfaces  |
| TypeScript       | Tipado y organización       |
| CSS              | Diseño visual               |
| React Router DOM | Navegación                  |
| Node.js          | Entorno del backend         |
| Express          | Servidor y API              |
| Socket.IO        | Comunicación en tiempo real |
| SQLite           | Persistencia de información |
| Lucide React     | Iconografía                 |

No se utilizarán servicios de backend administrados como sustituto del backend propio.

# 7. SISTEMA OPERATIVO FICTICIO: NOVA OS

## 7.1. Identidad visual

NOVA OS será un entorno de escritorio minimalista inspirado en sistemas Linux modernos.

Características:

- Dark Mode.
- Fondo oscuro.
- Ventanas flotantes.
- Bordes redondeados.
- Sombras sutiles.
- Tipografía moderna.
- Iconos minimalistas.
- Barra superior.
- Dock inferior.

## 7.2. Resolución

Resolución de referencia del diseño: 1920 × 1080 píxeles.

La interfaz deberá adaptarse de manera controlada a la resolución disponible, evitando que los elementos importantes queden fuera de pantalla.

## 7.3. Distribución del escritorio

El escritorio estará compuesto por:

1. Topbar.
2. Workspace.
3. WindowManager.
4. Dock.
5. NotificationCenter.

## 7.4. Topbar

Contendrá:

- Nombre NOVA OS.
- Hora.
- Fecha.
- Indicador de conexión.
- Indicador de batería ficticio.
- Acceso a configuración.

## 7.5. Workspace

Será el área principal de trabajo.

Aquí aparecerán las ventanas flotantes de las aplicaciones.

## 7.6. Dock

Contendrá los iconos de las aplicaciones disponibles.

Permitirá:

- Abrir aplicaciones.
- Enfocar ventanas abiertas.
- Restaurar ventanas minimizadas.
- Mostrar indicadores de aplicaciones activas.

## 7.7. NotificationCenter

Se encargará de mostrar:

- Notificaciones del sistema.
- Llegada de correos.
- Alertas de seguridad.
- Eventos de la simulación.

# 8. SISTEMA DE VENTANAS FLOTANTES

El Window Manager será uno de los componentes fundamentales de NOVA OS.

## 8.1. Características

Las ventanas deberán permitir:

- Abrirse.
- Cerrarse.
- Minimizarse.
- Maximizarse.
- Restaurarse.
- Moverse libremente.
- Cambiar su orden de superposición.

El movimiento se realizará arrastrando desde la barra de título.

Las ventanas no podrán desplazarse completamente fuera del área de trabajo.

## 8.2. Modelo de datos

Cada ventana utilizará una estructura similar a:

    interface WindowState {
      id: string;
      appId: string;
      title: string;

      position: {
        x: number;
        y: number;
      };

      size: {
        width: number;
        height: number;
      };

      zIndex: number;

      isMinimized: boolean;
      isMaximized: boolean;
    }

## 8.3. Operaciones

El Window Manager deberá proporcionar las siguientes operaciones:

- openWindow()
- closeWindow()
- minimizeWindow()
- maximizeWindow()
- restoreWindow()
- focusWindow()
- moveWindow()
- resizeWindow()

## 8.4. Reglas

- Cada aplicación tendrá una configuración de tamaño inicial.
- No se duplicarán aplicaciones que ya estén abiertas, salvo que se habilite explícitamente esa posibilidad.
- Al seleccionar una ventana, esta pasará al primer plano.
- Las ventanas minimizadas conservarán su estado.
- Al restaurarlas, recuperarán su posición y tamaño anteriores.
- El contenido de una ventana será independiente de su estructura visual.

# 9. REGISTRO DE APLICACIONES

Se implementará un AppRegistry.

Su responsabilidad será centralizar la información de las aplicaciones disponibles.

## 9.1. Modelo

    type AppId =
      | "terminal"
      | "browser"
      | "mail"
      | "banking"
      | "settings"
      | "control";

    interface AppDefinition {
      id: AppId;
      name: string;
      icon: string;
      defaultSize: {
        width: number;
        height: number;
      };
    }

Cada aplicación tendrá una definición que permitirá al Dock y al Window Manager conocer sus propiedades.

# 10. CONFIGURACIÓN DE USUARIOS

Se utilizará un mismo componente Desktop para ambos participantes.

El comportamiento cambiará según el rol.

## 10.1. Modelo

    type DesktopRole = "attacker" | "victim";

    interface DesktopConfig {
      role: DesktopRole;
      username: string;
      availableApps: AppId[];
    }

## 10.2. Aplicaciones del atacante

- Terminal.
- Browser.
- Mail.
- Control.
- Settings.

## 10.3. Aplicaciones de la víctima

- Browser.
- Mail.
- Banking.
- Settings.

La disponibilidad de aplicaciones será determinada por la configuración del escritorio.

Los permisos también deberán validarse en el backend cuando una acción afecte a la simulación.

# 11. APLICACIONES INTERNAS

## 11.1. Terminal

Será una terminal ficticia.

Permitirá introducir comandos educativos y mostrará respuestas predefinidas.

No ejecutará comandos reales del sistema operativo.

## 11.2. Browser

Será un navegador interno que permitirá visitar páginas ficticias.

Direcciones previstas:

- mi-banco.local
- mi-banco-seguridad.local
- mail.local

Las direcciones serán rutas internas de la aplicación, no dominios públicos.

## 11.3. Mail

Será un cliente de correo electrónico simulado.

Permitirá:

- Consultar la bandeja de entrada.
- Abrir mensajes.
- Visualizar remitentes.
- Mostrar notificaciones.
- Representar mensajes legítimos y sospechosos.

No enviará mensajes a servicios externos.

## 11.4. Banking

Será una plataforma bancaria ficticia.

Permitirá:

- Iniciar una sesión de demostración.
- Consultar un saldo ficticio.
- Consultar movimientos.
- Representar transferencias simuladas.
- Mostrar alertas de seguridad.

No procesará dinero real ni almacenará contraseñas.

## 11.5. Control

Será un panel exclusivo del atacante para administrar el desarrollo de la demostración.

Permitirá:

- Consultar el estado de la simulación.
- Iniciar la presentación.
- Consultar los eventos.
- Mostrar el progreso.
- Finalizar la simulación.

No tendrá funciones de intrusión real.

# 12. BACKEND

## 12.1. Responsabilidades

El backend será responsable de:

- Administrar sesiones.
- Identificar participantes.
- Mantener el estado central.
- Gestionar eventos.
- Sincronizar los clientes.
- Validar las acciones.
- Conservar el historial de la demostración.

## 12.2. Organización propuesta

    backend/
    └── src/
        ├── controllers/
        ├── services/
        ├── sockets/
        ├── database/
        └── server.ts

## 12.3. Módulos

**Session Manager**

Administrará las sesiones y los participantes.

**Event Manager**

Gestionará la comunicación en tiempo real.

**Simulation Manager**

Mantendrá el estado general de la demostración.

**Security Manager**

Validará permisos y garantizará que todas las operaciones sean ficticias.

## 12.4. Eventos previstos

| Evento               | Función                |
|--------------------- |----------------------- |
| simulation:started   | Inicio                 |
| mail:received        | Correo recibido        |
| mail:opened          | Correo abierto         |
| simulation:alert     | Alerta                 |
| bank:transfer        | Transferencia ficticia |
| simulation:completed | Finalización           |

Los nombres son provisionales y deberán documentarse al implementar Socket.IO.

# 13. BASE DE DATOS

Se utilizará SQLite para el MVP.

La base de datos podrá contener entidades como:

**Simulation**

- Identificador.
- Estado.
- Fecha de inicio.
- Fecha de finalización.

**Participant**

- Identificador.
- Rol.
- Nombre ficticio.
- Sesión asociada.

**Email**

- Identificador.
- Remitente ficticio.
- Destinatario ficticio.
- Asunto.
- Contenido.
- Estado de lectura.

**BankAccount**

- Identificador ficticio.
- Propietario ficticio.
- Saldo de prueba.

**Transaction**

- Identificador.
- Cuenta de origen.
- Cuenta de destino.
- Cantidad ficticia.
- Fecha.
- Estado.

**SimulationEvent**

- Identificador.
- Tipo de evento.
- Participante.
- Fecha.
- Información del acontecimiento.

No se almacenarán contraseñas ni credenciales reales.

# 14. ESTRUCTURA DEL FRONTEND

Organización general propuesta:

    frontend/
    └── src/
        ├── desktop/
        │   ├── components/
        │   ├── window-manager/
        │   ├── registry/
        │   └── config/
        │
        ├── applications/
        │   ├── terminal/
        │   ├── browser/
        │   ├── mail/
        │   ├── banking/
        │   ├── control/
        │   └── settings/
        │
        ├── pages/
        │   ├── Attacker.tsx
        │   └── Victim.tsx
        │
        ├── services/
        ├── hooks/
        ├── styles/
        ├── App.tsx
        └── main.tsx

# 15. RUTAS

Se utilizará React Router DOM.

Rutas previstas:

- /attacker
- /victim

Ambas representarán diferentes instancias del mismo sistema de escritorio.

La identificación del participante y su autorización no dependerán exclusivamente de la ruta del navegador.

# 16. ORGANIZACIÓN MEDIANTE GIT

Se utilizará una metodología basada en ramas.

Ramas principales:

- main: versión estable.
- develop: integración del desarrollo.

Ramas de funcionalidades:

1. feature/desktop-layout
2. feature/desktop-theme
3. feature/window-component
4. feature/window-manager
5. feature/dock
6. feature/app-registry
7. feature/desktop-roles
8. feature/applications
9. feature/backend
10. feature/realtime
11. feature/simulation
12. feature/educational

Las funcionalidades deberán desarrollarse en un orden que respete sus dependencias.

No se comenzará una rama dependiente hasta comprobar que sus requisitos anteriores funcionan correctamente.

# 17. FASES DE DESARROLLO

## Fase 1. Estructura del escritorio

- Crear Desktop.
- Crear Topbar.
- Crear Workspace.
- Crear Dock.
- Establecer la distribución visual.

## Fase 2. Diseño visual

- Aplicar Dark Mode.
- Definir tipografía.
- Crear estilos globales.
- Ajustar dimensiones y espaciado.

## Fase 3. Sistema de ventanas

- Crear Window.
- Crear WindowManager.
- Implementar movimiento.
- Implementar minimización.
- Implementar maximización.
- Implementar cierre y restauración.

## Fase 4. Aplicaciones

- Desarrollar AppRegistry.
- Crear Terminal.
- Crear Browser.
- Crear Mail.
- Crear Banking.
- Crear Settings.
- Crear Control.

## Fase 5. Diferenciación de usuarios

- Crear configuración del atacante.
- Crear configuración de la víctima.
- Aplicar permisos.
- Configurar las aplicaciones disponibles.

## Fase 6. Backend

- Crear servidor.
- Configurar Express.
- Configurar SQLite.
- Crear sesiones.
- Crear servicios.

## Fase 7. Comunicación en tiempo real

- Configurar Socket.IO.
- Conectar ambos escritorios.
- Sincronizar acontecimientos.
- Validar eventos.

## Fase 8. Simulación

- Implementar el flujo educativo.
- Sincronizar correos.
- Representar alertas.
- Representar consecuencias.
- Implementar transferencias ficticias.

## Fase 9. Prevención

- Incorporar preguntas.
- Mostrar señales de phishing.
- Explicar medidas de prevención.
- Mostrar conclusiones.

## Fase 10. Pruebas y presentación

- Probar ambos clientes.
- Comprobar la sincronización.
- Revisar errores.
- Ensayar la exposición.
- Preparar la demostración.

# 18. CRITERIOS DE ACEPTACIÓN DEL ESCRITORIO

NOVA OS se considerará funcional cuando:

- El escritorio tenga su estructura completa.
- La barra superior se visualice correctamente.
- El Dock muestre las aplicaciones disponibles.
- Las ventanas puedan abrirse.
- Las ventanas puedan moverse desde su barra de título.
- Las ventanas puedan minimizarse.
- Las ventanas puedan maximizarse.
- Las ventanas puedan restaurarse.
- Las ventanas puedan cerrarse.
- Se respete el orden de superposición.
- No se dupliquen aplicaciones innecesariamente.
- Los perfiles de atacante y víctima muestren aplicaciones diferentes.

# 19. METODOLOGÍA DE TRABAJO CON IA O DESARROLLADORES

Este documento constituye la especificación principal del proyecto.

Cualquier IA o desarrollador que trabaje en Phishing Lab deberá respetar las siguientes instrucciones:

1. No modificar la arquitectura principal sin justificar la necesidad.
2. Utilizar React y TypeScript.
3. Mantener los componentes pequeños y reutilizables.
4. Separar la lógica de negocio de la presentación.
5. No duplicar el sistema Desktop para cada participante.
6. Mantener el Window Manager independiente de las aplicaciones.
7. No introducir dependencias innecesarias.
8. Respetar las ramas y el orden de desarrollo.
9. Comprobar cada funcionalidad antes de continuar.
10. No desarrollar funcionalidades que no estén contempladas en el alcance sin discutirlas previamente.
11. No implementar ataques reales ni recopilar información personal.
12. Documentar los cambios importantes.

## Forma de trabajo

El desarrollo deberá ser incremental.

Cada tarea deberá incluir:

- Objetivo.
- Archivos que se crearán o modificarán.
- Implementación.
- Explicación técnica.
- Prueba de funcionamiento.
- Criterio para considerar terminada la tarea.

No se deberán entregar grandes cantidades de código sin explicar su responsabilidad.

Se priorizarán pequeños avances verificables.

# 20. ESTADO ACTUAL DEL PROYECTO

**Estado general:** planificación técnica completada para la arquitectura inicial.

**Primera rama de desarrollo:** feature/desktop-layout.

**Objetivo inmediato:** construir la estructura básica de NOVA OS.

Tareas iniciales:

- Crear la rama.
- Crear la estructura de carpetas.
- Implementar Desktop.
- Implementar Topbar.
- Implementar Workspace.
- Implementar Dock.
- Conectar el escritorio con App.tsx.
- Comprobar el resultado en el navegador.

**No implementar todavía:** WindowManager, movimiento de ventanas, aplicaciones funcionales ni backend.

Estos elementos corresponden a fases posteriores.

---

# 21. PRINCIPIO FUNDAMENTAL

Phishing Lab no busca construir un sistema operativo real ni desarrollar herramientas de hacking.

Busca construir una experiencia educativa convincente, interactiva y técnicamente bien estructurada que permita a los estudiantes comprender los riesgos del phishing y aprender a prevenirlo.

La prioridad es mantener una buena arquitectura, una experiencia visual coherente, una demostración fluida y un propósito educativo claro.
