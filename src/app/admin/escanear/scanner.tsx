"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function Scanner() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "running" | "error">("idle");
  const [msg, setMsg] = useState("");
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const done = useRef(false);

  async function start() {
    setMsg("");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const s = new Html5Qrcode("qr-reader");
      scannerRef.current = s as unknown as { stop: () => Promise<void>; clear: () => void };
      await s.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 240, height: 240 } }, (text) => {
        if (done.current) return;
        done.current = true;
        s.stop().catch(() => {});
        router.push(`/admin/escanear/ir?c=${encodeURIComponent(text)}`);
      }, () => {});
      setStatus("running");
    } catch {
      setStatus("error");
      setMsg("No se pudo abrir la cámara. Revisa los permisos del navegador o escribe el código abajo.");
    }
  }

  useEffect(() => () => { scannerRef.current?.stop().catch(() => {}); }, []);

  return (
    <div className="panel overflow-hidden p-4">
      <div id="qr-reader" className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl bg-black/50 [&_video]:!w-full [&_video]:!h-full [&_video]:object-cover" />
      {status !== "running" && (
        <button onClick={start} className="btn btn-red mt-4 w-full">⌗ Activar cámara</button>
      )}
      {msg && <p className="mt-3 text-sm text-red">{msg}</p>}
    </div>
  );
}
