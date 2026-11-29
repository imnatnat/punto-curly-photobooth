"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { Design } from "@/types";
import { useDesigns } from "@/features/layouts/useDesigns";
import { useTheme } from "@/lib/theme";
import { unlockAudio, playTick, playStart } from "@/lib/sound";
import StartScreen from "@/screens/StartScreen";
import LayoutSelectScreen from "@/screens/LayoutSelectScreen";
import CameraScreen from "@/screens/CameraScreen";
import ResultScreen from "@/screens/ResultScreen";
import ShareScreen from "@/screens/ShareScreen";

const EditorScreen = dynamic(() => import("@/screens/EditorScreen"), {
  ssr: false,
});

type Screen = "start" | "layout" | "camera" | "editor" | "result" | "share";

const SESSION_SECONDS = 180;

export default function Photobooth() {
  const designs = useDesigns();
  useTheme();

  const [screen, setScreen] = useState<Screen>("start");
  const [design, setDesign] = useState<Design | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [finalPng, setFinalPng] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [left, setLeft] = useState(SESSION_SECONDS);
  const [retries, setRetries] = useState(1);
  const [timeExpired, setTimeExpired] = useState(false);

  const reset = useCallback(() => {
    setScreen("start");
    setDesign(null);
    setPhotos([]);
    setFinalPng(null);
    setDeadline(null);
    setRetries(1);
    setLeft(SESSION_SECONDS);
    setTimeExpired(false);
  }, []);

  useEffect(() => {
    if (deadline === null) return;

    const t = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

      setLeft(remaining);

      if (remaining <= 0) {
        clearInterval(t);
        setDeadline(null);

        if (screen === "editor") {
          setTimeExpired(true);
        } else if (screen !== "result" && screen !== "share") {
          reset();
        }
      }
    }, 250);

    return () => clearInterval(t);
  }, [deadline, screen, reset]);

  useEffect(() => {
    if (left > 0 && left <= 10) {
      playTick();
    }
  }, [left]);

  const start = () => {
    unlockAudio();
    playStart();

    setTimeExpired(false);
    setDeadline(Date.now() + SESSION_SECONDS * 1000);
    setLeft(SESSION_SECONDS);
    setScreen("layout");
  };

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

          <div
            className={`timer ${left <= 30 && left > 0 ? "timer-alert" : ""}`}
          >
            {mm}:{ss}
          </div>
        </div>
      )}

      {screen === "start" && <StartScreen onStart={start} />}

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
            setDeadline(null);
            setScreen("result");
          }}
        />
      )}

      {screen === "result" && design && finalPng && (
        <ResultScreen
          png={finalPng}
          design={design}
          canRetry={retries > 0 && !timeExpired}
          onRetry={() => {
            setRetries((r) => r - 1);
            setPhotos([]);
            setFinalPng(null);
            setDesign(null);
            setTimeExpired(false);
            setDeadline(Date.now() + SESSION_SECONDS * 1000);
            setLeft(SESSION_SECONDS);
            setScreen("layout");
          }}
          onSave={() => {
            setDeadline(null);
            setScreen("share");
          }}
        />
      )}

      {screen === "share" && design && finalPng && (
        <ShareScreen png={finalPng} design={design} onFinish={reset} />
      )}
    </div>
  );
}
