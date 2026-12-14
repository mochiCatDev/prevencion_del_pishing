import { useCallback, useRef } from "react";

/**
 * Reproduce un tono breve tipo "pip" o campanita al recibir una notificación.
 * Usa Web Audio API, por tanto no depende de archivos de audio externos.
 */
export function useNotificationSound() {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioContext = useCallback((): AudioContext => {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        ((window as unknown as { webkitAudioContext?: new () => AudioContext })
          .webkitAudioContext as new () => AudioContext);
      if (!Ctx) {
        throw new Error("Web Audio API no soportada");
      }
      audioCtxRef.current = new Ctx();
    }
    return audioCtxRef.current;
  }, []);

  const play = useCallback(() => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const now = ctx.currentTime;

      // Oscilador principal: tono breve y agudo (campanita).
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now); // La5
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.1); // sube a La6
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.2); // baja de nuevo

      // Envolvente: ataque rápido, decaimiento suave.
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // Si el navegador bloquea el audio, la app sigue funcionando igual.
    }
  }, [getAudioContext]);

  return { play };
}
