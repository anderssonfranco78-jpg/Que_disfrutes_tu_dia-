# Original User Request

## 2026-08-01T02:59:50Z

Mejorar la experiencia interactiva 'efecto WOW' en las secciones de Globos y Pastel de una sorpresa romántica web (HTML/CSS/JS).

Working directory: c:/Users/ander/OneDrive/Documentos/Codex/sorpresa-romantica
Integrity mode: development

## Requirements

### R1. Sección de Globos (Wishes)
- Explosión de confeti en las coordenadas exactas (x, y) de cada globo al reventarlo.
- El pastel estará oculto al inicio. El usuario debe reventar los 6 globos para desbloquearlo. Al reventar el 6º globo, se realiza un desplazamiento suave (smooth scroll) hacia el pastel con una animación de aparición majestuosa.
- Rediseño del modal de deseos (wish-modal) con estilo glassmorphism y una animación de entrada inmersiva y elegante.

### R2. Sección del Pastel de Cumpleaños (Cake)
- Integración de Web Audio API para detectar soplidos fuertes mediante el micrófono tras pedir permisos. Al detectar el soplido, se apaga la vela mágicamente. Se mantiene un botón discreto de respaldo si no hay permiso o falla el micrófono.
- Al apagar la vela (ya sea por voz/micrófono o por botón), se oscurece el fondo ("se apagan las luces"), el pastel se ilumina/brilla con efectos deslumbrantes y se dispara una lluvia masiva, densa y prolongada de confeti.

## Acceptance Criteria

### Globos y Deseos
- [ ] Cada globo reventado genera confeti justo en su ubicación exacta.
- [ ] La sección del pastel está totalmente bloqueada/oculta hasta reventar los 6 globos.
- [ ] Al reventar el último globo, se desplaza automáticamente y revela el pastel con animación suave y vistosa.
- [ ] El modal wish-modal luce con estética glassmorphism impecable y efectos visuales fluidos.

### Pastel y Vela
- [ ] Solicitud de micrófono funcional con detección de nivel de entrada de audio para apagar la vela al soplar.
- [ ] Botón de respaldo visible y funcional como alternativa.
- [ ] Efecto "luces fuera" (oscurecimiento global suave), brillo mágico en el pastel y confeti épico al apagar la vela.
