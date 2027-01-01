"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { Design } from "@/types";
import { useDesigns } from "@/features/layouts/useDesigns";
import { useTheme } from "@/lib/theme";
import { unlockAudio, playTick, playStart } from "@/lib/sound";
import { savePhoto } from "@/features/session/savePhoto";
import StartScreen from "@/screens/StartScreen";
import LayoutSelectScreen from "@/screens/LayoutSelectScreen";
import CameraScreen from "@/screens/CameraScreen";
import ResultScreen from "@/screens/ResultScreen";
import ShareScreen from "@/screens/ShareScreen";
import TicketScanner from "@/features/tickets/TicketScanner";

const EditorScreen = dynamic(() => import("@/screens/EditorScreen"), {
  ssr: false,
});

type Screen =
  | "start"
  | "scanner"
  | "layout"
  | "camera"
  | "editor"
  | "result"
  | "share";

type SessionMode = "ticket" | "test" | "emergency";

const SESSION_SECONDS = 180;

export default function Photobooth() {
  const designs = useDesigns();
  useTheme();

  const [screen, setScreen] = useState<Screen>("start");
  const [design, setDesign] = useState<Design | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [finalPng, setFinalPng] = useState<string | null>(null);
  const [savePromise, setSavePromise] = useState<Promise<string> | null>(null);

  const [sessionMode, setSessionMode] = useState<SessionMode | null>(null);
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [testSessionId, setTestSessionId] = useState<string | null>(null);
  const [testToken, setTestToken] = useState<string | null>(null);
  const [emergencySessionId, setEmergencySessionId] = useState<string | null>(
    null,
  );

  const [deadline, setDeadline] = useState<number | null>(null);
  const [left, setLeft] = useState(SESSION_SECONDS);
  const [timeExpired, setTimeExpired] = useState(false);
  const [ticketError, setTicketError] = useState("");

  const startPhotoSave = useCallback(
    (png: string) => {
      if (!design || !sessionMode) {
        return Promise.reject(new Error("Faltan datos de la sesión."));
      }

      return savePhoto({
        png,
        design,
        sessionMode,
        reservationId,
        testSessionId,
        testToken,
        emergencySessionId,
      });
    },
    [
      design,
      sessionMode,
      reservationId,
      testSessionId,
      testToken,
      emergencySessionId,
    ],
  );

  const retryPhotoSave = useCallback(() => {
    if (!finalPng) {
      return Promise.reject(new Error("No encontramos la fotografía."));
    }

    return startPhotoSave(finalPng);
  }, [finalPng, startPhotoSave]);

  const abandonReservation = useCallback(async (id: string) => {
    try {
      await fetch("/api/tickets/abandon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId: id }),
        keepalive: true,
      });
    } catch {
      // Cron marcará la reserva si no llega la petición.
    }
  }, []);

  const reset = useCallback(
    (abandon = true) => {
      if (abandon && sessionMode === "ticket" && reservationId) {
        void abandonReservation(reservationId);
      }

      setScreen("start");
      setDesign(null);
      setPhotos([]);
      setFinalPng(null);
      setSavePromise(null);

      setSessionMode(null);
      setReservationId(null);
      setTestSessionId(null);
      setTestToken(null);
      setEmergencySessionId(null);

      setDeadline(null);
      setLeft(SESSION_SECONDS);
      setTimeExpired(false);
      setTicketError("");
    },
    [sessionMode, reservationId, abandonReservation],
  );

  const startScanner = useCallback(async () => {
    unlockAudio();
    playStart();
    setTicketError("");

    try {
      const modeResponse = await fetch("/api/tickets/access-mode", {
        cache: "no-store",
      });

      if (!modeResponse.ok) {
        throw new Error("No pudimos consultar el acceso");
      }

      const modeData = await modeResponse.json();

      if (modeData.emergencyEnabled === true) {
        const sessionResponse = await fetch("/api/tickets/emergency-session", {
          method: "POST",
        });

        const sessionData = await sessionResponse.json();

        if (!sessionResponse.ok || !sessionData.emergencySessionId) {
          throw new Error(
            sessionData.error ?? "No pudimos iniciar el acceso de emergencia",
          );
        }

        setSessionMode("emergency");
        setReservationId(null);
        setTestSessionId(null);
        setTestToken(null);
        setEmergencySessionId(sessionData.emergencySessionId);

        setTimeExpired(false);
        setLeft(SESSION_SECONDS);
        setDeadline(Date.now() + SESSION_SECONDS * 1000);
        setScreen("layout");
        return;
      }
    } catch (error) {
      console.error("Emergency access check:", error);
      setTicketError(
        "NO PUDIMOS COMPROBAR EL ACCESO. ESCANEA TU BOLETO PARA CONTINUAR.",
      );
    }

    setScreen("scanner");
  }, []);

  const validateTicket = useCallback(async (token: string) => {
    setTicketError("");

    try {
      const response = await fetch("/api/tickets/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setTicketError(data.error ?? "BOLETO NO VÁLIDO");
        return;
      }

      if (data.mode === "test") {
        if (!data.testSessionId) {
          setTicketError("NO PUDIMOS INICIAR LA PRUEBA.");
          return;
        }

        setSessionMode("test");
        setReservationId(null);
        setTestSessionId(data.testSessionId);
        setTestToken(token);
        setEmergencySessionId(null);
      } else {
        if (!data.reservationId) {
          setTicketError("NO PUDIMOS VALIDAR EL BOLETO.");
          return;
        }

        setSessionMode("ticket");
        setReservationId(data.reservationId);
        setTestSessionId(null);
        setTestToken(null);
        setEmergencySessionId(null);
      }

      setTimeExpired(false);
      setLeft(SESSION_SECONDS);
      setDeadline(Date.now() + SESSION_SECONDS * 1000);
      setScreen("layout");
    } catch {
      setTicketError("NO PUDIMOS VALIDAR EL BOLETO. REVISA EL WIFI.");
    }
  }, []);

  useEffect(() => {
    if (sessionMode !== "ticket" || !reservationId) return;

    const sendHeartbeat = () => {
      void fetch("/api/tickets/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId }),
      }).catch(() => {});
    };

    const interval = window.setInterval(sendHeartbeat, 25_000);

    return () => window.clearInterval(interval);
  }, [sessionMode, reservationId]);

  useEffect(() => {
    if (deadline === null) return;

    const t = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

      setLeft(remaining);

      if (remaining <= 0) {
        window.clearInterval(t);
        setDeadline(null);

        if (screen === "editor") {
          setTimeExpired(true);
        } else if (screen !== "result" && screen !== "share") {
          reset();
        }
      }
    }, 250);

    return () => window.clearInterval(t);
  }, [deadline, screen, reset]);

  useEffect(() => {
    if (left > 0 && left <= 10) {
      playTick();
    }
  }, [left]);

  const mm = String(Math.floor(left / 60)).padStart(1, "0");
  const ss = String(left % 60).padStart(2, "0");

  const showHeader = screen !== "start" && screen !== "share";

  return (
    <div className="app">
      {showHeader && (
        <div className="header">
          <button className="btn ghost small" onClick={reset}>
            ✕ CANCELAR
          </button>

          {sessionMode && (
            <div
              className={`timer ${left <= 30 && left > 0 ? "timer-alert" : ""}`}
            >
              {mm}:{ss}
              {sessionMode === "test"
                ? " · TEST"
                : sessionMode === "emergency"
                  ? " · EMERGENCIA"
                  : ""}
            </div>
          )}
        </div>
      )}

      {screen === "start" && <StartScreen onStart={startScanner} />}

      {screen === "scanner" && (
        <div>
          <TicketScanner onScan={validateTicket} onCancel={reset} />

          {ticketError && (
            <p
              role="alert"
              style={{
                textAlign: "center",
                color: "#b42318",
                fontWeight: 700,
              }}
            >
              {ticketError}
            </p>
          )}
        </div>
      )}

      {screen === "layout" && (
        <LayoutSelectScreen
          designs={designs}
          onSelect={(d) => {
            setDesign(d);
            setScreen("camera");
          }}
        />
      )}

      {screen === "camera" && design && (
        <CameraScreen
          design={design}
          onDone={(p) => {
            setPhotos(p);
            setScreen("editor");
          }}
        />
      )}

      {screen === "editor" && design && (
        <EditorScreen
          design={design}
          photos={photos}
          timeExpired={timeExpired}
          onDone={(png) => {
            setFinalPng(png);
            setSavePromise(startPhotoSave(png));
            setDeadline(null);
            setScreen("result");
          }}
        />
      )}

      {screen === "result" && design && finalPng && (
        <ResultScreen
          png={finalPng}
          design={design}
          onSave={() => {
            setDeadline(null);
            setScreen("share");
          }}
        />
      )}

      {screen === "share" &&
        design &&
        finalPng &&
        sessionMode &&
        (sessionMode === "test"
          ? testSessionId && testToken
          : sessionMode === "ticket"
            ? reservationId
            : emergencySessionId) && (
          <ShareScreen
            png={finalPng}
            design={design}
            sessionMode={sessionMode}
            savePromise={savePromise}
            onRetrySave={retryPhotoSave}
            onFinish={reset}
          />
        )}
    </div>
  );
}
