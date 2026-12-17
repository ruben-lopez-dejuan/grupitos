# Grupitos

Grupos y tareas de personal para competiciones de la [World Cube Association](https://www.worldcubeassociation.org).

Importas la competición desde la WCA, la app reparte a los competidores en grupos y asigna jueces, mezcladores, runners, delegado de turno y data entry. Después revisas y corriges el resultado en una tabla, imprimes las hojas de tiempos y descargas el WCIF con los grupos.

- En producción: <https://grupitos.lopezruben.com> (se entra con la cuenta de la WCA).
- Para un open pequeño bastan un par de clics. Para un campeonato con varias salas, escenarios y equipos de voluntarios está el **modo PRO**, que cubre lo que se suele hacer con [CompScript](https://github.com/cubingusa/compscript), pero desde una interfaz visual.
- Funciona en español y en inglés, en tema claro y oscuro, y también en el móvil.
- Es un proyecto independiente, no oficial de la WCA.

## Índice

- [Cómo se trabaja](#cómo-se-trabaja)
- [Modo básico](#modo-básico)
- [Modo PRO](#modo-pro)
- [Simulaciones](#simulaciones)
- [Datos y privacidad](#datos-y-privacidad)
- [Lo que todavía no hace](#lo-que-todavía-no-hace)
- [Desarrollo](#desarrollo)
- [Idiomas](#idiomas)
- [Documentación](#documentación)
- [Créditos y licencias](#créditos-y-licencias)

## Cómo se trabaja

1. **Entrar con la WCA.** La contraseña se escribe siempre en la web de la WCA, mediante OAuth.
2. **Elegir la competición.** Aparecen las competiciones que organizas o delegas, con bandera y ciudad. Las próximas salen primero y las pasadas quedan detrás de un botón.
3. **Seguir los pasos numerados** de la barra superior. Cada paso tiene un botón «Siguiente» al pie, y la pestaña activa queda en la URL.

| Paso | Qué se decide |
| --- | --- |
| Zona | Estaciones, modo de entrada (puestos fijos, sala de espera o mixto) y colocación en puestos fijos. En PRO, además, el personal por sala y escenario y las plantillas. |
| Horario *(PRO)* | Salas, escenarios y la hora de cada grupo. |
| Reglas | Cómo se reparten los competidores y quién puede hacer cada tarea. |
| Personas | Roles, personal de confianza y fotos. En PRO, además, voluntarios, equipos, propiedades e importación de hojas. |
| Clusters *(PRO)* | Grupos de personas definidos por condiciones. |
| Grupos | Número de grupos, mezcladores y runners de cada ronda. Es el único paso que genera la propuesta. |
| Revisar | La propuesta en una tabla editable, con validación en vivo. |
| Hojas de tiempos | Scorecards, resumen de grupos y hojas de tareas en PDF. |
| Publicar | Publicación en la WCA (grupos, tareas y ajustes) o descarga del WCIF. |

Todo se guarda solo en el navegador mientras trabajas. Si cambias algo que afecta al reparto, la propuesta queda marcada como desactualizada hasta que vuelves a generarla.

## Modo básico

Pensado para cualquier competición, con las reglas de [Groupifier](https://github.com/jonatanklosko/groupifier).

### Grupos

- Número de grupos sugerido por ronda según las estaciones y el modo de entrada, ajustable con un contador.
- **Colocación en puestos fijos:** por defecto, por seed (el mejor del grupo en la estación 1). Marcando «Sentar a los mejores desde el centro de la fila» se eligen filas, estaciones por mesa y las mesas de cada fila (cada fila puede tener las suyas), con una vista previa: los mejores se sientan en el centro de la fila de delante, alternando a izquierda y derecha (con 4 mesas de 2: | 7 5 | 3 1 | 2 4 | 6 8 |), y luego la siguiente fila igual.
- Tres formas de repartir a los competidores:
  - **Mezcladores garantizados** (recomendada): reparte a los mejores y garantiza que haya gente rápida libre para mezclar.
  - **Simétrico:** los mejores, repartidos uno por grupo.
  - **Ranking:** grupos seguidos por ranking, los mejores en el último.
- **Separar nombres repetidos**, opcional con cualquier regla: quien comparte nombre de pila va a grupos distintos.
- **Los mejores juntos**: en las primeras rondas de las pruebas que elijas (por defecto 2x2, 3x3, Skewb y Pyraminx), los mejores compiten juntos en el último grupo, y eliges cuántos en cada prueba (4 por defecto); el resto se reparte con la regla.
- Los delegados se reparten entre los grupos.
- Primeras rondas y rondas siguientes por separado. En las siguientes se calcula cuánta gente pasa. Cualquier ronda se puede excluir o reactivar.
- **Rondas duales** (Reglamento 9v): si la WCA enlaza las rondas 1 y 2 de una prueba, las dos son de todos los inscritos y se generan desde el principio, como primeras rondas, con la etiqueta «dual». La ronda siguiente clasifica por el mejor resultado de las dos.
  - **Igual que R1:** en la fila de la ronda 2 dual. La genera como copia exacta de la ronda 1 (mismos grupos, estaciones y tareas), sin que nadie reciba nada que choque con ninguna de las dos. Necesita el mismo número de grupos.
  - **Copiar a / Copiar de:** en Revisión, en una ronda dual, copia grupos, estaciones y tareas de una ronda a la otra. Se puede deshacer.

### Personal

- **Tareas:**
  - J, juez;
  - S, mezclador (scrambler);
  - R, runner;
  - D, delegado de turno;
  - E, data entry;
  - L, stage lead;
  - A, announcer;
  - O, otra.
- **Disponibilidad:** nadie recibe una tarea mientras compite. Hay opciones para evitar que alguien trabaje justo antes de su propio grupo.
- **Roles de la WCA:** delegados, delegados en prácticas, organizadores y roles `staff-*`. Los `staff-judge`, `staff-scrambler` y `staff-runner` van primero para su tarea, y los `staff-other` evitan tareas.
- **Opciones de reparto:**
  - sin tareas para newcomers;
  - tareas solo en las propias pruebas;
  - sin runners extranjeros;
  - delegados y organizadores con o sin tareas normales.
- **Orden de las tareas:** se puede elegir qué se cubre antes cuando falta gente (delegado, mezcladores, data entry, runners y jueces).
- **Rondas siguientes:**
  - **Ayudan y mezclan** primero los competidores de la ronda, en los grupos en los que no compiten. Mezclan solo los de la mitad rápida de la ronda.
  - **Los eliminados** en la ronda anterior juzgan y hacen de runner después de ellos y antes que nadie de fuera de la prueba, aunque lleven más tareas: la carga se reparte dentro de cada nivel. Salen en la revisión justo después de los competidores, con su puesto en la ronda anterior.
- **Minutos:** en Revisar, el botón «Minutos» enseña los minutos que trabaja cada persona junto a su total de tareas. Con la opción «Repartir también por minutos», el reparto cuenta tareas y minutos.
- **Carga repartida:** quien está en muchas pruebas no carga con la mayor parte del trabajo. Además, cada tarea guarda un «¿por qué esta persona?», con las personas libres que había y los motivos de la elección.

### Revisión

- Una persona por fila y un grupo por columna.
- **Edición rápida:**
  - selección múltiple arrastrando, con Mayús/Ctrl o con las flechas;
  - una letra asigna esa tarea a las celdas seleccionadas;
  - un número sobre una celda C fija la estación;
  - deshacer y rehacer.
- **Herramientas:** filtros, orden, búsqueda (siempre de la A a la Z), ficha de cada persona y total de tareas.
- **Todo el mundo en cada ronda:** después de los competidores de la ronda salen los eliminados en la ronda anterior y luego el resto. Primero van los que tienen marca oficial en la prueba (de mejor a peor) y después los demás, de la A a la Z. Así se le puede dar una tarea a cualquiera tecleando la letra en su celda. Solo se guardan las filas con alguna tarea.
- **Rondas siguientes:** en lugar de la marca personal se ve el puesto y el resultado de la ronda anterior, y el orden «por seed» sigue ese puesto.
- **Validación en vivo** por ronda, grupo y fila. Detecta:
  - grupos sin juez, mezclador o delegado;
  - estaciones repetidas;
  - choques de horario;
  - personas que compiten y trabajan a la vez.

  Pulsar «N errores» o «N avisos» abre la lista.

### Hojas de tiempos

- Scorecards de Groupifier en PDF: rellenadas o en blanco, en A4 o carta (cuatro por hoja) o en A6.
- En varios idiomas.
- **Opciones:**
  - columna de comprobación de mezcla;
  - portada de control por grupo para el delegado y data entry;
  - número de inscripción por detrás, para imprimir a doble cara.
- **Selección rápida de rondas:**
  - por celebrar (la selección inicial);
  - generadas;
  - ya celebradas (para reimprimir);
  - sin competidores (hojas sin nombre);
  - primeras rondas o rondas siguientes;
  - un día concreto del horario (PRO).
- Mismo orden que Groupifier: dentro de cada grupo, de peor a mejor, así que el mejor de la ronda lleva el número 1. En rondas siguientes cuenta el puesto en la ronda anterior.
- Mismo aspecto que Groupifier, también en euskera y los demás idiomas: las etiquetas salen enteras.
- **Resumen de grupos** (el «group overview» de Groupifier): un PDF con cada grupo de las rondas marcadas, por orden de hora, con su hora, sala y escenario, y quién compite y quién hace cada tarea. Respeta los escenarios elegidos.
- **Hojas de tareas** (las «competitor cards» de Groupifier): una tarjeta por persona con sus grupos y tareas en las rondas marcadas, en filas de tres o, con «Hojas de tareas separadas», cuatro por página para cortarlas. Incluyen siempre todos los escenarios. En rondas con varios escenarios, cada grupo lleva la inicial del suyo (1B: grupo 1 de Bizkaia), con la leyenda al pie.

## Modo PRO

Se activa con el interruptor PRO de la barra superior. Está inspirado en CompScript, en los scripts de los nacionales de EE. UU. y en los scripts del Amore Open 2026 y del Campeonato de España 2026.

### Horario, salas y escenarios

- **Horario:** se importa del WCIF y se edita arrastrando y redimensionando bloques.
- **Escenarios:** se leen y escriben en la extensión natshelper de CompScript (`org.cubingusa.natshelper.v1`).
- **Tareas de toda la sala:** en una sala con escenarios, el data entry es de toda la sala a esa hora, no de un escenario. Se guarda en el grupo de sala sin escenario («Pabellón 1»), como lo hace CompScript, y en la revisión se marca con un borde discontinuo.
- **Numeración de grupos:** los grupos que empiezan a la vez en escenarios distintos comparten número («G1 Araba», «G1 Bizkaia»).
- **Total de grupos por ronda:** se reparte entre sus bloques de horario.
- **Choques:** nadie compite en dos sitios a la vez. Si el horario no lo permite, la persona va al grupo que menos se solapa y la revisión lo avisa.
- **MultiBLD:**
  - **intentos:** cada intento es una columna. Los competidores hacen todos los intentos y cada intento tiene su propio personal;
  - **mezcla:** los mezcladores trabajan en el bloque de mezcla de cubos que acaba justo antes de su intento;
  - **resultados:** se leen bien (por ejemplo, 35/36 57:13).

### Personas, voluntarios y equipos

- **No disponibles** (también sin PRO, en Personas): una franja horaria de un día («el delegado se va a las 17:00») o «mientras compite X». Esas personas no reciben tareas entonces. Sin PRO, la hora de cada grupo sale del horario de la WCA; su propio grupo de competición no se mueve, pero la revisión avisa. No se publica.

- **Voluntarios que no compiten:**
  - se pueden añadir a mano o importar;
  - si tienen WCA ID, el nombre se toma de la WCA, porque el WCA ID es lo que los identifica.
- **Propiedades por persona,** como en CompScript: equipo, `weight-judge`, preferencias…
  - las de natshelper se leen del WCIF;
  - se pueden descargar como plantilla CSV para rellenarlas.
- **Importación de hojas:**
  - **origen:** CSV pegado o subido (también las celdas copiadas de Google Sheets), o Google Sheets directamente: una hoja compartida por enlace, sin configurar nada, o compartida con la cuenta de servicio del servidor;
  - **cabeceras:** entiende las de CompScript (`identifier:`, `property:`, `ignore:`);
  - **emparejamiento:** por WCA ID, luego número de inscripción, correo y nombre;
  - **comprobación:** enseña antes cómo empareja cada fila y nunca duplica a nadie. «Fusionar duplicados» arregla las copias de importaciones antiguas.
- **Equipos en vivo:** cada valor de la propiedad de equipo tiene un comportamiento:
  - **tipo:** mantener roles, voluntarios, evitar tareas, sin tareas o data entry;
  - **sala:** primero allí o solo allí;
  - **tareas** que hace;
  - **horas ocupadas.**

  Se aplica en cada generación, sin pasos intermedios.

### Clusters

- Grupos de personas que cumplen todas o alguna de una lista de condiciones, cada una negable:
  - rol;
  - propiedad;
  - edad;
  - inscrito en una prueba;
  - marca por debajo de un tiempo;
  - newcomer;
  - país;
  - otro cluster;
  - entre el X % más rápido del psych sheet de la prueba de la ronda (3BLD y OH por 3x3);
  - una propiedad que nombra la prueba de la ronda (`chill`, `puzzles-to-scramble`);
  - una lista de personas concretas.
- El recuento y la lista se actualizan en vivo.
- Hay plantillas: pueden mezclar, mayores de edad, staff y voluntarios… Cada equipo aparece también como cluster.
- **Horas ocupadas por cluster:** quienes están en un cluster no reciben tareas a esas horas y, si pueden, compiten en otro grupo (concursos paralelos, mezcla del multi…).

### Quién hace cada tarea y cuánta gente hace falta

- **Quién puede hacer cada tarea:** un cluster para jueces, otro para mezcladores y otro para runners, evaluado **por prueba**. Por ejemplo, «puede mezclar 3BLD» si tiene marca de 3x3 por debajo de un límite.
- **Personal por sala y escenario:** estaciones, jueces (más que estaciones, si quieres reserva), mezcladores y runners predeterminados, además de:
  - un **máximo de competidores por grupo** para ese escenario;
  - un **equipo propio**, que trabaja allí y en ningún otro sitio.
- **Puntuación con pesos:**
  - **criterios:** doce, inspirados en los scorers de CompScript (carga, horas trabajadas hoy, seguir en la misma tarea, rachas largas, justo antes de competir, rapidez, preferencias `weight-*`…);
  - **perfiles:** «Equilibrado» y «Amore Open 2026»;
  - **cálculo:** cada grupo se resuelve como un programa entero, igual que el ILP de CompScript, y tarda menos de un segundo con 260 personas.

### Orden de asignación, destacados y estaciones

- **Conjuntos de asignación,** como el `AssignmentSet` de CompScript. Se ven como una lista de tarjetas con una línea de resumen (quién, cuántos, rondas y dónde): se abren con un clic para editarlas y se reordenan arrastrando, con el ratón o el dedo, o con ↑ y ↓. Una lista ordenada en la que cada conjunto dice:
  - **quién:** un cluster y/o «solo los mejores N», con un N distinto por prueba si hace falta; también solo las posiciones impares o pares, contando primero a un cluster (los españoles y luego los extranjeros);
  - **en qué rondas:** primeras rondas, rondas siguientes (con o sin las finales), finales, todas o elegidas;
  - **dónde:** sala, escenario y números de grupo;
  - **cómo:** repartidos entre sus grupos, o por ranking (los mejores en el último grupo).

  Un conjunto no llena un grupo por encima del reparto par de la ronda, salvo que en **Plazas** se elija «Hasta el máximo del escenario» (14 de 20 en un escenario y 6 en el otro).
  La plantilla «Finales: impares y pares» crea los dos conjuntos de las finales del Campeonato de España 2025: impares a un escenario y pares al otro.

  El tope es duro: un conjunto nunca llena un grupo por encima del reparto par. Una vista previa avisa de las rondas donde no cabe la gente. Si hay un choque de horario real, gana evitar el choque.
- **Destacados:** una estrella en la revisión, en la hoja de tiempos y en el WCIF (`featuredCompetitorWcaUserIds` de Groupifier).
- **Reglas de estación,** como `StationAssignmentRule`. Ordenan las estaciones por posición, inscripción, nombre o una propiedad, y pueden apartar a un cluster de ciertas estaciones (por ejemplo, las del streaming). Además, pueden poner primero a un cluster (en las finales del Campeonato de España 2025, los españoles antes que los extranjeros) y sentar desde el centro de la fila.

### Plantillas

- La configuración PRO (clusters, conjuntos, reglas, personal por sala, equipos, puntuación y opciones) se exporta e importa como JSON, sin datos personales.
- Las salas se guardan por nombre y las horas por número de día, así que sirven de un año al siguiente.
- Una plantilla puede traer los escenarios de una sala (`pro.stages`, `lib/pro/template.ts`): al aplicarla los crea si faltan y pone las rondas de la sala en sus escenarios (todos, o los que diga cada ronda, con sus grupos por escenario). La sala deja de ser una columna con tareas propias.
- Incluye la plantilla **Campeonato de España 2026** de un clic. Ver [`docs/NACIONAL_2026_EN_LA_WEB.md`](docs/NACIONAL_2026_EN_LA_WEB.md). Sienta todas las finales menos la de 3x3 como se hizo en el campeonato: los 14 primeros (primero los españoles) en Bizkaia, desde el centro de cada fila (delante 7 5 3 1 · 2 4 6 8), y el resto en Gipuzkoa en orden, también con los españoles primero.

### Durante la competición

- **Actualizar desde la WCA:** vuelve a descargar el WCIF (resultados e inscripciones) sin tocar la configuración ni la propuesta.
- **Generar rondas nuevas:** genera solo las rondas que ya tienen competidores y aún no tienen resultados. Lo asignado antes cuenta: horas, cargas y quién compite o trabaja en cada momento.
- **Tres pestañas en Grupos:**
  - **Ya celebradas:** rondas con resultados. Sus grupos se conservan y «Volver a generar» no los toca.
  - **Generadas:** rondas sin resultados que ya tienen grupos. Puedes ajustarlas o borrar sus asignaciones para generarlas otra vez.
  - **Por generar:** rondas con competidores conocidos, sin resultados y todavía sin grupos. Si no queda ninguna, se abre «Generadas».
  - **Sin competidores todavía:** rondas cuyos competidores aún no se conocen.
- **Borrar asignaciones** de una ronda ya generada, para generarla otra vez.
- **Guardar en la WCA**, en la barra superior de todas las pantallas: abre lo mismo que Publicar en un cuadro de diálogo. Descarga el WCIF actual, enseña qué cambia y pide confirmación antes de enviar; después lo vuelve a leer para comprobarlo.
- **Recién generadas**, en Hojas de tiempos: selecciona solo las rondas de la última generación que aún no se han celebrado, y viene marcada al abrir la pestaña. Así, después de «Generar rondas nuevas», se imprimen solo esas hojas.
- **En Revisar**, las rondas ya celebradas van arriba, ocultas tras «▸ Ya celebradas (N)», que las muestra u oculta. Debajo van las que quedan por celebrar, y se abre en la primera de ellas.

### WCIF de entrada y de salida

- **Grupos existentes:** si el WCIF ya trae grupos (de CompScript, Groupifier…), se cargan como propuesta y se abre directamente la revisión.
- **Empezar de cero:** borra el borrador de esa competición y vuelve a descargar el WCIF.
- **Publicar en la WCA** (paso Publicar), como Groupifier y Delegate Dashboard:
  - **Revisar cambios** descarga el WCIF que tiene ahora la WCA y enseña qué cambia: grupos reutilizados, nuevos y quitados, y cuántas personas ganan o pierden asignaciones. Si el horario de la WCA cambió desde la importación, no deja publicar los grupos hasta actualizar.
  - **Publicar grupos y ajustes** pide confirmación, envía el cambio (`PATCH /api/v0/competitions/{id}/wcif`) y vuelve a leer el WCIF para comprobar que la WCA lo tiene todo. **Guardar solo los ajustes** no toca grupos ni tareas.
  - Se envían el horario con los grupos, las asignaciones y extensiones de cada persona y las extensiones de la competición. Nunca pruebas, rondas, resultados, roles ni inscripciones.
- **Staff que no compite:** un voluntario sin WCA ID (que nunca ha competido) se vincula en Personas a su cuenta de la web de la WCA, buscándola por nombre. Al publicar, la WCA lo añade como staff que no compite, con sus tareas. Sin cuenta en la WCA no puede estar en el WCIF: tiene que crearse una. Lo mismo con los organizadores y delegados que la WCA lista sin inscripción: si tienen tareas, al publicar se inscriben como staff que no compite, porque la WCA descarta las tareas de quien no tiene inscripción.
- **Ajustes compartidos:** los ajustes de la app se guardan en el WCIF de la competición (extensión `grupitos.Settings`, ver [`docs/WCIF_EXTENSION.md`](docs/WCIF_EXTENSION.md)). Quien abra la competición en otro navegador o con otra cuenta con permisos encuentra los mismos ajustes y los grupos publicados. Si la WCA tiene ajustes más nuevos que los del navegador, la app lo avisa y deja cargarlos.
- **Exportar WCIF** (paso Publicar):
  - **grupos:** reutiliza los del WCIF que coinciden en sala, escenario y hora, crea los que faltan y quita los que sobran;
  - **contenido:** escribe asignaciones con estación, destacados, propiedades natshelper y escenarios;
  - **el resto:** deja todo lo demás igual. Con la exportación, la ida y vuelta da el mismo WCIF.
  - **tu trabajo:** el archivo lleva también la configuración, los ajustes PRO y la propuesta con tus cambios a mano, en la extensión `wca-easy-groups.Draft`.
- **Seguir en otro dispositivo:** «Importar WCIF exportado», en el paso Zona o en la lista de competiciones, recupera todo tal como lo dejaste. Funciona aunque la competición aún no esté en ese navegador. Con un WCIF de otra herramienta se cargan sus grupos.

## Simulaciones

Para probar la app en una competición como si se estuviera celebrando, sin tocar nada en la WCA. Se crean en **Competiciones → Simulaciones**:

- **Desde la WCA:** con el ID de cualquier competición. Usa su WCIF público, que no necesita permisos.
- **Desde un archivo:** un WCIF privado, o uno exportado desde la app, que trae además sus ajustes.

Una simulación es una copia guardada solo en tu navegador, en `/simulation/…`, que nunca se publica en la WCA. Empieza sin resultados, grupos ni tareas: generas las primeras rondas como siempre y, en la barra de la simulación, haces avanzar la competición:

- **Avanzar el reloj** hasta el final de la siguiente ronda, o hasta cualquier momento del horario. Las rondas que han terminado muestran sus resultados.
- **Terminar una ronda** a mano, sin mirar la hora.

Al terminar una ronda, la siguiente se abre con quien pasó, como en WCA Live, y la generas en Grupos con «Generar rondas nuevas». Los resultados son los reales si la competición ya se celebró; si no, se inventan a partir de los récords personales de cada persona, con algo de variación y algún DNF, siempre iguales para la misma simulación. «Reiniciar» vuelve al principio.

## Datos y privacidad

- **Lectura:** de la WCA se lee el WCIF de la competición, a través de la versión 2 de la API.
- **Almacenamiento:**
  - el WCIF se guarda en IndexedDB y el borrador en `localStorage`, ambos en tu navegador;
  - en el servidor solo se apunta qué competiciones usan la app: su ID, nombre y fechas, cuántas veces se ha abierto y publicado su WCIF y cuándo. Nunca quién. Solo lo ve el autor de la app (WCA ID fijo en `lib/usage.ts`) en `/admin/uso`, y solo si el almacén está configurado (`lib/usage.ts`);
  - el token OAuth queda en la sesión cifrada del servidor.
- **Escritura:** solo se escribe en la WCA al publicar, después de enseñar los cambios y pedir confirmación. Los ajustes de la app van en el WCIF público de la competición: no pongas datos privados en las notas.
- **Simulaciones:** se guardan solo en tu navegador (IndexedDB) y nunca se envían a la WCA ni al servidor. Desde la WCA usan el WCIF público.
- **El archivo exportado** lleva datos personales (los del WCIF privado y tu propuesta). Guárdalo como guardarías el WCIF.
- **Google Sheets:** las hojas se leen desde el servidor solo cuando lo pides, y solo las que hayas compartido por enlace o con la cuenta de servicio. Una hoja compartida por enlace la puede ver cualquiera que tenga el enlace: vuelve a restringirla al terminar.

## Lo que todavía no hace

- **Equipos automáticos:** rotación de equipos por día y escenario, y equipos equilibrados automáticamente.
- **Scorers por grupo de CompScript:** «ha competido hace poco», mismo país…
- **Opciones de impresión del WCIF:** no lee aún las de `groupifier.CompetitionConfig`.

## Desarrollo

Requisitos: Node.js 20.9 o superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

### Variables de entorno

| Variable | Para qué |
| --- | --- |
| `NEXTAUTH_SECRET` | Cifrado de la sesión (cualquier cadena larga y aleatoria). |
| `NEXTAUTH_URL` | URL de la app, por ejemplo `http://localhost:3000`. |
| `WCA_CLIENT_ID`, `WCA_CLIENT_SECRET` | Aplicación OAuth de la WCA. |
| `WCA_BASE_URL` | `https://www.worldcubeassociation.org`, o la de staging. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Opcional: Redis de Upstash para apuntar qué competiciones usan la app. Sin ellas no se apunta nada. También valen `KV_REST_API_URL` y `KV_REST_API_TOKEN`, los nombres que pone la integración del Marketplace de Vercel. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | Opcional: leer en el modo PRO hojas de Google no compartidas por enlace. Ver [`docs/GOOGLE_SHEETS.md`](docs/GOOGLE_SHEETS.md). |

Para la aplicación OAuth de la WCA:

- se crea en tu perfil de la WCA, en el apartado de aplicaciones OAuth;
- usa los scopes `public manage_competitions`;
- como URL de redirección lleva `http://localhost:3000/api/auth/callback/wca`, o la de tu dominio.

### Demo sin cuenta

Solo en desarrollo, con datos inventados (`lib/demo-competition.ts`):

- `/demo?size=small`: 34 personas y una sala;
- `/demo?size=large`: 260 personas, tres salas y dos días;
- `/demo/competitions`: la lista de competiciones.

### Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en el puerto 3000. |
| `npm run typecheck` | Comprobación de tipos de TypeScript. |
| `npm test` | Tests con Vitest (generador, validación, importadores, WCIF, plantillas, i18n…). |
| `npm run build` | Compilación de producción. |

Cada push a `main` se despliega en Vercel.

### Tecnología y estructura

Tecnología:

- Next.js 16 con App Router, React 19, TypeScript y NextAuth 4;
- CSS propio, sin framework;
- PDF con `pdfmake`;
- programas enteros con `javascript-lp-solver`;
- iconos de pruebas de `@cubing/icons`.

Estructura:

| Ruta | Contenido |
| --- | --- |
| `app/` | Páginas, rutas API (`api/wca`, `api/sheets`, `api/auth`), estilos e icono. |
| `components/` | Interfaz: `group-workspace.tsx` es el área de trabajo con sus pasos, y `group-review.tsx` la tabla de revisión. |
| `lib/group-generator.ts` | El generador: reparto en grupos, choques, conjuntos y personal. |
| `lib/validation.ts` | Avisos y errores de la revisión. |
| `lib/pro/` | Modo PRO: horario, personas, equipos, clusters, puntuación, ILP, conjuntos, reglas de estación, plantillas e importador de hojas. |
| `lib/scorecards/` | Hojas de tiempos, resumen de grupos y hojas de tareas (portados de Groupifier). |
| `lib/wcif-groups.ts`, `lib/wcif-export.ts` | Leer y escribir grupos en el WCIF. |
| `lib/i18n/` | Textos en español e inglés. |
| `tests/` | Tests de Vitest y fixtures anonimizados. |

## Idiomas

La interfaz está en español e inglés. Los textos viven en `lib/i18n/messages/`, un archivo por idioma; `es.ts` es la referencia.

Para añadir un idioma:

1. **Copiar y traducir.** Copia `lib/i18n/messages/es.ts` a `lib/i18n/messages/<código>.ts`, cambia `export const es` por `export const <código>: Messages` y traduce los textos.
   - Respeta los marcadores (`{name}`, `{count}`…).
   - Respeta los sufijos de plural (`_one`, `_other`). Puedes añadir `_few`, `_many`… si el idioma los usa.
2. **Registrar.** Añade el idioma a `LOCALES` en `lib/i18n/index.ts`.
3. **Comprobar.** Ejecuta `npm run typecheck` y `npm test`. Fallan si falta una clave o si un texto no tiene los mismos marcadores que el español.

El idioma se elige con el selector de la cabecera y se guarda en una cookie. Si no se elige, se usa el del navegador.

## Documentación

- [`docs/MODO_PRO.md`](docs/MODO_PRO.md): diseño del modo PRO y su relación con CompScript.
- [`docs/NACIONAL_2026_EN_LA_WEB.md`](docs/NACIONAL_2026_EN_LA_WEB.md): cómo recrear en la app los scripts del Campeonato de España 2026.
- [`docs/GOOGLE_SHEETS.md`](docs/GOOGLE_SHEETS.md): configurar la lectura de Google Sheets.
- [`HANDOFF.md`](HANDOFF.md): estado detallado del proyecto y decisiones de diseño.

## Créditos y licencias

- **[Groupifier](https://github.com/jonatanklosko/groupifier)**, de Jonatan Kłosko (Apache-2.0). Están portados de él:
  - el reparto en grupos;
  - las sugerencias por ronda;
  - las hojas de tiempos.
- **[CompScript](https://github.com/cubingusa/compscript)**, de CubingUSA (MIT). Es el modelo del modo PRO; sus ideas se han reimplementado sin copiar código.
- **[javascript-lp-solver](https://github.com/JWally/jsLPSolver)** (Unlicense).

El detalle está en [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
