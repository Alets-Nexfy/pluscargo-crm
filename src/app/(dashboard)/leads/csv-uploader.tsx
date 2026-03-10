"use client";

import { useState, useRef, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, CheckCircle2, Loader2, AlertCircle } from "lucide-react";

type UploadState = "idle" | "uploading" | "processing" | "done" | "error";

export function CsvUploader() {
  const [state, setState] = useState<UploadState>("idle");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith(".csv")) {
      setError("Only CSV files are accepted");
      setState("error");
      return;
    }

    setState("uploading");
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      setState("processing");
      const res = await fetch("/api/upload-csv", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Upload failed" }));
        throw new Error(data.error ?? "Upload failed");
      }

      setState("done");
      setTimeout(() => setState("idle"), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setState("error");
    }
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    if (inputRef.current) inputRef.current.value = "";
  }

  const stateConfig = {
    idle: { icon: Upload, text: "Drop a CSV file here or click to upload", color: "text-muted-foreground" },
    uploading: { icon: Loader2, text: "Uploading...", color: "text-blue-400" },
    processing: { icon: Loader2, text: "Processing...", color: "text-amber-400" },
    done: { icon: CheckCircle2, text: "Done! File sent for processing.", color: "text-emerald-400" },
    error: { icon: AlertCircle, text: error, color: "text-red-400" },
  };

  const config = stateConfig[state];
  const Icon = config.icon;
  const isLoading = state === "uploading" || state === "processing";

  return (
    <Card
      className={`cursor-pointer transition-colors ${
        dragOver ? "border-primary bg-primary/5" : "border-dashed"
      }`}
      onClick={() => !isLoading && inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <CardContent className="flex flex-col items-center justify-center py-6 gap-2">
        <Icon className={`h-8 w-8 ${config.color} ${isLoading ? "animate-spin" : ""}`} />
        <p className={`text-sm ${config.color}`}>{config.text}</p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleInputChange}
        />
      </CardContent>
    </Card>
  );
}
