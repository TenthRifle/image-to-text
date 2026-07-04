"use client";

import { useState, useRef, useCallback, DragEvent, ChangeEvent } from "react";

const DEFAULT_PROMPT = "Describe this image in detail.";

export default function Home() {
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [description, setDescription] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    setImage(file);
    setDescription(null);
    setError(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
  }, []);

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const onDragLeave = () => setDragOver(false);

  const handleSubmit = async () => {
    if (!image) return;

    setLoading(true);
    setError(null);
    setDescription(null);

    const formData = new FormData();
    formData.append("image", image);
    formData.append("prompt", prompt);

    try {
      const res = await fetch("/api/describe", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        setDescription(data.description);
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setImage(null);
    setPreview(null);
    setDescription(null);
    setError(null);
    setPrompt(DEFAULT_PROMPT);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <main className="min-h-screen flex flex-col items-center py-16 px-4">
      {/* Header */}
      <div className="mb-10 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-white mb-2">
          Image Describer
        </h1>
        <p className="text-[var(--text-muted)] text-base">
          Upload an image and get a detailed description powered by Groq AI
        </p>
      </div>

      <div className="w-full max-w-2xl flex flex-col gap-6">
        {/* Drop zone */}
        <div
          className={`drop-zone rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer min-h-[220px] ${dragOver ? "drag-over" : ""}`}
          style={{ backgroundColor: "var(--surface)" }}
          onClick={() => inputRef.current?.click()}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="hidden"
            onChange={onFileChange}
          />

          {preview ? (
            <div className="flex flex-col items-center gap-3 w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Preview"
                className="max-h-48 max-w-full rounded-xl object-contain"
              />
              <p className="text-sm text-[var(--text-muted)]">
                {image?.name} &mdash; click to change
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 pointer-events-none select-none">
              <UploadIcon />
              <p className="text-[var(--text-muted)] text-sm text-center">
                Drag &amp; drop an image here, or{" "}
                <span className="text-[var(--accent-light)]">browse</span>
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                JPEG, PNG, GIF, WEBP — max 5 MB
              </p>
            </div>
          )}
        </div>

        {/* Prompt input */}
        <div className="flex flex-col gap-2">
          <label className="text-sm text-[var(--text-muted)] font-medium">
            Prompt
          </label>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none focus:ring-2 focus:ring-[var(--accent)]"
            style={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
            }}
            placeholder="e.g. What text appears in this image?"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleSubmit}
            disabled={!image || loading}
            className="flex-1 py-3 rounded-xl font-semibold text-sm transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: "var(--accent)", color: "white" }}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Spinner /> Describing...
              </span>
            ) : (
              "Describe Image"
            )}
          </button>

          {(image || description) && (
            <button
              onClick={handleReset}
              className="px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--text-muted)",
              }}
            >
              Reset
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div
            className="rounded-xl px-4 py-3 text-sm"
            style={{
              backgroundColor: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.3)",
              color: "#fca5a5",
            }}
          >
            {error}
          </div>
        )}

        {/* Description output */}
        {description && (
          <div
            className="rounded-2xl p-6 flex flex-col gap-3"
            style={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
            }}
          >
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-light)]">
              Description
            </h2>
            <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text)" }}>
              {description}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

function UploadIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--accent-light)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      className="animate-spin"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
      <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="1" />
    </svg>
  );
}
