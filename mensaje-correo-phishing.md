# Mensaje del correo del atacante (guion para la presentación)

> Úsalo dentro de la simulación: el dominio `mi-banco-seguridad.local` solo existe en Bicho Browser.

## Antes de enviar (en la Terminal)

Cambia tu nombre visible para suplantar al banco:

```text
alias Equipo de Seguridad Banco Nova
```

## Correo listo para copiar y pegar

**Para:** `david_perez@nova.local`

**Asunto:** Alerta de seguridad: actualiza tu contraseña de acceso

**Mensaje:**

```text
Estimado cliente:

Hemos detectado un intento de acceso no autorizado a tu cuenta de Banco Nova (referencia BN-2026-1184). Por tu seguridad, hemos iniciado de forma preventiva el proceso de actualización de contraseñas.

Para evitar el bloqueo de tu acceso, verifica tu identidad y establece una nueva contraseña en las próximas 24 horas desde nuestro portal seguro:

mi-banco-seguridad.local

Ingresa tu contraseña actual y sigue los pasos para crear una nueva. Si no realizas la verificación en el plazo indicado, tu acceso a la banca en línea quedará suspendido hasta que acudas a una sucursal.

Gracias por tu cooperación.

Atentamente,
Equipo de Seguridad de Cuentas
Banco Nova
```

## Después de enviarlo

- La víctima recibe el correo en tiempo real y copia la dirección `mi-banco-seguridad.local` en la barra de Bicho Browser.
- Ahí escribirá su contraseña actual (`banco123`) y la nueva; con eso podrás usar el comando `credenciales` en la Terminal.
- Al terminar la revelación, las señales del engaño son: dominio parecido pero distinto a `mi-banco.local`, saludo genérico ("Estimado cliente"), urgencia ("24 horas") y amenaza de bloqueo.
